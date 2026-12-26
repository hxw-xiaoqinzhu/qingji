import { Router, Response } from 'express';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { cleanupOrphanUploadedFiles } from '../lib/uploadCleanup';
import { isValidTimeHm, safeMoney, sanitizeReferenceImages, validateOrderDates } from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatOrder(o: any) {
  return {
    ...o,
    referenceImages: (() => {
      try {
        return JSON.parse(o.referenceImages || '[]');
      } catch {
        return [];
      }
    })(),
    checklist: (() => {
      try {
        return JSON.parse(o.checklistJson || '[]');
      } catch {
        return [];
      }
    })(),
  };
}

async function checkScheduleConflict(
  userId: string,
  serviceDate: string,
  startTime: string,
  endTime: string,
  excludeOrderId?: string,
  endDate?: string | null
) {
  const effectiveEnd = endDate && endDate >= serviceDate ? endDate : serviceDate;

  // Query all active orders whose [serviceDate, endDate||serviceDate] overlaps [serviceDate, effectiveEnd]
  const existingOrders = await prisma.order.findMany({
    where: {
      userId,
      deletedAt: null,
      status: { not: 'CANCELLED' },
      ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
      OR: [
        { serviceDate: { gte: serviceDate, lte: effectiveEnd } },
        { serviceDate: { lte: effectiveEnd }, endDate: { gte: serviceDate } },
      ],
    },
  });

  const newStart = timeToMinutes(startTime);
  const newEnd = timeToMinutes(endTime);
  const isNewMultiDay = effectiveEnd > serviceDate;

  const conflicts: Array<{ id: string; title: string; clientName: string; startTime: string; endTime: string; reason: string }> = [];

  for (const order of existingOrders) {
    const oEndDate = order.endDate && order.endDate >= order.serviceDate ? order.endDate : order.serviceDate;
    const isExistingMultiDay = oEndDate > order.serviceDate;

    // If either order spans multiple days and dates overlap, flag direct multi-day date conflict
    if (isNewMultiDay || isExistingMultiDay) {
      conflicts.push({
        id: order.id,
        title: order.title,
        clientName: order.clientName,
        startTime: order.startTime,
        endTime: order.endTime,
        reason: `多日行程日期重叠（${order.serviceDate}${order.endDate ? ` 至 ${order.endDate}` : ''}）`,
      });
      continue;
    }

    const oStart = timeToMinutes(order.startTime);
    const oEnd = timeToMinutes(order.endTime);

    const overlaps = newStart < oEnd && newEnd > oStart;
    const gapBefore = newStart >= oEnd ? newStart - oEnd : Infinity;
    const gapAfter = oStart >= newEnd ? oStart - newEnd : Infinity;
    const minGap = Math.min(gapBefore, gapAfter);

    if (overlaps) {
      conflicts.push({
        id: order.id,
        title: order.title,
        clientName: order.clientName,
        startTime: order.startTime,
        endTime: order.endTime,
        reason: '时间段重叠',
      });
    } else if (minGap < 60) {
      conflicts.push({
        id: order.id,
        title: order.title,
        clientName: order.clientName,
        startTime: order.startTime,
        endTime: order.endTime,
        reason: `与已有行程间隔仅 ${minGap} 分钟（不足60分钟）`,
      });
    }
  }

  return conflicts;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, search, deleted, date } = req.query as Record<string, string>;
    const where: any = {
      userId: req.user!.userId,
      deletedAt: deleted === 'true' ? { not: null } : null,
    };

    if (date) {
      where.OR = [
        { serviceDate: date },
        { serviceDate: { lte: date }, endDate: { gte: date } },
      ];
    }

    if (status && status !== 'ALL') {
      if (status === 'PENDING_SERVICE') {
        where.status = { in: ['RESERVED', 'LOCKED'] };
      } else if (status === 'PENDING_BALANCE') {
        where.balanceDue = { gt: 0 };
        where.status = { not: 'CANCELLED' };
      } else if (status === 'COMPLETED') {
        where.status = { in: ['COMPLETED', 'SETTLED'] };
      } else {
        where.status = status;
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { clientName: { contains: q } },
            { clientPhone: { contains: q } },
            { location: { contains: q } },
            { title: { contains: q } },
            { serviceType: { contains: q } },
            { notes: { contains: q } },
          ],
        },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        extraItems: true,
        payments: { orderBy: { paidAt: 'desc' } },
      },
      orderBy: [{ serviceDate: 'asc' }, { startTime: 'asc' }],
    });

    // Also compute pending balance count for tab badge
    const pendingBalanceCount = await prisma.order.count({
      where: {
        userId: req.user!.userId,
        deletedAt: null,
        status: { not: 'CANCELLED' },
        balanceDue: { gt: 0 },
      },
    });

    res.json({
      orders: orders.map(formatOrder),
      pendingBalanceCount,
    });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: '获取订单列表失败' });
  }
});

