import { Router, Response } from 'express';
import dayjs from 'dayjs';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../lib/auth';
import { autoSettleExpiredOrders } from '../lib/autoSettleOrders';
import { nowChina, sanitizeCsvCell } from '../lib/securityUtils';

const router = Router();
router.use(requireAuth);

router.get('/overview', async (req: AuthRequest, res: Response) => {
  try {
    await autoSettleExpiredOrders(req.user!.userId);
    const now = nowChina();
    const year = Math.min(2100, Math.max(2000, Math.trunc(Number(req.query.year) || now.year())));
    const month = Math.min(12, Math.max(1, Math.trunc(Number(req.query.month) || now.month() + 1)));
    const rawMode = String(req.query.mode || 'service_date');
    const mode = rawMode === 'all' ? 'all' : rawMode === 'cash_date' ? 'cash_date' : 'service_date';

    const targetMonth = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
    const targetYearStart = dayjs(`${year}-01-01`);

    const rangeStartStr = mode === 'all' ? `${year}-01-01` : targetMonth.format('YYYY-MM-DD');
    const rangeEndStr = mode === 'all' ? `${year}-12-31` : targetMonth.endOf('month').format('YYYY-MM-DD');
    const rangeStartDate = mode === 'all' ? targetYearStart.startOf('year').toDate() : targetMonth.startOf('month').toDate();
    const rangeEndDate = mode === 'all' ? targetYearStart.endOf('year').toDate() : targetMonth.endOf('month').toDate();
    const sixStartStr = targetMonth.subtract(5, 'month').startOf('month').format('YYYY-MM-DD');
    const sixEndStr = targetMonth.endOf('month').format('YYYY-MM-DD');

    // All 3 tabs align strictly to the selected month/year's scheduled orders (serviceDate) + expenses
    const [user, periodOrders, periodPayments, periodExpenses, sixOrders] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user!.userId }, select: { monthlyTarget: true } }),
      prisma.order.findMany({
        where: {
          userId: req.user!.userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: { gte: rangeStartStr, lte: rangeEndStr },
        },
        select: {
          id: true,
          clientId: true,
          clientName: true,
          serviceType: true,
          serviceDate: true,
          totalAmount: true,
          depositPaid: true,
          balanceDue: true,
          assistantFee: true,
          assistantPaid: true,
          channelCommission: true,
          client: { select: { id: true, source: true } },
        },
        orderBy: { serviceDate: 'desc' },
      }),
      prisma.paymentRecord.findMany({
        where: {
          userId: req.user!.userId,
          order: {
            deletedAt: null,
            status: { not: 'CANCELLED' },
            serviceDate: { gte: rangeStartStr, lte: rangeEndStr },
          },
        },
        include: {
          order: { select: { id: true, clientName: true, serviceType: true, serviceDate: true } },
        },
        orderBy: { paidAt: 'desc' },
      }),
      prisma.expense.findMany({
        where: {
          userId: req.user!.userId,
          incurredAt: { gte: rangeStartDate, lte: rangeEndDate },
          OR: [{ orderId: null }, { order: { deletedAt: null } }],
        },
        orderBy: { incurredAt: 'desc' },
      }),
      mode === 'all'
        ? Promise.resolve([])
        : prisma.order.findMany({
            where: {
              userId: req.user!.userId,
              deletedAt: null,
              status: { not: 'CANCELLED' },
              serviceDate: { gte: sixStartStr, lte: sixEndStr },
            },
            select: { serviceDate: true, totalAmount: true, depositPaid: true },
          }),
    ]);

    const expenseTotal = Number(periodExpenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    // Only exclude o.assistantFee if an actual '助理费用' expense row exists for that order (never let settled fees vanish)
    const ordersWithAssistantExpense = new Set(
      periodExpenses.filter((e) => e.orderId && e.category === '助理费用').map((e) => e.orderId as string)
    );
    const assistantAndCommission = Number(
      periodOrders
        .reduce(
          (s, o) =>
            s +
            (o.assistantPaid && ordersWithAssistantExpense.has(o.id) ? 0 : o.assistantFee || 0) +
            (o.channelCommission || 0),
          0
        )
        .toFixed(2)
    );

    // Objective order totals for the selected month or year
    const grossOrderRevenue = Number(periodOrders.reduce((s, o) => s + (o.totalAmount || 0), 0).toFixed(2));
    const receivedAmount = Number(periodOrders.reduce((s, o) => s + (o.depositPaid || 0), 0).toFixed(2));
    const pendingBalance = Number(periodOrders.reduce((s, o) => s + (o.balanceDue || 0), 0).toFixed(2));

    // Primary headline metric:
    // - 'all' (全年全部) & 'service_date' (月总营收): Gross contract revenue (sum of totalAmount)
    // - 'cash_date' (月实际收款): Actual received amount (sum of depositPaid)
    const totalRevenue = mode === 'cash_date' ? receivedAmount : grossOrderRevenue;

    const netProfit = Number((receivedAmount - expenseTotal - assistantAndCommission).toFixed(2));
    const monthlyTarget = user?.monthlyTarget || 20000;

    // Trend:
    // - 'all': 12 months of selected year (gross revenue & received)
    // - 'service_date': 6-month rolling gross revenue
    // - 'cash_date': 6-month rolling actual received amount
    const trend: Array<{ month: string; label: string; revenue: number; received: number; count: number }> = [];
    if (mode === 'all') {
      const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({
        month: `${year}-${String(idx + 1).padStart(2, '0')}`,
        label: `${idx + 1}月`,
        revenue: 0,
        received: 0,
        count: 0,
      }));
      for (const o of periodOrders) {
        const mIdx = Number(o.serviceDate.slice(5, 7)) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          monthBuckets[mIdx].revenue += o.totalAmount || 0;
          monthBuckets[mIdx].received += o.depositPaid || 0;
          monthBuckets[mIdx].count += 1;
        }
      }
      trend.push(...monthBuckets);
    } else {
      for (let i = 5; i >= 0; i--) {
        const m = targetMonth.subtract(i, 'month');
        const ym = m.format('YYYY-MM');
        const mOrders = sixOrders.filter((o) => o.serviceDate.startsWith(ym));
        const mGross = mOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
        const mReceived = mOrders.reduce((s, o) => s + (o.depositPaid || 0), 0);
        trend.push({
          month: ym,
          label: `${m.month() + 1}月`,
          revenue: mode === 'cash_date' ? mReceived : mGross,
          received: mReceived,
          count: mOrders.length,
        });
      }
    }

    // Service type breakdown (uses depositPaid in 'cash_date' mode, totalAmount otherwise)
    const typeMap = new Map<string, number>();
    for (const o of periodOrders) {
      const val = mode === 'cash_date' ? o.depositPaid || 0 : o.totalAmount || 0;
      if (val > 0) {
        typeMap.set(o.serviceType, (typeMap.get(o.serviceType) || 0) + val);
      }
    }
    const breakdown = Array.from(typeMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // Client Acquisition Channel ROI Leaderboard (Revenue, Commission, Net Revenue, Avg Order Value, Share)
    const channelMap = new Map<
      string,
      {
        source: string;
        orderCount: number;
        clientIds: Set<string>;
        revenue: number;
        received: number;
        commission: number;
      }
    >();
    for (const o of periodOrders) {
      const src = (o.client?.source || '').trim() || '自然/未填';
      const bucket = channelMap.get(src) || {
        source: src,
        orderCount: 0,
        clientIds: new Set<string>(),
        revenue: 0,
        received: 0,
        commission: 0,
      };
      bucket.orderCount += 1;
      bucket.clientIds.add(o.clientId || o.clientName);
      bucket.revenue += mode === 'cash_date' ? o.depositPaid || 0 : o.totalAmount || 0;
      bucket.received += o.depositPaid || 0;
      bucket.commission += o.channelCommission || 0;
      channelMap.set(src, bucket);
    }
    const totalChannelRev = Array.from(channelMap.values()).reduce((s, b) => s + b.revenue, 0);
    const channelRoi = Array.from(channelMap.values())
      .map((b) => {
        const revenue = Number(b.revenue.toFixed(2));
        const received = Number(b.received.toFixed(2));
        const commission = Number(b.commission.toFixed(2));
        const netRevenue = Number(Math.max(0, revenue - commission).toFixed(2));
        return {
          source: b.source,
          orderCount: b.orderCount,
          clientCount: b.clientIds.size,
          revenue,
          received,
          commission,
          netRevenue,
          avgOrderValue: b.orderCount > 0 ? Math.round(revenue / b.orderCount) : 0,
          sharePct: totalChannelRev > 0 ? Math.round((revenue / totalChannelRev) * 100) : 0,
        };
      })
      .sort((a, b) => b.netRevenue - a.netRevenue);

    // Self-healing income ledger: combine PaymentRecords + any legacy unrecorded depositPaid delta
    const paidSumByOrder = new Map<string, number>();
    for (const p of periodPayments) {
      paidSumByOrder.set(p.orderId, (paidSumByOrder.get(p.orderId) || 0) + p.amount);
    }

    const incomeLedger = periodPayments.map((p) => ({
      id: `pay-${p.id}`,
      rawId: p.id,
      kind: 'INCOME' as const,
      title: `${p.order.clientName} · ${p.type === 'DEPOSIT' ? '定金' : p.type === 'REFERRAL' ? '其他' : '尾款'}`,
      subtitle: `${p.order.serviceType} · ${p.channel}`,
      amount: p.amount,
      date: p.order.serviceDate,
      orderId: p.orderId,
    }));

    for (const o of periodOrders) {
      const recorded = paidSumByOrder.get(o.id) || 0;
      const missing = (o.depositPaid || 0) - recorded;
      if (missing > 0.009) {
        incomeLedger.push({
          id: `pay-sync-${o.id}`,
          rawId: o.id,
          kind: 'INCOME' as const,
          title: `${o.clientName} · ${o.balanceDue === 0 ? '全款/尾款' : '定金'}`,
          subtitle: `${o.serviceType} · 已入账`,
          amount: Number(missing.toFixed(2)),
          date: o.serviceDate,
          orderId: o.id,
        });
      }
    }

    const ledger = [
      ...incomeLedger,
      ...periodExpenses.map((e) => ({
        id: `exp-${e.id}`,
        rawId: e.id,
        kind: 'EXPENSE' as const,
        title: e.category,
        subtitle: e.note || '日常支出',
        amount: e.amount,
        date: dayjs(e.incurredAt).format('YYYY-MM-DD'),
        orderId: e.orderId,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));

    const effectiveTarget = mode === 'all' ? monthlyTarget * 12 : monthlyTarget;

    res.json({
      year,
      month,
      mode,
      summary: {
        totalRevenue,
        monthlyTarget: effectiveTarget,
        targetProgress: effectiveTarget > 0 ? Math.min(100, Math.round((totalRevenue / effectiveTarget) * 100)) : 0,
        receivedAmount,
        pendingBalance,
        expenseTotal,
        assistantAndCommission,
        netProfit,
        orderCount: periodOrders.length,
      },
      trend,
      breakdown,
      channelRoi,
      ledger,
    });
  } catch (err) {
    console.error('Stats overview error:', err);
    res.status(500).json({ error: '加载统计数据失败' });
  }
});

