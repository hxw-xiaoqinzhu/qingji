import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const status = String(req.query.status || 'ALL');
    const inquiries = await prisma.bookingInquiry.findMany({
      where: {
        userId,
        ...(status !== 'ALL' ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const pendingCount = await prisma.bookingInquiry.count({
      where: { userId, status: 'PENDING' },
    });
    res.json({ inquiries, pendingCount });
  } catch (err) {
    console.error('List inquiries error:', err);
    res.status(500).json({ error: '获取预约意向失败' });
  }
});

router.post('/:id/convert', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const inquiry = await prisma.bookingInquiry.findFirst({
      where: { id: String(req.params.id), userId },
    });
    if (!inquiry) {
      res.status(404).json({ error: '预约意向不存在' });
      return;
    }

    // Find or create Client
    let client = await prisma.client.findFirst({
      where: {
        userId,
        ...(inquiry.clientPhone
          ? { OR: [{ phone: inquiry.clientPhone }, { name: inquiry.clientName }] }
          : { name: inquiry.clientName }),
      },
    });
    if (!client) {
      client = await prisma.client.create({
        data: {
          userId,
          name: inquiry.clientName,
          phone: inquiry.clientPhone,
          wechat: inquiry.clientWechat,
          source: '档期表预约',
        },
      });
    }

    const order = await prisma.order.create({
      data: {
        userId,
        clientId: client.id,
        clientName: inquiry.clientName,
        clientPhone: inquiry.clientPhone,
        title: `${inquiry.clientName} · ${inquiry.serviceType}`,
        serviceType: inquiry.serviceType,
        serviceDate: inquiry.serviceDate,
        startTime: '06:00',
        endTime: '14:00',
        status: 'RESERVED',
        notes: [inquiry.notes, inquiry.clientWechat ? `微信: ${inquiry.clientWechat}` : ''].filter(Boolean).join(' · '),
      },
    });

    await prisma.bookingInquiry.update({
      where: { id: inquiry.id },
      data: { status: 'CONVERTED', convertedOrderId: order.id },
    });

    res.status(201).json({ order });
  } catch (err) {
    console.error('Convert inquiry error:', err);
    res.status(500).json({ error: '转为正式订单失败' });
  }
});

router.post('/:id/dismiss', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.bookingInquiry.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '预约意向不存在' });
      return;
    }
    await prisma.bookingInquiry.update({
      where: { id: existing.id },
      data: { status: 'DISMISSED' },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '操作失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.bookingInquiry.deleteMany({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '删除失败' });
  }
});

export default router;
