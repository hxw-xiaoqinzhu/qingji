import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';

const router = Router();

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '请求过于频繁，请稍后再试' },
});

// Strictly anonymized read-only schedule for clients
router.get('/schedule/:shareToken', publicLimiter, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { shareToken: String(req.params.shareToken) },
      select: { id: true, studioName: true },
    });

    if (!user) {
      res.status(404).json({ error: '档期链接不存在或已失效' });
      return;
    }

    const rawYear = Number(req.query.year) || dayjs().year();
    const rawMonth = Number(req.query.month) || dayjs().month() + 1;
    const year = Math.min(2100, Math.max(2000, Math.trunc(rawYear)));
    const month = Math.min(12, Math.max(1, Math.trunc(rawMonth)));
    const target = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
    const daysInMonth = target.daysInMonth();
    const startStr = target.format('YYYY-MM-DD');
    const endStr = target.endOf('month').format('YYYY-MM-DD');

    const [orders, blockedDates] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId: user.id,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          OR: [
            { serviceDate: { gte: startStr, lte: endStr } },
            { serviceDate: { lte: endStr }, endDate: { gte: startStr } },
          ],
        },
        // Strictly select ONLY date fields — never select clientName, phone, location, or price
        select: {
          serviceDate: true,
          endDate: true,
        },
      }),
      prisma.blockedDate.findMany({
        where: {
          userId: user.id,
          date: { gte: startStr, lte: endStr },
        },
        select: { date: true },
      }),
    ]);

    const busySet = new Set<string>();
    for (const o of orders) {
      const start = dayjs(o.serviceDate);
      const end = o.endDate ? dayjs(o.endDate) : start;
      let cur = start;
      while (!cur.isAfter(end)) {
        busySet.add(cur.format('YYYY-MM-DD'));
        cur = cur.add(1, 'day');
      }
    }

    const blockedSet = new Set(blockedDates.map((b) => b.date));

    const days: Array<{ date: string; status: 'AVAILABLE' | 'BUSY' | 'BLOCKED' }> = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = target.date(d).format('YYYY-MM-DD');
      let status: 'AVAILABLE' | 'BUSY' | 'BLOCKED' = 'AVAILABLE';
      if (blockedSet.has(dateStr)) status = 'BLOCKED';
      else if (busySet.has(dateStr)) status = 'BUSY';
      days.push({ date: dateStr, status });
    }

    res.json({
      studioName: user.studioName,
      year,
      month,
      days,
    });
  } catch (err) {
    console.error('Public schedule error:', err);
    res.status(500).json({ error: '加载档期失败' });
  }
});

// Standard iCalendar (.ics) subscription feed for Apple Calendar (strictly uses private calendarToken, NEVER public shareToken)
router.get('/calendar/:tokenWithExt', publicLimiter, async (req: Request, res: Response) => {
  try {
    const calendarToken = String(req.params.tokenWithExt).replace(/\.ics$/i, '').trim();
    if (!calendarToken || calendarToken.length < 20) {
      res.status(404).send('Not Found');
      return;
    }
    const user = await prisma.user.findUnique({
      where: { calendarToken },
      select: { id: true, studioName: true },
    });

    if (!user) {
      res.status(404).send('Not Found');
      return;
    }

    const [orders, reminders] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId: user.id,
          deletedAt: null,
          status: { not: 'CANCELLED' },
        },
        orderBy: { serviceDate: 'asc' },
      }),
      prisma.calendarReminder.findMany({
        where: { userId: user.id, deletedAt: null },
        orderBy: { solarDate: 'asc' },
      }),
    ]);

    const escapeIcs = (s: string) =>
      String(s || '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n');

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//QingJi//Schedule//CN',
      `X-WR-CALNAME:晴记 · ${escapeIcs(user.studioName)}`,
      'X-WR-TIMEZONE:Asia/Shanghai',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];

    for (const o of orders) {
      const dtStart = `${o.serviceDate.replace(/-/g, '')}T${o.startTime.replace(':', '')}00`;
      const endDateStr = (o.endDate || o.serviceDate).replace(/-/g, '');
      const dtEnd = `${endDateStr}T${o.endTime.replace(':', '')}00`;
      const dtStamp = dayjs(o.updatedAt).format('YYYYMMDDTHHmmss') + 'Z';

      lines.push(
        'BEGIN:VEVENT',
        `UID:${o.id}@makeup-studio-h5`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;TZID=Asia/Shanghai:${dtStart}`,
        `DTEND;TZID=Asia/Shanghai:${dtEnd}`,
        `SUMMARY:${escapeIcs(`${o.clientName} · ${o.serviceType}`)}`,
        `LOCATION:${escapeIcs(o.location || '待定地点')}`,
        `DESCRIPTION:${escapeIcs(`状态: ${o.status}\\n备注: ${o.notes || '无'}`)}`,
        'END:VEVENT'
      );
    }

    // Include personal reminders / birthdays / anniversaries with native iOS VALARM alerts
    const typeEmoji = (t: string) => (t === 'BIRTHDAY' ? '🎂 ' : t === 'ANNIVERSARY' ? '💝 ' : '🔔 ');
    for (const r of reminders) {
      const ymd = r.solarDate.replace(/-/g, '');
      const dtStamp = dayjs(r.updatedAt).format('YYYYMMDDTHHmmss') + 'Z';
      const timeStr = r.remindTime && /^\d{2}:\d{2}$/.test(r.remindTime) ? r.remindTime.replace(':', '') + '00' : '090000';
      const dtStart = `${ymd}T${timeStr}`;
      const endHour = String(Math.min(23, Number(timeStr.slice(0, 2)) + 1)).padStart(2, '0');
      const dtEnd = `${ymd}T${endHour}${timeStr.slice(2)}`;
      const lunarNote =
        r.calendarType === 'LUNAR' && r.lunarMonth && r.lunarDay
          ? `农历${r.lunarMonth}月${r.lunarDay}日`
          : '新历';

      lines.push(
        'BEGIN:VEVENT',
        `UID:rem-${r.id}@makeup-studio-h5`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;TZID=Asia/Shanghai:${dtStart}`,
        `DTEND;TZID=Asia/Shanghai:${dtEnd}`,
        `SUMMARY:${escapeIcs(`${typeEmoji(r.type)}${r.title}`)}`,
        `DESCRIPTION:${escapeIcs(`${lunarNote}${r.note ? ` · ${r.note}` : ''}`)}`
      );
      if (r.calendarType === 'SOLAR' && r.repeatType === 'YEARLY') {
        lines.push('RRULE:FREQ=YEARLY');
      } else if (r.calendarType === 'SOLAR' && r.repeatType === 'MONTHLY') {
        lines.push('RRULE:FREQ=MONTHLY');
      }
      lines.push(
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcs(r.title)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    }

    lines.push('END:VCALENDAR');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="schedule.ics"');
    res.send(lines.join('\r\n'));
  } catch {
    res.status(500).send('Internal Server Error');
  }
});

export default router;
