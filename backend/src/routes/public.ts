import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { isValidYmd, nowChina, safeClientIp } from '../lib/securityUtils';
import { logSecurityEvent } from '../lib/securityLock';

const router = Router();

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '请求过于频繁，请稍后再试' },
});

const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '提交过于频繁，请 1 小时后再试' },
});

// Strictly anonymized read-only schedule for clients
router.get('/schedule/:shareToken', publicLimiter, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { shareToken: String(req.params.shareToken) },
      select: { id: true, studioName: true, disabled: true, allowBookingInquiry: true },
    });

    if (!user || user.disabled) {
      res.status(404).json({ error: '档期链接不存在或已失效' });
      return;
    }

    const now = nowChina();
    const rawYear = Number(req.query.year) || now.year();
    const rawMonth = Number(req.query.month) || now.month() + 1;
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

    const monthStart = target.startOf('month');
    const monthEnd = target.endOf('month');
    const busySet = new Set<string>();
    for (const o of orders) {
      const start = dayjs(o.serviceDate);
      if (!start.isValid()) continue;
      const rawEnd = o.endDate ? dayjs(o.endDate) : start;
      const end = rawEnd.isValid() && !rawEnd.isBefore(start) ? rawEnd : start;
      const clampedStart = start.isBefore(monthStart) ? monthStart : start;
      const clampedEnd = end.isAfter(monthEnd) ? monthEnd : end;
      let cur = clampedStart;
      for (let guard = 0; guard <= daysInMonth && !cur.isAfter(clampedEnd); guard++) {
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

    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json({
      studioName: user.studioName,
      allowBookingInquiry: user.allowBookingInquiry !== false,
      year,
      month,
      days,
    });
  } catch (err) {
    console.error('Public schedule error:', err);
    res.status(500).json({ error: '加载档期失败' });
  }
});