router.get('/export', async (req: AuthRequest, res: Response) => {
  try {
    const now = nowChina();
    const year = Math.min(2100, Math.max(2000, Math.trunc(Number(req.query.year) || now.year())));
    const month = Math.min(12, Math.max(1, Math.trunc(Number(req.query.month) || now.month() + 1)));
    const isYearScope = req.query.mode === 'all';
    const targetMonth = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
    const targetYear = dayjs(`${year}-01-01`);
    const startStr = isYearScope ? `${year}-01-01` : targetMonth.format('YYYY-MM-DD');
    const endStr = isYearScope ? `${year}-12-31` : targetMonth.endOf('month').format('YYYY-MM-DD');
    const startDate = isYearScope ? targetYear.startOf('year').toDate() : targetMonth.startOf('month').toDate();
    const endDate = isYearScope ? targetYear.endOf('year').toDate() : targetMonth.endOf('month').toDate();

    const [orders, expenses] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId: req.user!.userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: { gte: startStr, lte: endStr },
        },
        orderBy: { serviceDate: 'asc' },
      }),
      prisma.expense.findMany({
        where: {
          userId: req.user!.userId,
          incurredAt: { gte: startDate, lte: endDate },
          OR: [{ orderId: null }, { order: { deletedAt: null } }],
        },
        orderBy: { incurredAt: 'asc' },
      }),
    ]);

    const lines: string[] = [
      ['类型', '日期', '客户/项目', '妆型/分类', '状态', '总金额', '已收金额', '待收尾款', '备注'].map(sanitizeCsvCell).join(','),
    ];

    for (const o of orders) {
      lines.push(
        ['订单', o.serviceDate, o.clientName, o.serviceType, o.status, o.totalAmount, o.depositPaid, o.balanceDue, o.notes]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }
    for (const e of expenses) {
      lines.push(
        ['支出', dayjs(e.incurredAt).format('YYYY-MM-DD'), e.category, '支出', '-', -e.amount, -e.amount, 0, e.note]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }

    const bom = '\uFEFF';
    const suffix = isYearScope ? `${year}` : `${year}-${String(month).padStart(2, '0')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="makeup-ledger-${suffix}.csv"`);
    res.send(bom + lines.join('\n'));
  } catch {
    res.status(500).json({ error: '导出 CSV 失败' });
  }
});

