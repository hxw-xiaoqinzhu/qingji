import { Router, Response } from 'express';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, generateStrongToken, requireAuth } from '../lib/auth';
import { autoSettleExpiredOrders, invalidateAutoSettleCache } from '../lib/autoSettleOrders';
import { cleanupOrphanUploadedFiles } from '../lib/uploadCleanup';
import {
  ALLOWED_ORDER_STATUSES,
  ALLOWED_PAYMENT_CHANNELS,
  ALLOWED_PAYMENT_TYPES,
  isValidTimeHm,
  nowChina,
  safeMoney,
  safeShortStr,
  sanitizeChecklist,
  sanitizeExtraItems,
  sanitizeReferenceImages,
  validateOrderDates,
} from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatOrder(o: any) {
  return {
    ...o,
    clientSource: o.client?.source || '',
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
    const oEndRaw = timeToMinutes(order.endTime);
    const oEnd = oEndRaw > oStart ? oEndRaw : oStart + 60;
    const effNewEnd = newEnd > newStart ? newEnd : newStart + 60;

    const overlaps = newStart < oEnd && effNewEnd > oStart;
    const gapBefore = newStart >= oEnd ? newStart - oEnd : Infinity;
    const gapAfter = oStart >= effNewEnd ? oStart - effNewEnd : Infinity;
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
    await autoSettleExpiredOrders(req.user!.userId);
    const { status, search, deleted, date, page: pageRaw, limit: limitRaw } = req.query as Record<string, string>;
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

    const pendingBalanceWhere = {
      userId: req.user!.userId,
      deletedAt: null,
      status: { not: 'CANCELLED' as const },
      balanceDue: { gt: 0 },
    };

    const includeSpec = {
      extraItems: true,
      payments: { orderBy: { paidAt: 'desc' as const } },
    };

    const parsedLimit = limitRaw !== undefined ? Number(limitRaw) : NaN;
    const isPaginated = Number.isFinite(parsedLimit) && parsedLimit > 0;

    if (isPaginated) {
      const limit = Math.min(50, Math.max(1, Math.floor(parsedLimit)));
      const page = Math.max(1, Math.floor(Number(pageRaw) || 1));
      const skip = (page - 1) * limit;
      const today = nowChina().format('YYYY-MM-DD');

      const upcomingWhere = {
        AND: [where, { serviceDate: { gte: today } }],
      };
      const pastWhere = {
        AND: [where, { serviceDate: { lt: today } }],
      };

      const [upcomingCount, pastCount, pendingBalanceCount] = await Promise.all([
        prisma.order.count({ where: upcomingWhere }),
        prisma.order.count({ where: pastWhere }),
        prisma.order.count({ where: pendingBalanceWhere }),
      ]);

      const total = upcomingCount + pastCount;
      let pageOrders: any[] = [];

      if (skip < upcomingCount) {
        const upcomingTake = Math.min(limit, upcomingCount - skip);
        const pastTake = limit - upcomingTake;
        const [upcomingRows, pastRows] = await Promise.all([
          prisma.order.findMany({
            where: upcomingWhere,
            include: includeSpec,
            orderBy: [{ serviceDate: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
            skip,
            take: upcomingTake,
          }),
          pastTake > 0
            ? prisma.order.findMany({
                where: pastWhere,
                include: includeSpec,
                orderBy: [{ serviceDate: 'desc' }, { startTime: 'desc' }, { id: 'desc' }],
                skip: 0,
                take: pastTake,
              })
            : Promise.resolve([]),
        ]);
        pageOrders = [...upcomingRows, ...pastRows];
      } else if (skip < total) {
        pageOrders = await prisma.order.findMany({
          where: pastWhere,
          include: includeSpec,
          orderBy: [{ serviceDate: 'desc' }, { startTime: 'desc' }, { id: 'desc' }],
          skip: skip - upcomingCount,
          take: limit,
        });
      }

      const hasMore = skip + pageOrders.length < total;
      res.json({
        orders: pageOrders.map(formatOrder),
        total,
        page,
        limit,
        hasMore,
        pendingBalanceCount,
      });
      return;
    }

    const [orders, pendingBalanceCount] = await Promise.all([
      prisma.order.findMany({
        where,
        include: includeSpec,
        orderBy: [{ serviceDate: 'asc' }, { startTime: 'asc' }],
      }),
      prisma.order.count({ where: pendingBalanceWhere }),
    ]);

    res.json({
      orders: orders.map(formatOrder),
      total: orders.length,
      hasMore: false,
      pendingBalanceCount,
    });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: '获取订单列表失败' });
  }
});