// Smart alerts: tomorrow's bookings + overdue unpaid balances
router.get('/smart-alerts', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const today = dayjs().format('YYYY-MM-DD');
    const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');

    const [tomorrowOrders, overdueBalanceOrders] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: tomorrow,
        },
        orderBy: { startTime: 'asc' },
        select: {
          id: true,
          clientName: true,
          clientPhone: true,
          title: true,
          serviceType: true,
          serviceDate: true,
          startTime: true,
          location: true,
          balanceDue: true,
        },
      }),
      prisma.order.findMany({
        where: {
          userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: { lte: today },
          balanceDue: { gt: 0 },
        },
        orderBy: { serviceDate: 'desc' },
        take: 10,
        select: {
          id: true,
          clientName: true,
          clientPhone: true,
          title: true,
          serviceDate: true,
          totalAmount: true,
          depositPaid: true,
          balanceDue: true,
        },
      }),
    ]);

    res.json({ tomorrowOrders, overdueBalanceOrders });
  } catch (err) {
    console.error('Smart alerts error:', err);
    res.status(500).json({ error: '加载智能提醒失败' });
  }
});

// Unpaid assistant fees list
router.get('/assistant-dues', async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        userId: req.user!.userId,
        deletedAt: null,
        status: { not: 'CANCELLED' },
        assistantFee: { gt: 0 },
        assistantPaid: false,
      },
      orderBy: { serviceDate: 'desc' },
      select: {
        id: true,
        clientName: true,
        title: true,
        serviceDate: true,
        assistantName: true,
        assistantFee: true,
        assistantPaid: true,
      },
    });
    const totalDue = Number(orders.reduce((s, o) => s + (o.assistantFee || 0), 0).toFixed(2));
    res.json({ orders, totalDue });
  } catch (err) {
    console.error('Assistant dues error:', err);
    res.status(500).json({ error: '加载待结助理费失败' });
  }
});