// Annual Makeup Artist Recap Poster Data (Recycle-bin excluded)
router.get('/annual-recap', async (req: AuthRequest, res: Response) => {
  try {
    const year = Math.min(2100, Math.max(2000, Math.trunc(Number(req.query.year) || nowChina().year())));
    const startStr = `${year}-01-01`;
    const endStr = `${year}-12-31`;
    const startDate = dayjs(startStr).startOf('year').toDate();
    const endDate = dayjs(startStr).endOf('year').toDate();

    const [user, orders, expenses] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { studioName: true, avatarUrl: true, bio: true },
      }),
      prisma.order.findMany({
        where: {
          userId: req.user!.userId,
          deletedAt: null,
          status: { not: 'CANCELLED' },
          serviceDate: { gte: startStr, lte: endStr },
        },
        select: {
          id: true,
          clientId: true,
          clientName: true,
          serviceDate: true,
          endDate: true,
          startTime: true,
          serviceType: true,
          location: true,
          totalAmount: true,
          depositPaid: true,
          assistantFee: true,
          assistantPaid: true,
          channelCommission: true,
        },
        orderBy: { serviceDate: 'asc' },
      }),
      prisma.expense.findMany({
        where: {
          userId: req.user!.userId,
          incurredAt: { gte: startDate, lte: endDate },
          OR: [{ orderId: null }, { order: { deletedAt: null } }],
        },
        select: { amount: true, orderId: true, category: true },
      }),
    ]);

    const totalOrders = orders.length;
    const totalRevenue = Number(orders.reduce((s, o) => s + (o.totalAmount || 0), 0).toFixed(2));
    const receivedAmount = Number(orders.reduce((s, o) => s + (o.depositPaid || 0), 0).toFixed(2));
    const expenseTotal = Number(expenses.reduce((s, e) => s + (e.amount || 0), 0).toFixed(2));
    const ordersWithAssistantExpense = new Set(
      expenses.filter((e) => e.orderId && e.category === '助理费用').map((e) => e.orderId as string)
    );
    const assistantAndCommission = Number(
      orders
        .reduce(
          (s, o) =>
            s +
            (o.assistantPaid && ordersWithAssistantExpense.has(o.id) ? 0 : o.assistantFee || 0) +
            (o.channelCommission || 0),
          0
        )
        .toFixed(2)
    );
    const netProfit = Number((receivedAmount - expenseTotal - assistantAndCommission).toFixed(2));

    const clientSet = new Set<string>();
    const daySet = new Set<string>();
    const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      count: 0,
      revenue: 0,
    }));
    const typeCounts = new Map<string, number>();
    const locationCounts = new Map<string, number>();

    let earliestStartTime: string | null = null;
    let highestSingleOrder: { amount: number; serviceType: string; date: string } | null = null;

    for (const o of orders) {
      clientSet.add(o.clientId || o.clientName.trim());
      daySet.add(o.serviceDate);
      if (o.endDate && o.endDate > o.serviceDate) {
        let cur = dayjs(o.serviceDate).add(1, 'day');
        const end = dayjs(o.endDate);
        for (let g = 0; g < 90 && !cur.isAfter(end); g++) {
          if (cur.year() === year) daySet.add(cur.format('YYYY-MM-DD'));
          cur = cur.add(1, 'day');
        }
      }
      const mIdx = Number(o.serviceDate.slice(5, 7)) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        monthBuckets[mIdx].count += 1;
        monthBuckets[mIdx].revenue += o.totalAmount || 0;
      }
      if (o.serviceType) {
        typeCounts.set(o.serviceType, (typeCounts.get(o.serviceType) || 0) + 1);
      }
      const loc = (o.location || '').trim();
      if (loc) {
        locationCounts.set(loc, (locationCounts.get(loc) || 0) + 1);
      }
      if (o.startTime && /^\d{2}:\d{2}$/.test(o.startTime)) {
        if (!earliestStartTime || o.startTime < earliestStartTime) {
          earliestStartTime = o.startTime;
        }
      }
      if (!highestSingleOrder || (o.totalAmount || 0) > highestSingleOrder.amount) {
        highestSingleOrder = {
          amount: o.totalAmount || 0,
          serviceType: o.serviceType,
          date: o.serviceDate,
        };
      }
    }

    const busiestMonth = monthBuckets.reduce(
      (best, cur) => (cur.count > best.count || (cur.count === best.count && cur.revenue > best.revenue) ? cur : best),
      { month: 1, count: 0, revenue: 0 }
    );

    const topServiceEntry = Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    const topLocationEntry = Array.from(locationCounts.entries()).sort((a, b) => b[1] - a[1])[0];

    let personaTag = '温柔造梦主理人';
    let personaDesc = '用指尖与彩妆，点亮每一场双向奔赴的浪漫时刻';
    if (totalOrders >= 40) {
      personaTag = '人气爆棚王牌化妆师';
      personaDesc = '档期满满的一年，口碑与实力双丰收';
    } else if (earliestStartTime && earliestStartTime <= '05:00') {
      personaTag = '星光早妆守护者';
      personaDesc = `最早 ${earliestStartTime} 便已启程，比清晨第一缕阳光更早奔赴浪漫`;
    } else if (totalRevenue >= 100000) {
      personaTag = '高定美学实力主理人';
      personaDesc = '审美在线、稳步进阶，用专业赢得每一份信任';
    } else if (totalOrders >= 12) {
      personaTag = '细节控高定化妆师';
      personaDesc = '每一笔粉黛都恰到好处，把温柔留给每一位新娘';
    }

    res.json({
      year,
      studioName: user?.studioName || '晴记化妆室',
      avatarUrl: user?.avatarUrl || null,
      bio: user?.bio || '',
      totalOrders,
      uniqueClients: clientSet.size,
      workDays: daySet.size,
      totalRevenue,
      receivedAmount,
      netProfit,
      expenseTotal,
      busiestMonth: busiestMonth.count > 0 ? busiestMonth : null,
      highestSingleOrder,
      earliestStartTime,
      topServiceType: topServiceEntry ? { name: topServiceEntry[0], count: topServiceEntry[1] } : null,
      topLocation: topLocationEntry ? topLocationEntry[0] : null,
      monthlyBreakdown: monthBuckets,
      personaTag,
      personaDesc,
    });
  } catch (err) {
    console.error('Annual recap error:', err);
    res.status(500).json({ error: '加载年度复盘失败' });
  }
});

export default router;