// Pre-flight live schedule conflict & rest-day check for OrderFormView
router.get('/conflicts', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const dateCheck = validateOrderDates(req.query.serviceDate, req.query.endDate);
    if (!dateCheck.ok) {
      res.status(400).json({ error: dateCheck.error });
      return;
    }
    const startTime = isValidTimeHm(req.query.startTime) ? String(req.query.startTime).trim() : '05:30';
    const endTime = isValidTimeHm(req.query.endTime) ? String(req.query.endTime).trim() : '13:30';
    const excludeOrderId = req.query.excludeOrderId ? String(req.query.excludeOrderId) : undefined;
    const effectiveEnd = dateCheck.endDate || dateCheck.serviceDate;

    const [conflicts, blockedDates] = await Promise.all([
      checkScheduleConflict(userId, dateCheck.serviceDate, startTime, endTime, excludeOrderId, dateCheck.endDate),
      prisma.blockedDate.findMany({
        where: {
          userId,
          date: { gte: dateCheck.serviceDate, lte: effectiveEnd },
        },
        select: { date: true, reason: true },
        orderBy: { date: 'asc' },
      }),
    ]);

    res.json({ conflicts, blockedDates });
  } catch (err) {
    console.error('Check conflicts error:', err);
    res.status(500).json({ error: '检测档期冲突失败' });
  }
});