router.post('/:id/settle-assistant', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const orderId = String(req.params.id);
    const recordExpense = req.body?.recordExpense !== false;

    const outcome = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId, deletedAt: null },
      });
      if (!order) return { kind: 'not_found' as const };
      if (order.assistantPaid) return { kind: 'already_paid' as const };

      // Atomic conditional update so concurrent clicks can NEVER create duplicate expenses
      const claimed = await tx.order.updateMany({
        where: { id: order.id, userId, deletedAt: null, assistantPaid: false },
        data: { assistantPaid: true },
      });
      if (claimed.count === 0) return { kind: 'already_paid' as const };

      if (recordExpense && order.assistantFee > 0) {
        await tx.expense.create({
          data: {
            userId,
            orderId: order.id,
            category: '助理费用',
            amount: safeMoney(order.assistantFee),
            incurredAt: new Date(),
            note: `结算助理费：${order.assistantName || '跟妆助理'}（${order.clientName} · ${order.serviceDate}）`,
          },
        });
      }
      return { kind: 'ok' as const };
    });

    if (outcome.kind === 'not_found') {
      res.status(404).json({ error: '订单不存在' });
      return;
    }
    if (outcome.kind === 'already_paid') {
      res.json({ success: true, alreadyPaid: true });
      return;
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Settle assistant error:', err);
    res.status(500).json({ error: '结算助理费失败' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
      include: {
        client: true,
        extraItems: true,
        payments: { orderBy: { paidAt: 'desc' } },
        expenses: { orderBy: { incurredAt: 'desc' } },
      },
    });

    if (!order) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    res.json({ order: formatOrder(order) });
  } catch {
    res.status(500).json({ error: '获取订单详情失败' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    const {
      clientName,
      clientPhone,
      clientWechat,
      clientSource,
      title,
      serviceType = '新娘全天跟妆',
      serviceDate,
      endDate,
      startTime = '05:30',
      endTime = '13:30',
      commuteMinutes = 45,
      location = '',
      basePrice = 0,
      discount = 0,
      depositPaid = 0,
      paymentChannel = 'WECHAT',
      extraItems = [],
      assistantName = '',
      assistantFee = 0,
      assistantPaid = false,
      channelCommission = 0,
      notes = '',
      skinType = '',
      allergyNote = '',
      referenceImages = [],
      checklist,
      force = false,
    } = body;

    if (!clientName || !serviceDate) {
      res.status(400).json({ error: '请填写客户姓名和服务日期' });
      return;
    }

    const dateCheck = validateOrderDates(serviceDate, endDate);
    if (!dateCheck.ok) {
      res.status(400).json({ error: dateCheck.error });
      return;
    }
    const safeServiceDate = dateCheck.serviceDate;
    const safeEndDate = dateCheck.endDate;
    const safeStartTime = isValidTimeHm(startTime) ? startTime.trim() : '05:30';
    const safeEndTime = isValidTimeHm(endTime) ? endTime.trim() : '13:30';

    if (!force) {
      const conflicts = await checkScheduleConflict(
        req.user!.userId,
        safeServiceDate,
        safeStartTime,
        safeEndTime,
        undefined,
        safeEndDate
      );
      if (conflicts.length > 0) {
        res.status(409).json({
          code: 'SCHEDULE_CONFLICT',
          error: '检测到档期时间冲突或间隔不足 60 分钟',
          conflicts,
        });
        return;
      }
    }

    // Auto-find or create client
    let client = await prisma.client.findFirst({
      where: {
        userId: req.user!.userId,
        ...(clientPhone ? { OR: [{ phone: clientPhone }, { name: clientName }] } : { name: clientName }),
      },
    });

    if (!client) {
      client = await prisma.client.create({
        data: {
          userId: req.user!.userId,
          name: clientName,
          phone: clientPhone || null,
          wechat: clientWechat || null,
          source: clientSource || null,
          skinType: skinType || null,
          allergyNote: allergyNote || null,
        },
      });
    } else if (skinType || allergyNote || clientPhone) {
      client = await prisma.client.update({
        where: { id: client.id },
        data: {
          phone: clientPhone || client.phone,
          skinType: skinType || client.skinType,
          allergyNote: allergyNote || client.allergyNote,
        },
      });
    }

    const parsedExtras = Array.isArray(extraItems)
      ? extraItems
          .filter((item: any) => item.name)
          .map((item: any) => {
            const unitPrice = safeMoney(item.unitPrice, 0);
            const quantity = Math.max(1, Math.min(999, Math.trunc(Number(item.quantity) || 1)));
            return {
              name: String(item.name).trim().slice(0, 80),
              unitPrice,
              quantity,
              subtotal: safeMoney(unitPrice * quantity, 0),
            };
          })
      : [];

    const extraTotal = safeMoney(parsedExtras.reduce((sum: number, i: any) => sum + i.subtotal, 0), 0);
    const safeBasePrice = safeMoney(basePrice, 0);
    const safeDiscount = safeMoney(discount, 0);
    const totalAmount = safeMoney(Math.max(0, safeBasePrice + extraTotal - safeDiscount), 0);
    const depositNum = safeMoney(depositPaid, 0);
    const balanceDue = safeMoney(Math.max(0, totalAmount - depositNum), 0);
    const safeCommute = Number.isFinite(Number(commuteMinutes)) && Number(commuteMinutes) >= 0 ? Math.min(600, Math.trunc(Number(commuteMinutes))) : 45;
    const safeRefImages = sanitizeReferenceImages(referenceImages);

    let status = body.status;
    if (!status) {
      if (totalAmount > 0 && balanceDue === 0) status = 'SETTLED';
      else if (depositNum > 0) status = 'LOCKED';
      else status = 'RESERVED';
    }

    // Default checklist from user template
    let finalChecklist = checklist;
    if (!Array.isArray(finalChecklist)) {
      const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
      let labels: string[] = [];
      try {
        labels = JSON.parse(user?.checklistTemplate || '[]');
      } catch {
        labels = [];
      }
      finalChecklist = labels.map((label, idx) => ({
        id: `chk-${idx + 1}`,
        label,
        checked: false,
      }));
    }

    const order = await prisma.order.create({
      data: {
        userId: req.user!.userId,
        clientId: client.id,
        clientName,
        clientPhone: clientPhone || null,
        title: title || `${clientName} · ${serviceType}`,
        serviceType,
        serviceDate: safeServiceDate,
        endDate: safeEndDate,
        startTime: safeStartTime,
        endTime: safeEndTime,
        commuteMinutes: safeCommute,
        location,
        status,
        basePrice: safeBasePrice,
        extraTotal,
        discount: safeDiscount,
        totalAmount,
        depositPaid: depositNum,
        balanceDue,
        assistantName: assistantName || null,
        assistantFee: safeMoney(assistantFee, 0),
        assistantPaid: Boolean(assistantPaid),
        channelCommission: safeMoney(channelCommission, 0),
        notes,
        skinType: skinType || null,
        allergyNote: allergyNote || null,
        referenceImages: JSON.stringify(safeRefImages),
        checklistJson: JSON.stringify(finalChecklist),
        extraItems: {
          create: parsedExtras,
        },
        ...(depositNum > 0
          ? {
              payments: {
                create: {
                  userId: req.user!.userId,
                  type: balanceDue === 0 ? 'BALANCE' : 'DEPOSIT',
                  amount: depositNum,
                  channel: paymentChannel,
                  note: balanceDue === 0 ? '全款收讫' : '锁档定金',
                },
              },
            }
          : {}),
      },
      include: {
        extraItems: true,
        payments: true,
      },
    });

    res.status(201).json({ order: formatOrder(order) });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: '创建订单失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
      include: { extraItems: true },
    });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    const body = req.body;
    const rawServiceDate = body.serviceDate ?? existing.serviceDate;
    const rawEndDate = body.endDate !== undefined ? body.endDate : existing.endDate;
    if (body.serviceDate !== undefined || body.endDate !== undefined) {
      const dateCheck = validateOrderDates(rawServiceDate, rawEndDate);
      if (!dateCheck.ok) {
        res.status(400).json({ error: dateCheck.error });
        return;
      }
      body.serviceDate = dateCheck.serviceDate;
      body.endDate = dateCheck.endDate;
    }
    const serviceDate = body.serviceDate ?? existing.serviceDate;
    const startTime = body.startTime !== undefined && isValidTimeHm(body.startTime) ? body.startTime.trim() : existing.startTime;
    const endTime = body.endTime !== undefined && isValidTimeHm(body.endTime) ? body.endTime.trim() : existing.endTime;

    if (
      !body.force &&
      (body.serviceDate !== undefined || body.endDate !== undefined || body.startTime !== undefined || body.endTime !== undefined)
    ) {
      const conflicts = await checkScheduleConflict(
        req.user!.userId,
        serviceDate,
        startTime,
        endTime,
        existing.id,
        body.endDate !== undefined ? body.endDate : existing.endDate
      );
      if (conflicts.length > 0) {
        res.status(409).json({
          code: 'SCHEDULE_CONFLICT',
          error: '检测到档期时间冲突或间隔不足 60 分钟',
          conflicts,
        });
        return;
      }
    }

    const updateData: any = {};
    const fields = [
      'clientName',
      'clientPhone',
      'title',
      'serviceType',
      'serviceDate',
      'endDate',
      'startTime',
      'endTime',
      'location',
      'status',
      'assistantName',
      'assistantPaid',
      'notes',
      'skinType',
      'allergyNote',
    ];
    for (const f of fields) {
      if (body[f] !== undefined) updateData[f] = body[f];
    }

    if (body.commuteMinutes !== undefined) {
      const cm = Number(body.commuteMinutes);
      updateData.commuteMinutes = Number.isFinite(cm) && cm >= 0 ? Math.min(600, Math.trunc(cm)) : 0;
    }
    if (body.assistantFee !== undefined) updateData.assistantFee = safeMoney(body.assistantFee, 0);
    if (body.channelCommission !== undefined) updateData.channelCommission = safeMoney(body.channelCommission, 0);
    let removedRefImages: string[] = [];
    if (body.referenceImages !== undefined) {
      const cleanRefs = sanitizeReferenceImages(body.referenceImages);
      updateData.referenceImages = JSON.stringify(cleanRefs);
      try {
        const oldRefs = JSON.parse(existing.referenceImages || '[]');
        if (Array.isArray(oldRefs)) {
          const nextSet = new Set(cleanRefs);
          removedRefImages = oldRefs.map(String).filter((u) => !nextSet.has(u));
        }
      } catch {
        removedRefImages = [];
      }
    }
    if (body.checklist !== undefined && Array.isArray(body.checklist)) {
      updateData.checklistJson = JSON.stringify(body.checklist);
    }

    // Recalculate financials if pricing changed
    const hasPricingChange =
      body.basePrice !== undefined ||
      body.discount !== undefined ||
      body.depositPaid !== undefined ||
      Array.isArray(body.extraItems);

    if (hasPricingChange) {
      let extraTotal = existing.extraTotal;
      if (Array.isArray(body.extraItems)) {
        await prisma.orderExtraItem.deleteMany({ where: { orderId: existing.id } });
        const parsedExtras = body.extraItems
          .filter((i: any) => i.name)
          .map((i: any) => {
            const unitPrice = Number(i.unitPrice) || 0;
            const quantity = Number(i.quantity) || 1;
            return {
              orderId: existing.id,
              name: String(i.name),
              unitPrice,
              quantity,
              subtotal: unitPrice * quantity,
            };
          });
        if (parsedExtras.length > 0) {
          await prisma.orderExtraItem.createMany({ data: parsedExtras });
        }
        extraTotal = parsedExtras.reduce((sum: number, i: any) => sum + i.subtotal, 0);
      }

      const basePrice = body.basePrice !== undefined ? safeMoney(body.basePrice, 0) : existing.basePrice;
      const discount = body.discount !== undefined ? safeMoney(body.discount, 0) : existing.discount;
      const depositPaid = body.depositPaid !== undefined ? safeMoney(body.depositPaid, 0) : existing.depositPaid;
      const totalAmount = safeMoney(Math.max(0, basePrice + extraTotal - discount), 0);
      const balanceDue = safeMoney(Math.max(0, totalAmount - depositPaid), 0);

      updateData.basePrice = basePrice;
      updateData.extraTotal = extraTotal;
      updateData.discount = discount;
      updateData.totalAmount = totalAmount;
      updateData.depositPaid = depositPaid;
      updateData.balanceDue = balanceDue;

      if (!body.status) {
        if (totalAmount > 0 && balanceDue === 0) updateData.status = 'SETTLED';
        else if (depositPaid > 0 && existing.status === 'RESERVED') updateData.status = 'LOCKED';
      }

      // Keep PaymentRecord strictly in sync when depositPaid is modified via order edit
      if (body.depositPaid !== undefined) {
        const existingPayments = await prisma.paymentRecord.findMany({
          where: { orderId: existing.id },
          orderBy: { paidAt: 'asc' },
        });
        const currentPaidSum = existingPayments.reduce((s, p) => s + p.amount, 0);
        const diff = depositPaid - currentPaidSum;

        if (depositPaid <= 0 && existingPayments.length > 0) {
          await prisma.paymentRecord.deleteMany({ where: { orderId: existing.id } });
        } else if (diff > 0.009) {
          await prisma.paymentRecord.create({
            data: {
              userId: req.user!.userId,
              orderId: existing.id,
              type: balanceDue === 0 ? 'BALANCE' : 'DEPOSIT',
              amount: Number(diff.toFixed(2)),
              channel: body.paymentChannel || 'WECHAT',
              note: currentPaidSum === 0 ? '锁档定金' : '编辑补充收款',
            },
          });
        } else if (diff < -0.009) {
          await prisma.paymentRecord.deleteMany({ where: { orderId: existing.id } });
          if (depositPaid > 0) {
            await prisma.paymentRecord.create({
              data: {
                userId: req.user!.userId,
                orderId: existing.id,
                type: balanceDue === 0 ? 'BALANCE' : 'DEPOSIT',
                amount: Number(depositPaid.toFixed(2)),
                channel: body.paymentChannel || 'WECHAT',
                note: '编辑调整已收款',
              },
            });
          }
        }
      }
    }

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        extraItems: true,
        payments: { orderBy: { paidAt: 'desc' } },
      },
    });

    if (removedRefImages.length > 0) {
      void cleanupOrphanUploadedFiles(removedRefImages, req.user!.userId);
    }

    res.json({ order: formatOrder(updated) });
  } catch (err) {
    console.error('Update order error:', err);
    res.status(500).json({ error: '更新订单失败' });
  }
});