// Client submits a booking inquiry from the public schedule page (strictly rate-limited + honeypot)
router.post('/schedule/:shareToken/inquiries', inquiryLimiter, async (req: Request, res: Response) => {
  try {
    const ip = safeClientIp(req);
    // Honeypot anti-bot field: bots fill hidden 'website' field
    if (req.body?.website) {
      void logSecurityEvent({
        scope: 'PUBLIC_INQUIRY',
        account: String(req.params.shareToken).slice(0, 24),
        eventType: 'LOGIN_FAILED',
        ip,
        detail: '公开预约触发蜜罐拦截',
      });
      res.status(201).json({ success: true });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { shareToken: String(req.params.shareToken) },
      select: { id: true, disabled: true, allowBookingInquiry: true },
    });
    if (!user || user.disabled) {
      res.status(404).json({ error: '档期链接不存在或已失效' });
      return;
    }
    if (!user.allowBookingInquiry) {
      res.status(403).json({ error: '化妆师暂未开启在线预约意向提交' });
      return;
    }

    const clientName = String(req.body?.clientName || '').trim().slice(0, 40);
    const clientPhone = String(req.body?.clientPhone || '').trim().slice(0, 24) || null;
    const clientWechat = String(req.body?.clientWechat || '').trim().slice(0, 40) || null;
    const serviceDate = String(req.body?.serviceDate || '').trim();
    const serviceType = String(req.body?.serviceType || '新娘全天跟妆').trim().slice(0, 40);
    const notes = String(req.body?.notes || '').trim().slice(0, 300);

    if (!clientName) {
      res.status(400).json({ error: '请填写您的称呼' });
      return;
    }
    if (!clientPhone && !clientWechat) {
      res.status(400).json({ error: '请至少填写手机号或微信号以便化妆师联系您' });
      return;
    }
    if (!isValidYmd(serviceDate)) {
      res.status(400).json({ error: '请选择有效的预约日期' });
      return;
    }
    const todayStr = nowChina().format('YYYY-MM-DD');
    if (serviceDate < todayStr) {
      res.status(400).json({ error: '不能预约过去的日期' });
      return;
    }

    const [isBlocked, pendingCount, recentDup] = await Promise.all([
      prisma.blockedDate.findFirst({ where: { userId: user.id, date: serviceDate }, select: { id: true } }),
      prisma.bookingInquiry.count({ where: { userId: user.id, status: 'PENDING' } }),
      prisma.bookingInquiry.findFirst({
        where: {
          userId: user.id,
          serviceDate,
          createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) },
          ...(clientPhone ? { clientPhone } : { clientWechat }),
        },
        select: { id: true },
      }),
    ]);

    if (isBlocked) {
      res.status(409).json({ error: '化妆师当日休息，暂不接单，请换个日期试试' });
      return;
    }
    if (pendingCount >= 200) {
      res.status(429).json({ error: '当前预约咨询较多，请直接联系化妆师微信' });
      return;
    }
    if (recentDup) {
      res.status(200).json({
        success: true,
        id: recentDup.id,
        message: '您刚刚已提交过当日预约，化妆师会尽快联系您 ✨',
      });
      return;
    }

    const inquiry = await prisma.bookingInquiry.create({
      data: {
        userId: user.id,
        clientName,
        clientPhone,
        clientWechat,
        serviceDate,
        serviceType,
        notes,
        ip,
      },
    });

    res.status(201).json({
      success: true,
      id: inquiry.id,
      message: '预约意向已提交，化妆师会尽快联系您确认档期 ✨',
    });
  } catch (err) {
    console.error('Submit public inquiry error:', err);
    res.status(500).json({ error: '提交预约失败，请稍后重试' });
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
      select: { id: true, studioName: true, disabled: true },
    });

    if (!user || user.disabled) {
      res.status(404).send('Not Found');
      return;
    }

    const cutoffDate = nowChina().subtract(1, 'year').format('YYYY-MM-DD');
    const [orders, reminders] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId: user.id,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: { gte: cutoffDate },
        },
        select: {
          id: true,
          serviceDate: true,
          endDate: true,
          startTime: true,
          endTime: true,
          clientName: true,
          serviceType: true,
          location: true,
          status: true,
          notes: true,
          updatedAt: true,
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
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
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
      'BEGIN:VTIMEZONE',
      'TZID:Asia/Shanghai',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:+0800',
      'TZOFFSETTO:+0800',
      'TZNAME:CST',
      'END:STANDARD',
      'END:VTIMEZONE',
    ];

    const toUtcStamp = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const safeHm = (t?: string | null, fallback = '0600') =>
      t && /^\d{2}:\d{2}$/.test(t) ? t.replace(':', '') : fallback;

    for (const o of orders) {
      if (!isValidYmd(o.serviceDate)) continue;
      const startHm = safeHm(o.startTime, '0600');
      const endYmd = o.endDate && isValidYmd(o.endDate) && o.endDate >= o.serviceDate ? o.endDate : o.serviceDate;
      let endHm = safeHm(o.endTime, '1400');
      if (endYmd === o.serviceDate && endHm <= startHm) {
        const nextHour = Math.min(23, Number(startHm.slice(0, 2)) + 1);
        endHm = `${String(nextHour).padStart(2, '0')}${startHm.slice(2)}`;
      }
      const dtStart = `${o.serviceDate.replace(/-/g, '')}T${startHm}00`;
      const dtEnd = `${endYmd.replace(/-/g, '')}T${endHm}00`;
      const dtStamp = toUtcStamp(o.updatedAt);

      lines.push(
        'BEGIN:VEVENT',
        `UID:${o.id}@makeup-studio-h5`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;TZID=Asia/Shanghai:${dtStart}`,
        `DTEND;TZID=Asia/Shanghai:${dtEnd}`,
        `SUMMARY:${escapeIcs(`${o.clientName} · ${o.serviceType}`)}`,
        `LOCATION:${escapeIcs(o.location || '待定地点')}`,
        `DESCRIPTION:${escapeIcs(`状态: ${o.status}\n备注: ${o.notes || '无'}`)}`,
        'END:VEVENT'
      );
    }

    // Include personal reminders / birthdays / anniversaries with native iOS VALARM alerts
    const typeEmoji = (t: string) => (t === 'BIRTHDAY' ? '🎂 ' : t === 'ANNIVERSARY' ? '💝 ' : '🔔 ');
    for (const r of reminders) {
      if (!isValidYmd(r.solarDate)) continue;
      const ymd = r.solarDate.replace(/-/g, '');
      const dtStamp = toUtcStamp(r.updatedAt);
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
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(lines.join('\r\n'));
  } catch {
    res.status(500).send('Internal Server Error');
  }
});

export default router;