// Smart alerts: tomorrow's bookings (including multi-day spans) + overdue unpaid balances
router.get('/smart-alerts', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    await autoSettleExpiredOrders(userId);
    const today = nowChina().format('YYYY-MM-DD');
    const tomorrow = nowChina().add(1, 'day').format('YYYY-MM-DD');

    const [tomorrowOrders, overdueBalanceOrders] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          OR: [
            { serviceDate: tomorrow },
            { serviceDate: { lte: tomorrow }, endDate: { gte: tomorrow } },
          ],
        },
        orderBy: { startTime: 'asc' },
        select: {
          id: true,
          clientName: true,
          clientPhone: true,
          title: true,
          serviceType: true,
          serviceDate: true,
          endDate: true,
          startTime: true,
          endTime: true,
          location: true,
          totalAmount: true,
          depositPaid: true,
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
          serviceType: true,
          serviceDate: true,
          endDate: true,
          startTime: true,
          endTime: true,
          location: true,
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
    await autoSettleExpiredOrders(req.user!.userId);
    let order = await prisma.order.findFirst({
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

    // Lazily mint a unique bridal live portal token for legacy orders on first open
    if (!order.portalToken && !order.deletedAt) {
      const token = generateStrongToken(12);
      try {
        order = await prisma.order.update({
          where: { id: order.id },
          data: { portalToken: token },
          include: {
            client: true,
            extraItems: true,
            payments: { orderBy: { paidAt: 'desc' } },
            expenses: { orderBy: { incurredAt: 'desc' } },
          },
        });
      } catch {
        // non-fatal race
      }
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

    const cleanClientName = safeShortStr(clientName, 60);
    const cleanClientPhone = safeShortStr(clientPhone, 30) || null;
    const cleanClientWechat = safeShortStr(clientWechat, 60) || null;
    const cleanClientSource = safeShortStr(clientSource, 60) || null;
    const cleanTitle = safeShortStr(title, 120);
    const cleanServiceType = safeShortStr(serviceType, 60) || '新娘全天跟妆';
    const cleanLocation = safeShortStr(location, 200);
    const cleanAssistantName = safeShortStr(assistantName, 60) || null;
    const cleanNotes = safeShortStr(notes, 2000);
    const cleanSkinType = safeShortStr(skinType, 120) || null;
    const cleanAllergyNote = safeShortStr(allergyNote, 300) || null;
    const safePayChannel = ALLOWED_PAYMENT_CHANNELS.has(String(paymentChannel)) ? String(paymentChannel) : 'WECHAT';

    if (!cleanClientName || !serviceDate) {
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

    // Safe client lookup: match exact phone first so two same-name customers never overwrite each other
    let client = cleanClientPhone
      ? await prisma.client.findFirst({ where: { userId: req.user!.userId, phone: cleanClientPhone } })
      : null;
    if (!client) {
      client = await prisma.client.findFirst({
        where: {
          userId: req.user!.userId,
          name: cleanClientName,
          ...(cleanClientPhone ? { phone: null } : {}),
        },
      });
    }

    if (!client) {
      client = await prisma.client.create({
        data: {
          userId: req.user!.userId,
          name: cleanClientName,
          phone: cleanClientPhone,
          wechat: cleanClientWechat,
          source: cleanClientSource,
          skinType: cleanSkinType,
          allergyNote: cleanAllergyNote,
        },
      });
    } else if (
      cleanSkinType ||
      cleanAllergyNote ||
      cleanClientSource ||
      (cleanClientPhone && !client.phone) ||
      (cleanClientWechat && !client.wechat)
    ) {
      client = await prisma.client.update({
        where: { id: client.id },
        data: {
          phone: client.phone || cleanClientPhone,
          wechat: client.wechat || cleanClientWechat,
          source: cleanClientSource || client.source,
          skinType: cleanSkinType || client.skinType,
          allergyNote: cleanAllergyNote || client.allergyNote,
        },
      });
    }

    const parsedExtras = sanitizeExtraItems(extraItems);

    const extraTotal = safeMoney(parsedExtras.reduce((sum, i) => sum + i.subtotal, 0), 0);
    const safeBasePrice = safeMoney(basePrice, 0);
    const safeDiscount = safeMoney(discount, 0);
    const totalAmount = safeMoney(Math.max(0, safeBasePrice + extraTotal - safeDiscount), 0);
    const depositNum = safeMoney(depositPaid, 0);
    const balanceDue = safeMoney(Math.max(0, totalAmount - depositNum), 0);
    const safeCommute = Number.isFinite(Number(commuteMinutes)) && Number(commuteMinutes) >= 0 ? Math.min(600, Math.trunc(Number(commuteMinutes))) : 45;
    const safeRefImages = sanitizeReferenceImages(referenceImages);

    let status = typeof body.status === 'string' && ALLOWED_ORDER_STATUSES.has(body.status) ? body.status : '';
    if (!status) {
      if (totalAmount > 0 && balanceDue === 0) status = 'SETTLED';
      else if (depositNum > 0) status = 'LOCKED';
      else status = 'RESERVED';
    }

    // Default checklist from user template (strictly bounded)
    let finalChecklist = Array.isArray(checklist) ? sanitizeChecklist(checklist) : null;
    if (!finalChecklist) {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { checklistTemplate: true },
      });
      let labels: string[] = [];
      try {
        labels = JSON.parse(user?.checklistTemplate || '[]');
      } catch {
        labels = [];
      }
      finalChecklist = sanitizeChecklist(
        labels.map((label, idx) => ({
          id: `chk-${idx + 1}`,
          label: String(label),
          checked: false,
        }))
      );
    }

    const order = await prisma.order.create({
      data: {
        userId: req.user!.userId,
        clientId: client.id,
        clientName: cleanClientName,
        clientPhone: cleanClientPhone,
        title: cleanTitle || `${cleanClientName} · ${cleanServiceType}`,
        serviceType: cleanServiceType,
        serviceDate: safeServiceDate,
        endDate: safeEndDate,
        startTime: safeStartTime,
        endTime: safeEndTime,
        commuteMinutes: safeCommute,
        location: cleanLocation,
        status,
        basePrice: safeBasePrice,
        extraTotal,
        discount: safeDiscount,
        totalAmount,
        depositPaid: depositNum,
        balanceDue,
        assistantName: cleanAssistantName,
        assistantFee: safeMoney(assistantFee, 0),
        assistantPaid: Boolean(assistantPaid),
        channelCommission: safeMoney(channelCommission, 0),
        notes: cleanNotes,
        skinType: cleanSkinType,
        allergyNote: cleanAllergyNote,
        referenceImages: JSON.stringify(safeRefImages),
        checklistJson: JSON.stringify(finalChecklist),
        portalToken: generateStrongToken(12),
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
                  channel: safePayChannel,
                  note: balanceDue === 0 ? '全款收讫' : '锁档定金',
                },
              },
            }
          : {}),
      },
      include: {
        client: true,
        extraItems: true,
        payments: true,
      },
    });

    invalidateAutoSettleCache(req.user!.userId);
    res.status(201).json({ order: formatOrder(order) });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: '创建订单失败' });
  }
});