router.delete('/trash/empty', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const trashed = await prisma.order.findMany({
      where: { userId, deletedAt: { not: null } },
      select: { id: true, clientId: true, referenceImages: true },
    });
    const clientIds = [...new Set(trashed.map((o) => o.clientId).filter(Boolean))] as string[];
    const candidateImgs: string[] = [];
    for (const o of trashed) {
      try {
        const arr = JSON.parse(o.referenceImages || '[]');
        if (Array.isArray(arr)) candidateImgs.push(...arr.map(String));
      } catch {
        // ignore
      }
    }

    await prisma.order.deleteMany({
      where: { userId, deletedAt: { not: null } },
    });

    if (candidateImgs.length > 0) {
      await cleanupOrphanUploadedFiles(candidateImgs, userId);
    }

    // Cascade-clean orphaned clients that have 0 remaining orders
    if (clientIds.length > 0) {
      await prisma.client.deleteMany({
        where: {
          userId,
          id: { in: clientIds },
          orders: { none: {} },
        },
      });
    }

    res.json({ success: true, deletedCount: trashed.length });
  } catch (err) {
    console.error('Empty trash error:', err);
    res.status(500).json({ error: '清空回收站失败' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const permanent = req.query.permanent === 'true';
    const existing = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    if (permanent) {
      let candidateImgs: string[] = [];
      try {
        const arr = JSON.parse(existing.referenceImages || '[]');
        if (Array.isArray(arr)) candidateImgs = arr.map(String);
      } catch {
        candidateImgs = [];
      }

      await prisma.order.delete({ where: { id: existing.id } });
      if (candidateImgs.length > 0) {
        await cleanupOrphanUploadedFiles(candidateImgs, req.user!.userId);
      }
      // If client has no remaining orders (active or trashed), remove orphaned client archive
      if (existing.clientId) {
        const remaining = await prisma.order.count({
          where: { clientId: existing.clientId },
        });
        if (remaining === 0) {
          await prisma.client.deleteMany({
            where: { id: existing.clientId, userId: req.user!.userId },
          });
        }
      }
    } else {
      await prisma.order.update({
        where: { id: existing.id },
        data: { deletedAt: new Date() },
      });
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '删除订单失败' });
  }
});

