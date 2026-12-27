import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const q = String(req.query.search || '').trim();

    const clients = await prisma.client.findMany({
      where: {
        userId,
        orders: { some: { deletedAt: null } },
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { phone: { contains: q } },
                { wechat: { contains: q } },
                { skinType: { contains: q } },
                { allergyNote: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        orders: {
          where: { deletedAt: null },
          select: {
            id: true,
            title: true,
            serviceType: true,
            serviceDate: true,
            endDate: true,
            startTime: true,
            endTime: true,
            location: true,
            status: true,
            totalAmount: true,
            depositPaid: true,
            balanceDue: true,
            notes: true,
            skinType: true,
            allergyNote: true,
          },
          orderBy: { serviceDate: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      clients: clients.map((c) => {
        const validOrders = c.orders.filter((o) => o.status !== 'CANCELLED');
        return {
          ...c,
          orderCount: validOrders.length,
          totalSpent: Number(validOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
          receivedAmount: Number(validOrders.reduce((s, o) => s + o.depositPaid, 0).toFixed(2)),
          pendingBalance: Number(validOrders.reduce((s, o) => s + o.balanceDue, 0).toFixed(2)),
          lastServiceDate: validOrders[0]?.serviceDate || c.orders[0]?.serviceDate || null,
        };
      }),
    });
  } catch (err) {
    console.error('List clients error:', err);
    res.status(500).json({ error: '获取客户列表失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.client.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '客户不存在' });
      return;
    }
    await prisma.client.delete({ where: { id: existing.id } });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete client error:', err);
    res.status(500).json({ error: '删除客户失败' });
  }
});

router.get('/:id/history', async (req: AuthRequest, res: Response) => {
  try {
    const client = await prisma.client.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
      include: {
        orders: {
          where: { deletedAt: null },
          include: {
            extraItems: true,
          },
          orderBy: { serviceDate: 'desc' },
        },
      },
    });
    if (!client) {
      res.status(404).json({ error: '客户不存在' });
      return;
    }

    const parsedOrders = client.orders.map((o) => {
      let referenceImages: string[] = [];
      let checklist: any[] = [];
      try {
        const parsed = JSON.parse(o.referenceImages || '[]');
        referenceImages = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
      } catch {
        referenceImages = [];
      }
      try {
        const parsed = JSON.parse(o.checklistJson || '[]');
        checklist = Array.isArray(parsed) ? parsed : [];
      } catch {
        checklist = [];
      }
      return { ...o, referenceImages, checklist };
    });

    const validOrders = parsedOrders.filter((o) => o.status !== 'CANCELLED');
    const gallery = validOrders.flatMap((o) =>
      o.referenceImages.map((url) => ({
        url,
        orderId: o.id,
        serviceDate: o.serviceDate,
        serviceType: o.serviceType,
      }))
    );

    res.json({
      client: {
        ...client,
        orders: parsedOrders,
        orderCount: validOrders.length,
        totalSpent: Number(validOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
        receivedAmount: Number(validOrders.reduce((s, o) => s + o.depositPaid, 0).toFixed(2)),
        pendingBalance: Number(validOrders.reduce((s, o) => s + o.balanceDue, 0).toFixed(2)),
        gallery,
      },
    });
  } catch (err) {
    console.error('Client history error:', err);
    res.status(500).json({ error: '获取客户详情失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.client.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '客户不存在' });
      return;
    }
    const { name, phone, wechat, source, skinType, allergyNote, hairNote } = req.body || {};
    const data: Record<string, string | null> = {};
    if (name !== undefined) {
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 60) : '';
      if (!cleanName) {
        res.status(400).json({ error: '客户姓名不能为空' });
        return;
      }
      data.name = cleanName;
    }
    const optStr = (v: unknown, maxLen: number) =>
      v === null ? null : typeof v === 'string' ? v.trim().slice(0, maxLen) || null : undefined;
    const cPhone = optStr(phone, 30);
    if (cPhone !== undefined) data.phone = cPhone;
    const cWechat = optStr(wechat, 60);
    if (cWechat !== undefined) data.wechat = cWechat;
    const cSource = optStr(source, 60);
    if (cSource !== undefined) data.source = cSource;
    const cSkin = optStr(skinType, 120);
    if (cSkin !== undefined) data.skinType = cSkin;
    const cAllergy = optStr(allergyNote, 300);
    if (cAllergy !== undefined) data.allergyNote = cAllergy;
    const cHair = optStr(hairNote, 300);
    if (cHair !== undefined) data.hairNote = cHair;

    const client = await prisma.client.update({
      where: { id: existing.id },
      data,
    });
    res.json({ client });
  } catch (err) {
    console.error('Update client error:', err);
    res.status(500).json({ error: '更新客户信息失败' });
  }
});

export default router;