// Lightweight atomic checklist toggle (avoids full PUT /orders/:id overhead & race conditions)
router.patch('/:id/checklist', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const orderId = String(req.params.id);
    if (!Array.isArray(req.body?.checklist)) {
      res.status(400).json({ error: '备品清单格式无效' });
      return;
    }
    const cleanChecklist = sanitizeChecklist(req.body.checklist);
    const updated = await prisma.order.updateMany({
      where: { id: orderId, userId, deletedAt: null },
      data: { checklistJson: JSON.stringify(cleanChecklist) },
    });
    if (updated.count === 0) {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }
    res.json({ success: true, checklist: cleanChecklist });
  } catch (err) {
    console.error('Patch checklist error:', err);
    res.status(500).json({ error: '保存备品清单失败' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const orderId = String(req.params.id);
    const existing = await prisma.order.findFirst({
      where: { id: orderId, userId, deletedAt: null },
      include: { extraItems: true },
    });
    if (!existing) {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }

    const body = req.body || {};
    const rawServiceDate = body.serviceDate ?? existing.serviceDate;
    const rawEndDate = body.endDate !== undefined ? body.endDate : existing.endDate;
    let safeServiceDate = existing.serviceDate;
    let safeEndDate = existing.endDate;
    if (body.serviceDate !== undefined || body.endDate !== undefined) {
      const dateCheck = validateOrderDates(rawServiceDate, rawEndDate);
      if (!dateCheck.ok) {
        res.status(400).json({ error: dateCheck.error });
        return;
      }
      safeServiceDate = dateCheck.serviceDate;
      safeEndDate = dateCheck.endDate;
    }
    const startTime = body.startTime !== undefined && isValidTimeHm(body.startTime) ? body.startTime.trim() : existing.startTime;
    const endTime = body.endTime !== undefined && isValidTimeHm(body.endTime) ? body.endTime.trim() : existing.endTime;

    const requestedStatus =
      typeof body.status === 'string' && ALLOWED_ORDER_STATUSES.has(body.status) ? body.status : undefined;
    const targetEffectiveStatus = requestedStatus ?? existing.status;
    const isUncancelling = existing.status === 'CANCELLED' && targetEffectiveStatus !== 'CANCELLED';
    const hasTimeChange =
      body.serviceDate !== undefined || body.endDate !== undefined || body.startTime !== undefined || body.endTime !== undefined;

    if (!body.force && targetEffectiveStatus !== 'CANCELLED' && (hasTimeChange || isUncancelling)) {
      const conflicts = await checkScheduleConflict(
        userId,
        safeServiceDate,
        startTime,
        endTime,
        existing.id,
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

    const updateData: any = {};
    if (body.clientName !== undefined) {
      const n = safeShortStr(body.clientName, 60);
      if (!n) {
        res.status(400).json({ error: '客户姓名不能为空' });
        return;
      }
      updateData.clientName = n;
    }
    if (body.clientPhone !== undefined) updateData.clientPhone = safeShortStr(body.clientPhone, 30) || null;
    if (body.title !== undefined) updateData.title = safeShortStr(body.title, 120) || existing.title;
    if (body.serviceType !== undefined) updateData.serviceType = safeShortStr(body.serviceType, 60) || existing.serviceType;
    if (body.serviceDate !== undefined) updateData.serviceDate = safeServiceDate;
    if (body.endDate !== undefined) updateData.endDate = safeEndDate;
    if (body.startTime !== undefined) updateData.startTime = startTime;
    if (body.endTime !== undefined) updateData.endTime = endTime;
    if (body.location !== undefined) updateData.location = safeShortStr(body.location, 200);
    if (requestedStatus !== undefined) {
      updateData.status = requestedStatus;
      if (requestedStatus !== existing.status) {
        updateData.statusManuallySet = true;
      }
    } else if (hasTimeChange) {
      const now = nowChina();
      const todayStr = now.format('YYYY-MM-DD');
      const nowHm = now.format('HH:mm');
      const effEndDate = safeEndDate && safeEndDate >= safeServiceDate ? safeEndDate : safeServiceDate;
      if (effEndDate > todayStr || (effEndDate === todayStr && endTime > nowHm)) {
        updateData.statusManuallySet = false;
      }
    }
    if (body.assistantName !== undefined) updateData.assistantName = safeShortStr(body.assistantName, 60) || null;
    if (body.assistantPaid !== undefined) updateData.assistantPaid = Boolean(body.assistantPaid);
    if (body.notes !== undefined) updateData.notes = safeShortStr(body.notes, 2000);
    if (body.skinType !== undefined) updateData.skinType = safeShortStr(body.skinType, 120) || null;
    if (body.allergyNote !== undefined) updateData.allergyNote = safeShortStr(body.allergyNote, 300) || null;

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
      updateData.checklistJson = JSON.stringify(sanitizeChecklist(body.checklist));
    }

    const hasPricingChange =
      body.basePrice !== undefined ||
      body.discount !== undefined ||
      body.depositPaid !== undefined ||
      Array.isArray(body.extraItems);

    const safePayChannel = ALLOWED_PAYMENT_CHANNELS.has(String(body.paymentChannel))
      ? String(body.paymentChannel)
      : 'WECHAT';

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
      const fresh = await tx.order.findFirst({
        where: { id: orderId, userId, deletedAt: null },
      });
      if (!fresh) return null;

      if (hasPricingChange) {
        let extraTotal = fresh.extraTotal;
        if (Array.isArray(body.extraItems)) {
          await tx.orderExtraItem.deleteMany({ where: { orderId: fresh.id } });
          const parsedExtras = sanitizeExtraItems(body.extraItems);
          if (parsedExtras.length > 0) {
            await tx.orderExtraItem.createMany({
              data: parsedExtras.map((i) => ({ orderId: fresh.id, ...i })),
            });
          }
          extraTotal = safeMoney(parsedExtras.reduce((sum, i) => sum + i.subtotal, 0), 0);
        }

        const basePrice = body.basePrice !== undefined ? safeMoney(body.basePrice, 0) : fresh.basePrice;
        const discount = body.discount !== undefined ? safeMoney(body.discount, 0) : fresh.discount;
        const depositPaid = body.depositPaid !== undefined ? safeMoney(body.depositPaid, 0) : fresh.depositPaid;
        const totalAmount = safeMoney(Math.max(0, basePrice + extraTotal - discount), 0);
        const balanceDue = safeMoney(Math.max(0, totalAmount - depositPaid), 0);

        updateData.basePrice = basePrice;
        updateData.extraTotal = extraTotal;
        updateData.discount = discount;
        updateData.totalAmount = totalAmount;
        updateData.depositPaid = depositPaid;
        updateData.balanceDue = balanceDue;

        if (!requestedStatus && fresh.status !== 'CANCELLED') {
          if (totalAmount > 0 && balanceDue === 0) {
            updateData.status = 'SETTLED';
          } else if (fresh.status === 'SETTLED' && balanceDue > 0) {
            updateData.status = depositPaid > 0 ? 'LOCKED' : 'RESERVED';
          } else if (depositPaid > 0 && fresh.status === 'RESERVED') {
            updateData.status = 'LOCKED';
          } else if (depositPaid <= 0 && fresh.status === 'LOCKED') {
            updateData.status = 'RESERVED';
          }
        }

        if (body.depositPaid !== undefined) {
          const existingPayments = await tx.paymentRecord.findMany({
            where: { orderId: fresh.id },
            orderBy: { paidAt: 'asc' },
          });
          const currentPaidSum = existingPayments.reduce((s, p) => s + p.amount, 0);
          const diff = depositPaid - currentPaidSum;

          if (depositPaid <= 0 && existingPayments.length > 0) {
            await tx.paymentRecord.deleteMany({ where: { orderId: fresh.id } });
          } else if (diff > 0.009) {
            await tx.paymentRecord.create({
              data: {
                userId,
                orderId: fresh.id,
                type: balanceDue === 0 ? 'BALANCE' : 'DEPOSIT',
                amount: Number(diff.toFixed(2)),
                channel: safePayChannel,
                note: currentPaidSum === 0 ? '锁档定金' : '编辑补充收款',
              },
            });
          } else if (diff < -0.009) {
            await tx.paymentRecord.deleteMany({ where: { orderId: fresh.id } });
            if (depositPaid > 0) {
              await tx.paymentRecord.create({
                data: {
                  userId,
                  orderId: fresh.id,
                  type: balanceDue === 0 ? 'BALANCE' : 'DEPOSIT',
                  amount: Number(depositPaid.toFixed(2)),
                  channel: safePayChannel,
                  note: '编辑调整已收款',
                },
              });
            }
          }
        }
      }

      // Gently sync skinType / allergyNote / source back to linked Client profile when edited
      const cleanClientSource =
        body.clientSource !== undefined ? safeShortStr(body.clientSource, 60) || null : undefined;
      if (
        fresh.clientId &&
        (updateData.skinType !== undefined ||
          updateData.allergyNote !== undefined ||
          cleanClientSource !== undefined)
      ) {
        await tx.client.updateMany({
          where: { id: fresh.clientId, userId },
          data: {
            ...(updateData.skinType ? { skinType: updateData.skinType } : {}),
            ...(updateData.allergyNote ? { allergyNote: updateData.allergyNote } : {}),
            ...(cleanClientSource !== undefined ? { source: cleanClientSource } : {}),
          },
        });
      }

      return tx.order.update({
        where: { id: fresh.id },
        data: updateData,
        include: {
          client: true,
          extraItems: true,
          payments: { orderBy: { paidAt: 'desc' } },
        },
      });
    });

    invalidateAutoSettleCache(userId);

    if (!updated) {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }

    if (removedRefImages.length > 0) {
      void cleanupOrphanUploadedFiles(removedRefImages, userId);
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
    const orderIds = trashed.map((o) => o.id);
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

    await prisma.$transaction(async (tx) => {
      if (orderIds.length > 0) {
        // Delete order-linked expenses BEFORE hard-deleting orders so SetNull never resurrects zombie expenses
        await tx.expense.deleteMany({ where: { userId, orderId: { in: orderIds } } });
        await tx.bookingInquiry.updateMany({
          where: { userId, convertedOrderId: { in: orderIds } },
          data: { convertedOrderId: null },
        });
      }
      await tx.order.deleteMany({
        where: { userId, deletedAt: { not: null } },
      });
      if (clientIds.length > 0) {
        await tx.client.deleteMany({
          where: {
            userId,
            id: { in: clientIds },
            orders: { none: {} },
          },
        });
      }
    });

    if (candidateImgs.length > 0) {
      await cleanupOrphanUploadedFiles(candidateImgs, userId);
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
    const userId = req.user!.userId;
    const existing = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId },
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

      await prisma.$transaction(async (tx) => {
        // Delete order-linked expenses first so onDelete: SetNull does not resurrect hidden expenses
        await tx.expense.deleteMany({ where: { userId, orderId: existing.id } });
        await tx.bookingInquiry.updateMany({
          where: { userId, convertedOrderId: existing.id },
          data: { convertedOrderId: null },
        });
        await tx.order.delete({ where: { id: existing.id } });
        if (existing.clientId) {
          const remaining = await tx.order.count({ where: { clientId: existing.clientId } });
          if (remaining === 0) {
            await tx.client.deleteMany({ where: { id: existing.clientId, userId } });
          }
        }
      });

      if (candidateImgs.length > 0) {
        await cleanupOrphanUploadedFiles(candidateImgs, userId);
      }
    } else {
      await prisma.order.update({
        where: { id: existing.id },
        data: { deletedAt: new Date() },
      });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Delete order error:', err);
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
    const channel = ALLOWED_PAYMENT_CHANNELS.has(String(req.body?.channel))
      ? String(req.body.channel)
      : 'WECHAT';
    const rawType = typeof req.body?.type === 'string' && ALLOWED_PAYMENT_TYPES.has(req.body.type) ? req.body.type : '';
    const parsedPaidAt = req.body?.paidAt ? dayjs(req.body.paidAt) : dayjs();
    const paidAt = parsedPaidAt.isValid() ? parsedPaidAt.toDate() : new Date();
    const allowOverpay = req.body?.allowOverpay === true;

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
      const fresh = await tx.order.findFirst({ where: { id: orderId, userId, deletedAt: null } });
      if (!fresh) return { kind: 'not_found' as const };
      if (fresh.status === 'CANCELLED') return { kind: 'cancelled' as const };

      const rawAmount = req.body?.amount ?? fresh.balanceDue;
      const amount = safeMoney(rawAmount, 0);
      if (!Number.isFinite(Number(rawAmount)) || amount <= 0) {
        return { kind: 'invalid_amount' as const, error: '收款金额必须大于 0' };
      }
      if (!allowOverpay && fresh.totalAmount > 0 && amount > fresh.balanceDue + 0.01) {
        return {
          kind: 'invalid_amount' as const,
          error: `收款金额 ¥${amount} 超出当前待收尾款 ¥${fresh.balanceDue}`,
        };
      }

      // Self-heal any legacy unrecorded depositPaid delta once so PaymentRecord sum stays authoritative
      const preAgg = await tx.paymentRecord.aggregate({
        where: { orderId: fresh.id },
        _sum: { amount: true },
      });
      const legacyDelta = Number(((fresh.depositPaid || 0) - (preAgg._sum.amount || 0)).toFixed(2));
      if (legacyDelta > 0.01) {
        await tx.paymentRecord.create({
          data: {
            userId,
            orderId: fresh.id,
            type: 'DEPOSIT',
            amount: legacyDelta,
            channel: 'WECHAT',
            paidAt: fresh.createdAt,
            note: '历史已收款自动补齐',
          },
        });
      }

      const type = rawType || (amount >= fresh.balanceDue ? 'BALANCE' : 'DEPOSIT');
      const note = safeShortStr(req.body?.note, 200) || (type === 'BALANCE' ? '结清尾款' : '收款入账');

      await tx.paymentRecord.create({
        data: { userId, orderId: fresh.id, type, amount, channel, paidAt, note },
      });

      const agg = await tx.paymentRecord.aggregate({
        where: { orderId: fresh.id },
        _sum: { amount: true },
      });
      const newPaid = safeMoney(agg._sum.amount || 0, 0);
      const newBalance = safeMoney(Math.max(0, fresh.totalAmount - newPaid), 0);
      const newStatus = newBalance === 0 && fresh.totalAmount > 0 ? 'SETTLED' : fresh.status === 'RESERVED' ? 'LOCKED' : fresh.status;

      const order = await tx.order.update({
        where: { id: fresh.id },
        data: { depositPaid: newPaid, balanceDue: newBalance, status: newStatus },
        include: {
          extraItems: true,
          payments: { orderBy: { paidAt: 'desc' } },
        },
      });
      return { kind: 'ok' as const, order };
    });

    if (result.kind === 'not_found') {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }
    if (result.kind === 'cancelled') {
      res.status(400).json({ error: '已取消的订单不能登记收款' });
      return;
    }
    if (result.kind === 'invalid_amount') {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json({ order: formatOrder(result.order) });
  } catch (err) {
    console.error('Add payment error:', err);
    res.status(500).json({ error: '登记收款失败' });
  }
});

