import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { sanitizeChecklist } from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const status = String(req.query.status || 'ALL');
    const [inquiries, pendingCount] = await Promise.all([
      prisma.bookingInquiry.findMany({
        where: {
          userId,
          ...(status !== 'ALL' ? { status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.bookingInquiry.count({
        where: { userId, status: 'PENDING' },
      }),
    ]);
    res.json({ inquiries, pendingCount });
  } catch (err) {
    console.error('List inquiries error:', err);
    res.status(500).json({ error: '获取预约意向失败' });
  }
});

router.post('/:id/convert', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const inquiryId = String(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      const inquiry = await tx.bookingInquiry.findFirst({
        where: { id: inquiryId, userId },
      });
      if (!inquiry) return { kind: 'not_found' as const };
      if (inquiry.status !== 'PENDING') {
        return { kind: 'already_handled' as const, status: inquiry.status };
      }

      // Atomically claim PENDING -> CONVERTED so parallel clicks can never double-create orders
      const claimed = await tx.bookingInquiry.updateMany({
        where: { id: inquiry.id, userId, status: 'PENDING' },
        data: { status: 'CONVERTED' },
      });
      if (claimed.count === 0) {
        return { kind: 'already_handled' as const, status: 'CONVERTED' };
      }

      // Safe client lookup: match exact phone first so same-name customers never merge
      let client = inquiry.clientPhone
        ? await tx.client.findFirst({ where: { userId, phone: inquiry.clientPhone } })
        : null;
      if (!client) {
        client = await tx.client.findFirst({
          where: {
            userId,
            name: inquiry.clientName,
            ...(inquiry.clientPhone ? { phone: null } : {}),
          },
        });
      }
      if (!client) {
        client = await tx.client.create({
          data: {
            userId,
            name: inquiry.clientName,
            phone: inquiry.clientPhone,
            wechat: inquiry.clientWechat,
            source: '档期表预约',
          },
        });
      } else if ((inquiry.clientPhone && !client.phone) || (inquiry.clientWechat && !client.wechat)) {
        client = await tx.client.update({
          where: { id: client.id },
          data: {
            phone: client.phone || inquiry.clientPhone,
            wechat: client.wechat || inquiry.clientWechat,
          },
        });
      }

      // Populate user's checklist template + match PackageTemplate price if available
      const [userRow, matchedPkg] = await Promise.all([
        tx.user.findUnique({ where: { id: userId }, select: { checklistTemplate: true } }),
        tx.packageTemplate.findFirst({
          where: { userId, name: inquiry.serviceType },
          select: { price: true },
        }),
      ]);
      let checklistLabels: string[] = [];
      try {
        checklistLabels = JSON.parse(userRow?.checklistTemplate || '[]');
      } catch {
        checklistLabels = [];
      }
      const checklist = sanitizeChecklist(
        checklistLabels.map((label, idx) => ({ id: `chk-${idx + 1}`, label: String(label), checked: false }))
      );
      const basePrice = matchedPkg && Number.isFinite(matchedPkg.price) && matchedPkg.price > 0 ? Number(matchedPkg.price.toFixed(2)) : 0;

      const order = await tx.order.create({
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
          basePrice,
          totalAmount: basePrice,
          balanceDue: basePrice,
          checklistJson: JSON.stringify(checklist),
          notes: [inquiry.notes, inquiry.clientWechat ? `微信: ${inquiry.clientWechat}` : ''].filter(Boolean).join(' · '),
        },
      });

      await tx.bookingInquiry.update({
        where: { id: inquiry.id },
        data: { convertedOrderId: order.id },
      });

      return { kind: 'ok' as const, order };
    });

    if (result.kind === 'not_found') {
      res.status(404).json({ error: '预约意向不存在' });
      return;
    }
    if (result.kind === 'already_handled') {
      res.status(409).json({ error: '该预约意向已处理，无需重复转单' });
      return;
    }

    res.status(201).json({ order: result.order });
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
