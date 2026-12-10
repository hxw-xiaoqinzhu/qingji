import { Router, Response } from 'express';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const expenses = await prisma.expense.findMany({
    where: { userId: req.user!.userId },
    orderBy: { incurredAt: 'desc' },
  });
  res.json({ expenses });
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { category, amount, incurredAt, note = '', orderId } = req.body;
    const numAmount = Number(amount);
    if (!category || !Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 10_000_000) {
      res.status(400).json({ error: '请填写有效的支出分类与金额' });
      return;
    }

    // Prevent cross-tenant IDOR: verify linked order belongs to the authenticated user
    let verifiedOrderId: string | null = null;
    if (orderId) {
      const ownOrder = await prisma.order.findFirst({
        where: { id: String(orderId), userId: req.user!.userId },
        select: { id: true },
      });
      if (!ownOrder) {
        res.status(404).json({ error: '关联订单不存在' });
        return;
      }
      verifiedOrderId = ownOrder.id;
    }

    const expense = await prisma.expense.create({
      data: {
        userId: req.user!.userId,
        orderId: verifiedOrderId,
        category: String(category).trim().slice(0, 40),
        amount: numAmount,
        incurredAt: incurredAt
          ? /^\d{4}-\d{2}-\d{2}$/.test(String(incurredAt))
            ? dayjs(`${incurredAt}T12:00:00`).toDate()
            : dayjs(incurredAt).toDate()
          : new Date(),
        note: String(note || '').trim().slice(0, 500),
      },
    });
    res.status(201).json({ expense });
  } catch {
    res.status(500).json({ error: '记录支出失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  await prisma.expense.deleteMany({
    where: { id: String(req.params.id), userId: req.user!.userId },
  });
  res.json({ success: true });
});

export default router;