// Transactional single-payment deletion (preserves remaining payment timestamps & channels)
router.delete('/:id/payments/:paymentId', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const orderId = String(req.params.id);
    const paymentId = String(req.params.paymentId);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
      const fresh = await tx.order.findFirst({ where: { id: orderId, userId, deletedAt: null } });
      if (!fresh) return null;

      const deleted = await tx.paymentRecord.deleteMany({
        where: { id: paymentId, orderId: fresh.id, userId },
      });
      if (deleted.count === 0) return 'NOT_FOUND_PAYMENT' as const;

      const agg = await tx.paymentRecord.aggregate({
        where: { orderId: fresh.id },
        _sum: { amount: true },
      });
      const newPaid = safeMoney(agg._sum.amount || 0, 0);
      const newBalance = safeMoney(Math.max(0, fresh.totalAmount - newPaid), 0);
      let newStatus = fresh.status;
      if (fresh.status !== 'CANCELLED') {
        if (fresh.totalAmount > 0 && newBalance === 0) newStatus = 'SETTLED';
        else if (newPaid > 0 && (fresh.status === 'SETTLED' || fresh.status === 'RESERVED')) newStatus = 'LOCKED';
        else if (newPaid <= 0 && (fresh.status === 'SETTLED' || fresh.status === 'LOCKED')) newStatus = 'RESERVED';
      }

      return tx.order.update({
        where: { id: fresh.id },
        data: {
          depositPaid: newPaid,
          balanceDue: newBalance,
          status: newStatus,
          statusManuallySet: true,
        },
        include: {
          client: true,
          extraItems: true,
          payments: { orderBy: { paidAt: 'desc' } },
        },
      });
    });

    if (!updated) {
      res.status(404).json({ error: '订单不存在或已在回收站' });
      return;
    }
    if (updated === 'NOT_FOUND_PAYMENT') {
      res.status(404).json({ error: '收款记录不存在' });
      return;
    }

    res.json({ order: formatOrder(updated) });
  } catch (err) {
    console.error('Delete payment error:', err);
    res.status(500).json({ error: '删除收款记录失败' });
  }
});

export default router;
