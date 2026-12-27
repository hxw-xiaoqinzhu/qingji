import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { isValidTimeHm, isValidYmd, safeShortStr } from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

const VALID_TYPES = new Set(['TASK', 'BIRTHDAY', 'ANNIVERSARY']);
const VALID_CAL = new Set(['SOLAR', 'LUNAR']);
const VALID_REPEAT = new Set(['NONE', 'YEARLY', 'MONTHLY']);

function clampInt(raw: unknown, min: number, max: number): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const t = Math.trunc(n);
  if (t < min || t > max) return null;
  return t;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const showDeleted = req.query.deleted === 'true';
    const reminders = await prisma.calendarReminder.findMany({
      where: {
        userId: req.user!.userId,
        deletedAt: showDeleted ? { not: null } : null,
      },
      orderBy: showDeleted ? [{ deletedAt: 'desc' }] : [{ createdAt: 'desc' }],
    });
    res.json({ reminders });
  } catch (err) {
    console.error('List reminders error:', err);
    res.status(500).json({ error: '加载提醒事项失败' });
  }
});

router.delete('/trash/empty', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.calendarReminder.deleteMany({
      where: {
        userId: req.user!.userId,
        deletedAt: { not: null },
      },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '清空提醒回收站失败' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const reminder = await prisma.calendarReminder.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!reminder) {
      res.status(404).json({ error: '提醒事项不存在' });
      return;
    }
    res.json({ reminder });
  } catch {
    res.status(500).json({ error: '加载提醒详情失败' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const {
      type = 'TASK',
      title,
      calendarType = 'SOLAR',
      solarDate,
      lunarMonth = null,
      lunarDay = null,
      repeatType = 'NONE',
      remindTime = null,
      note = '',
    } = req.body || {};

    const cleanTitle = safeShortStr(title, 100);
    if (!cleanTitle) {
      res.status(400).json({ error: '请输入事项标题' });
      return;
    }
    if (!isValidYmd(solarDate)) {
      res.status(400).json({ error: '请选择有效日期' });
      return;
    }

    const safeCal = VALID_CAL.has(calendarType) ? calendarType : 'SOLAR';
    const safeTime = remindTime && isValidTimeHm(remindTime) ? remindTime.trim() : null;
    const reminder = await prisma.calendarReminder.create({
      data: {
        userId: req.user!.userId,
        type: VALID_TYPES.has(type) ? type : 'TASK',
        title: cleanTitle,
        calendarType: safeCal,
        solarDate: solarDate.trim(),
        lunarMonth: safeCal === 'LUNAR' ? clampInt(lunarMonth, 1, 12) : null,
        lunarDay: safeCal === 'LUNAR' ? clampInt(lunarDay, 1, 30) : null,
        repeatType: VALID_REPEAT.has(repeatType) ? repeatType : 'NONE',
        remindTime: safeTime,
        note: safeShortStr(note, 500),
      },
    });
    res.status(201).json({ reminder });
  } catch (err) {
    console.error('Create reminder error:', err);
    res.status(500).json({ error: '保存提醒失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.calendarReminder.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '提醒事项不存在' });
      return;
    }

    const { type, title, calendarType, solarDate, lunarMonth, lunarDay, repeatType, remindTime, note } = req.body || {};
    const nextCal = calendarType !== undefined ? (VALID_CAL.has(calendarType) ? calendarType : 'SOLAR') : existing.calendarType;
    if (solarDate !== undefined && !isValidYmd(solarDate)) {
      res.status(400).json({ error: '请选择有效日期' });
      return;
    }
    const cleanTitle = title !== undefined ? safeShortStr(title, 100) : undefined;
    if (cleanTitle !== undefined && !cleanTitle) {
      res.status(400).json({ error: '事项标题不能为空' });
      return;
    }

    const reminder = await prisma.calendarReminder.update({
      where: { id: existing.id },
      data: {
        ...(type !== undefined ? { type: VALID_TYPES.has(type) ? type : 'TASK' } : {}),
        ...(cleanTitle !== undefined ? { title: cleanTitle } : {}),
        calendarType: nextCal,
        ...(solarDate !== undefined ? { solarDate: String(solarDate).trim() } : {}),
        lunarMonth: nextCal === 'LUNAR' ? (lunarMonth !== undefined ? clampInt(lunarMonth, 1, 12) : existing.lunarMonth) : null,
        lunarDay: nextCal === 'LUNAR' ? (lunarDay !== undefined ? clampInt(lunarDay, 1, 30) : existing.lunarDay) : null,
        ...(repeatType !== undefined ? { repeatType: VALID_REPEAT.has(repeatType) ? repeatType : 'NONE' } : {}),
        ...(remindTime !== undefined ? { remindTime: remindTime && isValidTimeHm(remindTime) ? remindTime.trim() : null } : {}),
        ...(note !== undefined ? { note: safeShortStr(note, 500) } : {}),
      },
    });
    res.json({ reminder });
  } catch (err) {
    console.error('Update reminder error:', err);
    res.status(500).json({ error: '更新提醒失败' });
  }
});

router.post('/:id/restore', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.calendarReminder.updateMany({
      where: { id: String(req.params.id), userId: req.user!.userId },
      data: { deletedAt: null },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '恢复提醒失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const permanent = req.query.permanent === 'true';
    if (permanent) {
      await prisma.calendarReminder.deleteMany({
        where: { id: String(req.params.id), userId: req.user!.userId },
      });
    } else {
      await prisma.calendarReminder.updateMany({
        where: { id: String(req.params.id), userId: req.user!.userId, deletedAt: null },
        data: { deletedAt: new Date() },
      });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Delete reminder error:', err);
    res.status(500).json({ error: '删除提醒失败' });
  }
});

export default router;