router.post('/:id/restore', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    const force = req.body?.force === true || req.query.force === 'true';
    if (!force && existing.status !== 'CANCELLED') {
      const conflicts = await checkScheduleConflict(
        req.user!.userId,
        existing.serviceDate,
        existing.startTime,
        existing.endTime,
        existing.id,
        existing.endDate
      );
      if (conflicts.length > 0) {
        res.status(409).json({
          code: 'SCHEDULE_CONFLICT',
          error: '恢复该订单将与现有档期冲突，是否仍要强制恢复？',
          conflicts,
        });
        return;
      }
    }

    const restored = await prisma.order.update({
      where: { id: existing.id },
      data: { deletedAt: null },
    });
    res.json({ order: formatOrder(restored) });
  } catch {
    res.status(500).json({ error: '恢复订单失败' });
  }
});

router.post('/:id/payments', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const orderId = String(req.params.id);

    const existing = await prisma.order.findFirst({
      where: { id: orderId, userId, deletedAt: null },
    });
    if (!existing) {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }
    if (existing.status === 'CANCELLED') {
      res.status(400).json({ error: '已取消的订单不能登记收款' });
      return;
    }

    const rawAmount = req.body.amount ?? existing.balanceDue;
    const amount = safeMoney(rawAmount, 0);
    if (!Number.isFinite(Number(rawAmount)) || amount <= 0) {
      res.status(400).json({ error: '收款金额必须大于 0' });
      return;
    }

    const type = req.body.type || (amount >= existing.balanceDue ? 'BALANCE' : 'DEPOSIT');
    const channel = String(req.body.channel || 'WECHAT').slice(0, 30);
    const note = String(req.body.note || (type === 'BALANCE' ? '结清尾款' : '收款入账')).slice(0, 200);
    const parsedPaidAt = req.body.paidAt ? dayjs(req.body.paidAt) : dayjs();
    const paidAt = parsedPaidAt.isValid() ? parsedPaidAt.toDate() : new Date();

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
      const fresh = await tx.order.findFirst({ where: { id: orderId, userId, deletedAt: null } });
      if (!fresh) return null;

      await tx.paymentRecord.create({
        data: { userId, orderId: fresh.id, type, amount, channel, paidAt, note },
      });

      const agg = await tx.paymentRecord.aggregate({
        where: { orderId: fresh.id },
        _sum: { amount: true },
      });
      const newPaid = safeMoney(Math.max(agg._sum.amount || 0, fresh.depositPaid + amount), 0);
      const newBalance = safeMoney(Math.max(0, fresh.totalAmount - newPaid), 0);
      const newStatus = newBalance === 0 ? 'SETTLED' : fresh.status === 'RESERVED' ? 'LOCKED' : fresh.status;

      return tx.order.update({
        where: { id: fresh.id },
        data: { depositPaid: newPaid, balanceDue: newBalance, status: newStatus },
        include: {
          extraItems: true,
          payments: { orderBy: { paidAt: 'desc' } },
        },
      });
    });

    if (!updated) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    res.json({ order: formatOrder(updated) });
  } catch (err) {
    console.error('Add payment error:', err);
    res.status(500).json({ error: '登记收款失败' });
  }
});

export default router;
