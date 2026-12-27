import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { generateStrongToken, hashPassword } from '../lib/auth';
import {
  AdminRequest,
  compareAdminPassword,
  ensureInitialAdmin,
  getClientIp,
  hashAdminPassword,
  logAdminAudit,
  requireAdminAuth,
  signAdminToken,
} from '../lib/adminAuth';
import { APP_THEME_IDS, getSystemConfig, isValidAppTheme, normalizeAppTheme, updateSystemConfig } from '../lib/systemConfig';
import { cleanupOrphanUploadedFiles } from '../lib/uploadCleanup';
import { checkPersistentLock, logSecurityEvent, recordPersistentFailure } from '../lib/securityLock';
import {
  ALLOWED_ORDER_STATUSES,
  ALLOWED_PAYMENT_CHANNELS,
  ALLOWED_PAYMENT_TYPES,
  isValidTimeHm,
  isValidYmd,
  safeMoney,
  safeShortStr,
  sanitizeCsvCell,
  validateOrderDates,
} from '../lib/securityUtils';

const router = Router();

// Strict rate limit for super admin login
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '超管登录尝试过于频繁，请 15 分钟后再试' },
});

const adminPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '密码修改操作过于频繁，请 15 分钟后再试' },
});

// Per-account brute-force lockout (5 consecutive wrong passwords -> 30 min lock)
const adminFailedLogins = new Map<string, { count: number; lockUntil: number }>();
const ADMIN_MAX_FAILED = 5;
const ADMIN_LOCKOUT_MS = 30 * 60 * 1000;

function checkAdminLock(key: string): number {
  const entry = adminFailedLogins.get(key);
  if (!entry) return 0;
  if (entry.lockUntil > Date.now()) {
    return Math.ceil((entry.lockUntil - Date.now()) / 60000);
  }
  if (entry.lockUntil && entry.lockUntil <= Date.now()) {
    adminFailedLogins.delete(key);
  }
  return 0;
}

function recordAdminFailed(key: string) {
  if (adminFailedLogins.size >= 2000 && !adminFailedLogins.has(key)) {
    const firstKey = adminFailedLogins.keys().next().value;
    if (firstKey) adminFailedLogins.delete(firstKey);
  }
  const cur = adminFailedLogins.get(key) || { count: 0, lockUntil: 0 };
  cur.count += 1;
  if (cur.count >= ADMIN_MAX_FAILED) {
    cur.lockUntil = Date.now() + ADMIN_LOCKOUT_MS;
    cur.count = 0;
  }
  adminFailedLogins.set(key, cur);
}

function clearAdminFailed(key: string) {
  adminFailedLogins.delete(key);
}

function csvCell(v: unknown): string {
  return sanitizeCsvCell(v);
}

function dedupeSessionsByDevice<T extends { userId: string; deviceId?: string | null; ip: string; lastActiveAt: Date }>(
  list: T[]
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const s of list) {
    const key = s.deviceId ? `${s.userId}::dev:${s.deviceId}` : `${s.userId}::ip:${s.ip}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

async function recalcOrderPayments(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  const agg = await prisma.paymentRecord.aggregate({
    where: { orderId },
    _sum: { amount: true },
  });
  const depositPaid = Number((agg._sum.amount || 0).toFixed(2));
  const balanceDue = Number(Math.max(0, order.totalAmount - depositPaid).toFixed(2));
  let status = order.status;
  if (order.status !== 'CANCELLED') {
    if (order.totalAmount > 0 && balanceDue === 0) status = 'SETTLED';
    else if (depositPaid > 0 && (order.status === 'RESERVED' || order.status === 'SETTLED')) status = 'LOCKED';
    else if (depositPaid <= 0 && (order.status === 'LOCKED' || order.status === 'SETTLED')) status = 'RESERVED';
  }
  await prisma.order.update({
    where: { id: orderId },
    data: { depositPaid, balanceDue, status },
  });
}

// ============================================================
// 1. Admin Auth (Login / First-login Force Password Change / Me)
// ============================================================

router.post('/login', adminLoginLimiter, async (req: Request, res: Response) => {
  try {
    await ensureInitialAdmin();

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    if (!username || !password) {
      res.status(400).json({ error: '请输入管理员账号和密码' });
      return;
    }

    const lockKey = username.toLowerCase();
    const remainMin = Math.max(checkAdminLock(lockKey), await checkPersistentLock('ADMIN_LOGIN', lockKey, 30));
    if (remainMin > 0) {
      res.status(429).json({ error: `连续密码错误过多，管理员登录已锁定，请 ${remainMin} 分钟后再试` });
      return;
    }

    const admin = await prisma.adminAccount.findUnique({ where: { username } });
    if (!admin || !(await compareAdminPassword(password, admin.passwordHash))) {
      recordAdminFailed(lockKey);
      void recordPersistentFailure({
        scope: 'ADMIN_LOGIN',
        account: lockKey,
        ip: getClientIp(req),
        maxAttempts: ADMIN_MAX_FAILED,
        lockMinutes: 30,
      });
      res.status(401).json({ error: '管理员账号或密码不正确' });
      return;
    }

    clearAdminFailed(lockKey);

    const ip = getClientIp(req);
    const updated = await prisma.adminAccount.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date(), lastLoginIp: ip },
    });

    const scope = updated.mustChangePassword ? 'PWD_CHANGE_ONLY' : 'FULL';
    const token = signAdminToken({
      adminId: updated.id,
      username: updated.username,
      scope,
      tokenVersion: updated.tokenVersion,
    });

    await logAdminAudit(
      updated.id,
      'ADMIN_LOGIN',
      'AdminAccount',
      updated.id,
      updated.mustChangePassword ? '首次登录超管后台（待修改默认密码）' : '登录超管后台',
      req
    );

    res.json({
      token,
      admin: {
        id: updated.id,
        username: updated.username,
        mustChangePassword: updated.mustChangePassword,
        lastLoginAt: updated.lastLoginAt,
        lastLoginIp: updated.lastLoginIp,
      },
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: '超管登录失败，请稍后重试' });
  }
});

router.get('/me', requireAdminAuth({ allowPwdChangeOnly: true }), async (req: AdminRequest, res: Response) => {
  try {
    const admin = await prisma.adminAccount.findUnique({
      where: { id: req.admin!.adminId },
      select: {
        id: true,
        username: true,
        mustChangePassword: true,
        lastLoginAt: true,
        lastLoginIp: true,
        createdAt: true,
      },
    });
    if (!admin) {
      res.status(401).json({ error: '管理员账号不存在' });
      return;
    }
    res.json({ admin });
  } catch (err) {
    console.error('Admin me error:', err);
    res.status(500).json({ error: '获取管理员状态失败' });
  }
});

router.post('/change-password', adminPasswordLimiter, requireAdminAuth({ allowPwdChangeOnly: true }), async (req: AdminRequest, res: Response) => {
  try {
    const oldPassword = String(req.body?.oldPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!oldPassword || !newPassword) {
      res.status(400).json({ error: '请输入当前密码和新密码' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 64) {
      res.status(400).json({ error: '新密码长度需在 8 - 64 位之间' });
      return;
    }
    if (newPassword.toLowerCase() === 'admin' || newPassword === '12345678') {
      res.status(400).json({ error: '新密码过于简单，请勿使用默认弱口令' });
      return;
    }
    if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      res.status(400).json({ error: '新密码必须同时包含字母和数字' });
      return;
    }
    if (oldPassword === newPassword) {
      res.status(400).json({ error: '新密码不能与原密码相同' });
      return;
    }

    const admin = await prisma.adminAccount.findUnique({ where: { id: req.admin!.adminId } });
    if (!admin || !(await compareAdminPassword(oldPassword, admin.passwordHash))) {
      res.status(400).json({ error: '当前密码不正确' });
      return;
    }

    const passwordHash = await hashAdminPassword(newPassword);
    const updated = await prisma.adminAccount.update({
      where: { id: admin.id },
      data: { passwordHash, mustChangePassword: false, tokenVersion: { increment: 1 } },
    });

    const token = signAdminToken({
      adminId: updated.id,
      username: updated.username,
      scope: 'FULL',
      tokenVersion: updated.tokenVersion,
    });

    await logAdminAudit(updated.id, 'ADMIN_CHANGE_PASSWORD', 'AdminAccount', updated.id, '修改超管密码并解锁后台权限', req);

    res.json({
      success: true,
      token,
      admin: {
        id: updated.id,
        username: updated.username,
        mustChangePassword: false,
        lastLoginAt: updated.lastLoginAt,
        lastLoginIp: updated.lastLoginIp,
      },
    });
  } catch (err) {
    console.error('Admin change password error:', err);
    res.status(500).json({ error: '修改密码失败，请重试' });
  }
});

router.post('/logout', requireAdminAuth({ allowPwdChangeOnly: true }), async (req: AdminRequest, res: Response) => {
  try {
    await prisma.adminAccount.update({
      where: { id: req.admin!.adminId },
      data: { tokenVersion: { increment: 1 } },
    });
    await logAdminAudit(req.admin!.adminId, 'ADMIN_LOGOUT', 'AdminAccount', req.admin!.adminId, '退出超管后台并作废当前会话令牌', req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin logout error:', err);
    res.status(500).json({ error: '退出后台失败' });
  }
});

// Public admin appearance bootstrap (safe non-sensitive theme preference for login screen)
router.get('/appearance', async (_req: Request, res: Response) => {
  try {
    const cfg = await getSystemConfig();
    res.json({
      adminTheme: cfg.adminTheme,
      adminSnowEnabled: cfg.adminSnowEnabled,
    });
  } catch (err) {
    console.error('Admin appearance error:', err);
    res.status(500).json({ error: '读取外观配置失败' });
  }
});

// ============================================================
// All endpoints below require FULL super-admin permission
// ============================================================
router.use(requireAdminAuth());

// ============================================================
// 2. Dashboard Overview & Global Analytics
// ============================================================

router.get('/dashboard', async (_req: AdminRequest, res: Response) => {
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStart;

    const now = new Date();
    const thirtyDaysAgo = dayjs().subtract(29, 'day').startOf('day').toDate();

    const [
      users,
      activeSessionsRaw,
      orders,
      payments,
      expenses,
      clientsCount,
      packagesCount,
      remindersCount,
      uploadAgg,
      recentAuditLogs,
      uploadsByUser,
    ] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          username: true,
          studioName: true,
          phone: true,
          disabled: true,
          createdAt: true,
          _count: {
            select: {
              clients: true,
              packages: true,
              reminders: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.userSession.findMany({
        where: { expiresAt: { gt: now } },
        orderBy: { lastActiveAt: 'desc' },
        select: { userId: true, deviceId: true, ip: true, lastActiveAt: true },
      }),
      prisma.order.findMany({
        select: {
          id: true,
          userId: true,
          status: true,
          totalAmount: true,
          depositPaid: true,
          balanceDue: true,
          assistantFee: true,
          assistantPaid: true,
          channelCommission: true,
          deletedAt: true,
          createdAt: true,
        },
      }),
      prisma.paymentRecord.findMany({
        where: {
          paidAt: { gte: thirtyDaysAgo },
          order: {
            deletedAt: null,
            status: { not: 'CANCELLED' },
          },
        },
        select: {
          id: true,
          userId: true,
          amount: true,
          paidAt: true,
        },
      }),
      prisma.expense.findMany({
        where: {
          OR: [{ orderId: null }, { order: { deletedAt: null } }],
        },
        select: {
          id: true,
          userId: true,
          orderId: true,
          category: true,
          amount: true,
          incurredAt: true,
        },
      }),
      prisma.client.count(),
      prisma.packageTemplate.count(),
      prisma.calendarReminder.count({ where: { deletedAt: null } }),
      prisma.uploadedFile.aggregate({ _count: { id: true }, _sum: { size: true } }),
      prisma.adminAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.uploadedFile.groupBy({
        by: ['userId'],
        _count: { id: true },
        _sum: { size: true },
      }),
    ]);

    const dedupedSessions = dedupeSessionsByDevice(activeSessionsRaw);
    const activeSessionsCount = dedupedSessions.length;
    const sessionCountMap = new Map<string, number>();
    for (const s of dedupedSessions) {
      sessionCountMap.set(s.userId, (sessionCountMap.get(s.userId) || 0) + 1);
    }

    const uploadMap = new Map(
      uploadsByUser.map((u) => [u.userId || '', { count: u._count.id, bytes: u._sum.size || 0 }])
    );

    // Global totals (exclude deleted and cancelled from revenue; align netProfit with H5 stats)
    let totalOrders = 0;
    let deletedOrders = 0;
    let totalRevenue = 0;
    let totalReceived = 0;
    let totalBalanceDue = 0;
    let totalUnpaidCosts = 0;

    const ordersWithAssistantExpense = new Set(
      expenses.filter((e) => e.orderId && e.category === '助理费用').map((e) => e.orderId as string)
    );

    const userStats = new Map<
      string,
      { orders: number; revenue: number; received: number; balanceDue: number; expenses: number; unpaidCosts: number }
    >();
    const ensureUserStat = (uid: string) => {
      let s = userStats.get(uid);
      if (!s) {
        s = { orders: 0, revenue: 0, received: 0, balanceDue: 0, expenses: 0, unpaidCosts: 0 };
        userStats.set(uid, s);
      }
      return s;
    };

    for (const o of orders) {
      if (o.deletedAt) {
        deletedOrders += 1;
        continue;
      }
      totalOrders += 1;
      const st = ensureUserStat(o.userId);
      st.orders += 1;
      if (o.status !== 'CANCELLED') {
        const extraCost =
          (o.assistantPaid && ordersWithAssistantExpense.has(o.id) ? 0 : o.assistantFee || 0) +
          (o.channelCommission || 0);
        totalRevenue += o.totalAmount;
        totalReceived += o.depositPaid;
        totalBalanceDue += Math.max(0, o.balanceDue);
        totalUnpaidCosts += extraCost;
        st.revenue += o.totalAmount;
        st.received += o.depositPaid;
        st.balanceDue += Math.max(0, o.balanceDue);
        st.unpaidCosts += extraCost;
      }
    }

    let totalExpenses = 0;
    for (const e of expenses) {
      totalExpenses += e.amount;
      ensureUserStat(e.userId).expenses += e.amount;
    }

    // 30-day trend (exclude CANCELLED orders consistently with income)
    const trendMap = new Map<string, { date: string; orders: number; income: number; expense: number }>();
    for (let i = 0; i < 30; i++) {
      const d = dayjs(thirtyDaysAgo).add(i, 'day').format('YYYY-MM-DD');
      trendMap.set(d, { date: d, orders: 0, income: 0, expense: 0 });
    }
    for (const o of orders) {
      if (o.deletedAt || o.status === 'CANCELLED' || o.createdAt < thirtyDaysAgo) continue;
      const key = dayjs(o.createdAt).format('YYYY-MM-DD');
      const slot = trendMap.get(key);
      if (slot) slot.orders += 1;
    }
    for (const p of payments) {
      if (p.paidAt < thirtyDaysAgo) continue;
      const key = dayjs(p.paidAt).format('YYYY-MM-DD');
      const slot = trendMap.get(key);
      if (slot) slot.income += p.amount;
    }
    for (const e of expenses) {
      if (e.incurredAt < thirtyDaysAgo) continue;
      const key = dayjs(e.incurredAt).format('YYYY-MM-DD');
      const slot = trendMap.get(key);
      if (slot) slot.expense += e.amount;
    }

    const userBreakdown = users
      .map((u) => {
        const st = userStats.get(u.id) || { orders: 0, revenue: 0, received: 0, balanceDue: 0, expenses: 0, unpaidCosts: 0 };
        const up = uploadMap.get(u.id) || { count: 0, bytes: 0 };
        return {
          id: u.id,
          username: u.username,
          studioName: u.studioName,
          disabled: u.disabled,
          ordersCount: st.orders,
          revenue: Number(st.revenue.toFixed(2)),
          received: Number(st.received.toFixed(2)),
          balanceDue: Number(st.balanceDue.toFixed(2)),
          expenses: Number(st.expenses.toFixed(2)),
          netProfit: Number((st.received - st.expenses - st.unpaidCosts).toFixed(2)),
          clientsCount: u._count.clients,
          activeSessions: sessionCountMap.get(u.id) || 0,
          uploadsCount: up.count,
          uploadsBytes: up.bytes,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    res.json({
      kpis: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => !u.disabled).length,
        disabledUsers: users.filter((u) => u.disabled).length,
        activeSessions: activeSessionsCount,
        totalOrders,
        deletedOrders,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalReceived: Number(totalReceived.toFixed(2)),
        totalBalanceDue: Number(totalBalanceDue.toFixed(2)),
        totalExpenses: Number(totalExpenses.toFixed(2)),
        netProfit: Number((totalReceived - totalExpenses - totalUnpaidCosts).toFixed(2)),
        totalClients: clientsCount,
        totalPackages: packagesCount,
        totalReminders: remindersCount,
        uploadsCount: uploadAgg._count.id || 0,
        uploadsBytes: uploadAgg._sum.size || 0,
      },
      system: {
        dbLatencyMs,
        uptimeSeconds: Math.round(process.uptime()),
        memoryRssMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        nodeVersion: process.version,
        env: process.env.NODE_ENV || 'development',
      },
      trend: Array.from(trendMap.values()).map((t) => ({
        ...t,
        income: Number(t.income.toFixed(2)),
        expense: Number(t.expense.toFixed(2)),
      })),
      userBreakdown,
      recentAuditLogs,
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: '加载工作台统计失败' });
  }
});

// ============================================================
// 3. Users & Full Cross-Account Data Inspector
// ============================================================

router.get('/users', async (req: AdminRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || 'all');
    const now = new Date();

    const userWhere: any = {};
    if (status === 'active') userWhere.disabled = false;
    else if (status === 'disabled') userWhere.disabled = true;
    if (q) {
      userWhere.OR = [
        { username: { contains: q, mode: 'insensitive' as const } },
        { studioName: { contains: q, mode: 'insensitive' as const } },
        { phone: { contains: q, mode: 'insensitive' as const } },
        { id: { contains: q, mode: 'insensitive' as const } },
      ];
    }

    const [users, orders, expenses, activeSessionsRaw, uploads] = await Promise.all([
      prisma.user.findMany({
        where: userWhere,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          phone: true,
          studioName: true,
          avatarUrl: true,
          monthlyTarget: true,
          disabled: true,
          shareToken: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              clients: true,
              packages: true,
              reminders: true,
              payments: true,
              expenses: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        select: { userId: true, status: true, totalAmount: true, depositPaid: true, balanceDue: true, deletedAt: true },
      }),
      prisma.expense.groupBy({
        by: ['userId'],
        where: { OR: [{ orderId: null }, { order: { deletedAt: null } }] },
        _sum: { amount: true },
      }),
      prisma.userSession.findMany({
        where: { expiresAt: { gt: now } },
        orderBy: { lastActiveAt: 'desc' },
        select: { userId: true, deviceId: true, ip: true, lastActiveAt: true },
      }),
      prisma.uploadedFile.groupBy({
        by: ['userId'],
        _count: { id: true },
        _sum: { size: true },
      }),
    ]);

    const orderAgg = new Map<
      string,
      { active: number; deleted: number; revenue: number; received: number; balanceDue: number }
    >();
    for (const o of orders) {
      let cur = orderAgg.get(o.userId);
      if (!cur) {
        cur = { active: 0, deleted: 0, revenue: 0, received: 0, balanceDue: 0 };
        orderAgg.set(o.userId, cur);
      }
      if (o.deletedAt) {
        cur.deleted += 1;
      } else {
        cur.active += 1;
        if (o.status !== 'CANCELLED') {
          cur.revenue += o.totalAmount;
          cur.received += o.depositPaid;
          cur.balanceDue += Math.max(0, o.balanceDue);
        }
      }
    }

    const expenseMap = new Map(expenses.map((e) => [e.userId, e._sum.amount || 0]));
    const sessionMap = new Map<string, { count: number; lastActiveAt: Date | null }>();
    for (const s of dedupeSessionsByDevice(activeSessionsRaw)) {
      const cur = sessionMap.get(s.userId) || { count: 0, lastActiveAt: null };
      cur.count += 1;
      if (!cur.lastActiveAt || s.lastActiveAt > cur.lastActiveAt) {
        cur.lastActiveAt = s.lastActiveAt;
      }
      sessionMap.set(s.userId, cur);
    }
    const uploadMap = new Map(
      uploads.map((u) => [u.userId || '', { count: u._count.id, bytes: u._sum.size || 0 }])
    );

    const list = users
      .filter((u) => {
        if (status === 'active' && u.disabled) return false;
        if (status === 'disabled' && !u.disabled) return false;
        if (q) {
          const hay = `${u.username} ${u.studioName} ${u.phone || ''} ${u.id}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((u) => {
        const oa = orderAgg.get(u.id) || { active: 0, deleted: 0, revenue: 0, received: 0, balanceDue: 0 };
        const exp = expenseMap.get(u.id) || 0;
        const sess = sessionMap.get(u.id) || { count: 0, lastActiveAt: null };
        const up = uploadMap.get(u.id) || { count: 0, bytes: 0 };
        return {
          id: u.id,
          username: u.username,
          phone: u.phone,
          studioName: u.studioName,
          avatarUrl: u.avatarUrl,
          monthlyTarget: u.monthlyTarget,
          disabled: u.disabled,
          shareToken: u.shareToken,
          createdAt: u.createdAt,
          lastActiveAt: sess.lastActiveAt,
          stats: {
            ordersCount: oa.active,
            deletedOrdersCount: oa.deleted,
            revenue: Number(oa.revenue.toFixed(2)),
            received: Number(oa.received.toFixed(2)),
            balanceDue: Number(oa.balanceDue.toFixed(2)),
            expenses: Number(exp.toFixed(2)),
            netProfit: Number((oa.received - exp).toFixed(2)),
            clientsCount: u._count.clients,
            packagesCount: u._count.packages,
            remindersCount: u._count.reminders,
            paymentsCount: u._count.payments,
            expensesCount: u._count.expenses,
            activeSessionsCount: sess.count,
            uploadsCount: up.count,
            uploadsBytes: up.bytes,
          },
        };
      });

    res.json({ users: list });
  } catch (err) {
    console.error('Admin list users error:', err);
    res.status(500).json({ error: '获取用户列表失败' });
  }
});

const createUserSchema = z.object({
  username: z.string().min(2, '用户名至少2位').max(32),
  password: z.string().min(6, '密码至少6位').max(64),
  studioName: z.string().min(1).max(50).optional(),
  phone: z.string().max(20).optional().nullable(),
  monthlyTarget: z.number().min(0).max(100_000_000).optional(),
});

router.post('/users', async (req: AdminRequest, res: Response) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message || '参数错误' });
      return;
    }

    const { username, password, studioName, phone, monthlyTarget } = parsed.data;
    const cleanPhone = phone?.trim() || null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ username }, ...(cleanPhone ? [{ phone: cleanPhone }] : [])],
      },
    });
    if (existing) {
      res.status(409).json({ error: '用户名或手机号已存在' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        username: username.trim(),
        phone: cleanPhone,
        passwordHash,
        studioName: studioName?.trim() || '晴记工作室',
        monthlyTarget: monthlyTarget ?? 20000,
        calendarToken: generateStrongToken(24),
        shortcutToken: generateStrongToken(24),
      },
    });

    await prisma.packageTemplate.createMany({
      data: [
        { userId: user.id, name: '新娘全天跟妆', category: 'MAIN', price: 2880, defaultDurationMin: 600, description: '含早妆+仪式+敬酒共3套造型，免费试妆一次' },
        { userId: user.id, name: '新娘早妆（半天）', category: 'MAIN', price: 1580, defaultDurationMin: 240, description: '含晨袍+出门秀禾/主纱造型' },
        { userId: user.id, name: '妈妈妆 / 伴娘妆', category: 'EXTRA', price: 280, defaultDurationMin: 60, description: '精致清透妆面+简约盘发' },
        { userId: user.id, name: '早起费（6点前）', category: 'EXTRA', price: 200, defaultDurationMin: 0, description: '早上 6:00 每提前一小时加 100' },
      ],
    });

    await logAdminAudit(
      req.admin!.adminId,
      'USER_CREATE',
      'User',
      user.id,
      `创建用户账号 ${user.username}（${user.studioName}）`,
      req
    );

    res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        studioName: user.studioName,
        phone: user.phone,
        disabled: user.disabled,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error('Admin create user error:', err);
    res.status(500).json({ error: '创建用户失败' });
  }
});

// Full Account Data Inspector — returns ALL data under a specific user account
router.get('/users/:id/data', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const now = new Date();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        phone: true,
        studioName: true,
        avatarUrl: true,
        bio: true,
        monthlyTarget: true,
        disabled: true,
        shareToken: true,
        calendarToken: true,
        shortcutToken: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    const [orders, payments, expenses, clients, packages, reminders, sessions, uploads] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        orderBy: [{ serviceDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          extraItems: true,
          _count: { select: { payments: true } },
        },
      }),
      prisma.paymentRecord.findMany({
        where: { userId, order: { deletedAt: null, status: { not: 'CANCELLED' } } },
        orderBy: { paidAt: 'desc' },
        include: {
          order: { select: { id: true, title: true, clientName: true, serviceDate: true } },
        },
      }),
      prisma.expense.findMany({
        where: { userId, OR: [{ orderId: null }, { order: { deletedAt: null } }] },
        orderBy: { incurredAt: 'desc' },
        include: {
          order: { select: { id: true, title: true, clientName: true } },
        },
      }),
      prisma.client.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { orders: true } } },
      }),
      prisma.packageTemplate.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.calendarReminder.findMany({
        where: { userId },
        orderBy: { solarDate: 'desc' },
      }),
      prisma.userSession.findMany({
        where: { userId, expiresAt: { gt: now } },
        orderBy: { lastActiveAt: 'desc' },
        select: { id: true, userId: true, deviceId: true, deviceInfo: true, deviceLabel: true, ip: true, ipLocation: true, lastActiveAt: true, createdAt: true, expiresAt: true },
      }),
      prisma.uploadedFile.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { id: true, filename: true, mimeType: true, size: true, createdAt: true },
      }),
    ]);

    const dedupedUserSessions = dedupeSessionsByDevice(sessions);
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const validOrders = activeOrders.filter((o) => o.status !== 'CANCELLED');
    const revenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const received = validOrders.reduce((s, o) => s + o.depositPaid, 0);
    const balanceDue = validOrders.reduce((s, o) => s + Math.max(0, o.balanceDue), 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const userOrdersWithAssistExp = new Set(
      expenses.filter((e) => e.orderId && e.category === '助理费用').map((e) => e.orderId as string)
    );
    const unpaidCosts = validOrders.reduce(
      (s, o) => s + (o.assistantPaid && userOrdersWithAssistExp.has(o.id) ? 0 : o.assistantFee || 0) + (o.channelCommission || 0),
      0
    );
    const uploadsBytes = uploads.reduce((s, f) => s + f.size, 0);

    res.json({
      user: {
        ...user,
        calendarTokenMasked: user.calendarToken ? `${user.calendarToken.slice(0, 8)}...${user.calendarToken.slice(-4)}` : null,
        shortcutTokenMasked: user.shortcutToken ? `${user.shortcutToken.slice(0, 8)}...${user.shortcutToken.slice(-4)}` : null,
        calendarToken: undefined,
        shortcutToken: undefined,
      },
      summary: {
        ordersCount: activeOrders.length,
        deletedOrdersCount: orders.length - activeOrders.length,
        revenue: Number(revenue.toFixed(2)),
        received: Number(received.toFixed(2)),
        balanceDue: Number(balanceDue.toFixed(2)),
        expenses: Number(totalExpenses.toFixed(2)),
        netProfit: Number((received - totalExpenses - unpaidCosts).toFixed(2)),
        clientsCount: clients.length,
        packagesCount: packages.length,
        remindersCount: reminders.filter((r) => !r.deletedAt).length,
        activeSessionsCount: dedupedUserSessions.length,
        uploadsCount: uploads.length,
        uploadsBytes,
      },
      orders,
      payments,
      expenses,
      clients,
      packages,
      reminders,
      sessions: dedupedUserSessions,
      uploads: uploads.map((f) => ({ ...f, url: `/uploads/${f.filename}` })),
    });
  } catch (err) {
    console.error('Admin user data error:', err);
    res.status(500).json({ error: '获取账号详细数据失败' });
  }
});

router.patch('/users/:id/status', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const disabled = Boolean(req.body?.disabled);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    await prisma.user.update({ where: { id: userId }, data: { disabled } });

    let kickedCount = 0;
    if (disabled) {
      const del = await prisma.userSession.deleteMany({ where: { userId } });
      kickedCount = del.count;
    }

    await logAdminAudit(
      req.admin!.adminId,
      disabled ? 'USER_DISABLE' : 'USER_ENABLE',
      'User',
      userId,
      `${disabled ? '禁用' : '启用'}用户 ${user.username}${disabled ? `（已强制下线 ${kickedCount} 台设备）` : ''}`,
      req
    );

    res.json({ success: true, disabled, kickedCount });
  } catch (err) {
    console.error('Admin toggle user status error:', err);
    res.status(500).json({ error: '更新用户状态失败' });
  }
});

router.post('/users/:id/reset-password', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6 || newPassword.length > 64) {
      res.status(400).json({ error: '新密码需在 6 - 64 位之间' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    const kicked = await prisma.userSession.deleteMany({ where: { userId } });

    await logAdminAudit(
      req.admin!.adminId,
      'USER_RESET_PASSWORD',
      'User',
      userId,
      `重置用户 ${user.username} 的密码并强制下线 ${kicked.count} 台设备`,
      req
    );

    res.json({ success: true, kickedCount: kicked.count });
  } catch (err) {
    console.error('Admin reset password error:', err);
    res.status(500).json({ error: '重置密码失败' });
  }
});

router.post('/users/:id/reset-tokens', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const types: string[] = Array.isArray(req.body?.types)
      ? req.body.types
      : ['calendarToken', 'shortcutToken'];

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    const data: Record<string, string> = {};
    if (types.includes('calendarToken')) data.calendarToken = generateStrongToken(24);
    if (types.includes('shortcutToken')) data.shortcutToken = generateStrongToken(24);
    if (types.includes('shareToken')) data.shareToken = generateStrongToken(12);

    if (Object.keys(data).length === 0) {
      res.status(400).json({ error: '请指定要重置的密钥类型' });
      return;
    }

    await prisma.user.update({ where: { id: userId }, data });

    await logAdminAudit(
      req.admin!.adminId,
      'USER_RESET_TOKENS',
      'User',
      userId,
      `重置用户 ${user.username} 的凭证（${Object.keys(data).join(', ')}）`,
      req
    );

    res.json({ success: true, reset: Object.keys(data) });
  } catch (err) {
    console.error('Admin reset tokens error:', err);
    res.status(500).json({ error: '重置凭证失败' });
  }
});

router.delete('/users/:id', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const confirmUsername = String(req.body?.confirmUsername || req.query.confirmUsername || '').trim();

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    if (confirmUsername !== user.username) {
      res.status(400).json({ error: `二次确认失败，请输入准确的用户名 "${user.username}"` });
      return;
    }

    await prisma.$transaction([
      prisma.uploadedFile.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    await logAdminAudit(
      req.admin!.adminId,
      'USER_DELETE',
      'User',
      userId,
      `永久删除用户账号 ${user.username}（${user.studioName}）及其全部关联数据`,
      req
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ error: '删除用户失败' });
  }
});

// ============================================================
// 4. Global Sessions & Multi-Device Kick Management
// ============================================================

router.get('/sessions', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const now = new Date();

    const sessions = await prisma.userSession.findMany({
      where: {
        expiresAt: { gt: now },
        ...(userId ? { userId } : {}),
      },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        userId: true,
        deviceId: true,
        deviceInfo: true,
        deviceLabel: true,
        ip: true,
        ipLocation: true,
        lastActiveAt: true,
        createdAt: true,
        expiresAt: true,
        user: {
          select: { id: true, username: true, studioName: true, disabled: true },
        },
      },
    });

    const deduped = dedupeSessionsByDevice(sessions);
    const filtered = q
      ? deduped.filter((s) => {
          const hay = `${s.user.username} ${s.user.studioName} ${s.deviceInfo} ${s.ip} ${s.ipLocation} ${s.deviceId || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : deduped;

    res.json({ sessions: filtered });
  } catch (err) {
    console.error('Admin list sessions error:', err);
    res.status(500).json({ error: '获取在线设备列表失败' });
  }
});

router.delete('/sessions/:id', async (req: AdminRequest, res: Response) => {
  try {
    const sessionId = String(req.params.id);
    const existing = await prisma.userSession.findUnique({
      where: { id: sessionId },
      include: { user: { select: { username: true } } },
    });
    if (!existing) {
      res.status(404).json({ error: '会话不存在或已下线' });
      return;
    }

    await prisma.userSession.deleteMany({
      where: existing.deviceId
        ? { userId: existing.userId, deviceId: existing.deviceId }
        : { userId: existing.userId, ip: existing.ip },
    });
    await logAdminAudit(
      req.admin!.adminId,
      'SESSION_KICK',
      'UserSession',
      sessionId,
      `强制下线 ${existing.user.username} 的设备（${existing.deviceInfo} / ${existing.ip}）`,
      req
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Admin kick session error:', err);
    res.status(500).json({ error: '强制下线失败' });
  }
});

router.delete('/users/:id/sessions', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.id);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    const del = await prisma.userSession.deleteMany({ where: { userId } });
    await logAdminAudit(
      req.admin!.adminId,
      'USER_KICK_ALL_SESSIONS',
      'User',
      userId,
      `强制下线用户 ${user.username} 的全部 ${del.count} 台设备`,
      req
    );
    res.json({ success: true, count: del.count });
  } catch (err) {
    console.error('Admin kick user sessions error:', err);
    res.status(500).json({ error: '批量下线失败' });
  }
});

router.post('/sessions/revoke-all', async (req: AdminRequest, res: Response) => {
  try {
    const targetUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const del = await prisma.userSession.deleteMany({
      where: targetUserId ? { userId: targetUserId } : {},
    });
    await logAdminAudit(
      req.admin!.adminId,
      targetUserId ? 'USER_KICK_ALL_SESSIONS' : 'SESSION_REVOKE_ALL',
      targetUserId ? 'User' : 'UserSession',
      targetUserId || '*',
      targetUserId
        ? `批量下线指定账号的全部 ${del.count} 个登录会话`
        : `执行全局紧急下线，清除全部 ${del.count} 个用户登录会话`,
      req
    );
    res.json({ success: true, count: del.count });
  } catch (err) {
    console.error('Admin revoke all sessions error:', err);
    res.status(500).json({ error: '批量下线失败' });
  }
});

// ============================================================
// 5. Global Cross-Account Orders, Expenses & CSV Export
// ============================================================

router.get('/orders', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const status = String(req.query.status || '').trim();
    const includeDeleted = req.query.includeDeleted === 'true';
    const q = String(req.query.q || '').trim();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 200));

    const whereClause: any = {
      ...(userId ? { userId } : {}),
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(includeDeleted ? {} : { deletedAt: null }),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { clientName: { contains: q, mode: 'insensitive' } },
              { clientPhone: { contains: q, mode: 'insensitive' } },
              { location: { contains: q, mode: 'insensitive' } },
              { user: { username: { contains: q, mode: 'insensitive' } } },
              { user: { studioName: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [orders, totalMatched] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        orderBy: [{ serviceDate: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        include: {
          user: { select: { id: true, username: true, studioName: true } },
          _count: { select: { payments: true, extraItems: true } },
        },
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    const valid = orders.filter((o) => !o.deletedAt && o.status !== 'CANCELLED');
    const summary = {
      count: orders.length,
      totalMatched,
      truncated: totalMatched > orders.length,
      totalAmount: Number(valid.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
      depositPaid: Number(valid.reduce((s, o) => s + o.depositPaid, 0).toFixed(2)),
      balanceDue: Number(valid.reduce((s, o) => s + Math.max(0, o.balanceDue), 0).toFixed(2)),
    };

    res.json({ orders, summary });
  } catch (err) {
    console.error('Admin global orders error:', err);
    res.status(500).json({ error: '获取全局订单失败' });
  }
});

router.get('/expenses', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const category = String(req.query.category || '').trim();
    const q = String(req.query.q || '').trim();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 200));

    const whereClause: any = {
      ...(userId ? { userId } : {}),
      ...(category && category !== 'ALL' ? { category } : {}),
      AND: [
        { OR: [{ orderId: null }, { order: { deletedAt: null } }] },
        ...(q
          ? [
              {
                OR: [
                  { category: { contains: q, mode: 'insensitive' } },
                  { note: { contains: q, mode: 'insensitive' } },
                  { user: { username: { contains: q, mode: 'insensitive' } } },
                  { user: { studioName: { contains: q, mode: 'insensitive' } } },
                  { order: { title: { contains: q, mode: 'insensitive' } } },
                ],
              },
            ]
          : []),
      ],
    };

    const [expenses, totalMatched] = await Promise.all([
      prisma.expense.findMany({
        where: whereClause,
        orderBy: { incurredAt: 'desc' },
        take: limit,
        include: {
          user: { select: { id: true, username: true, studioName: true } },
          order: { select: { id: true, title: true, clientName: true } },
        },
      }),
      prisma.expense.count({ where: whereClause }),
    ]);

    const totalAmount = Number(expenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    res.json({
      expenses,
      summary: { count: expenses.length, totalMatched, truncated: totalMatched > expenses.length, totalAmount },
    });
  } catch (err) {
    console.error('Admin global expenses error:', err);
    res.status(500).json({ error: '获取全局开支失败' });
  }
});

router.get('/export', async (req: AdminRequest, res: Response) => {
  try {
    const type = String(req.query.type || 'orders');
    const userId = String(req.query.userId || '').trim();
    const status = String(req.query.status || '').trim();
    const q = String(req.query.q || '').trim();

    if (type === 'expenses') {
      const expenses = await prisma.expense.findMany({
        where: {
          ...(userId ? { userId } : {}),
          AND: [
            { OR: [{ orderId: null }, { order: { deletedAt: null } }] },
            ...(q
              ? [
                  {
                    OR: [
                      { category: { contains: q, mode: 'insensitive' as const } },
                      { note: { contains: q, mode: 'insensitive' as const } },
                      { user: { username: { contains: q, mode: 'insensitive' as const } } },
                      { user: { studioName: { contains: q, mode: 'insensitive' as const } } },
                    ],
                  },
                ]
              : []),
          ],
        },
        orderBy: { incurredAt: 'desc' },
        include: { user: { select: { username: true, studioName: true } } },
      });
      const header = ['所属账号', '工作室', '日期', '分类', '金额', '备注'];
      const rows = expenses.map((e) => [
        e.user.username,
        e.user.studioName,
        dayjs(e.incurredAt).format('YYYY-MM-DD HH:mm'),
        e.category,
        e.amount,
        e.note,
      ]);
      const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="qingji-expenses-${dayjs().format('YYYYMMDD')}.csv"`);
      res.send(csv);
      return;
    }

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(userId ? { userId } : {}),
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' as const } },
                { clientName: { contains: q, mode: 'insensitive' as const } },
                { clientPhone: { contains: q, mode: 'insensitive' as const } },
                { location: { contains: q, mode: 'insensitive' as const } },
                { user: { username: { contains: q, mode: 'insensitive' as const } } },
                { user: { studioName: { contains: q, mode: 'insensitive' as const } } },
              ],
            }
          : {}),
      },
      orderBy: { serviceDate: 'desc' },
      include: { user: { select: { username: true, studioName: true } } },
    });
    const header = ['所属账号', '工作室', '档期日期', '时间', '客户姓名', '客户电话', '服务标题', '状态', '总价', '已收款', '待收尾款', '地点', '备注'];
    const rows = orders.map((o) => [
      o.user.username,
      o.user.studioName,
      o.serviceDate,
      `${o.startTime}-${o.endTime}`,
      o.clientName,
      o.clientPhone || '',
      o.title,
      o.status,
      o.totalAmount,
      o.depositPaid,
      o.balanceDue,
      o.location,
      o.notes,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="qingji-orders-${dayjs().format('YYYYMMDD')}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('Admin export error:', err);
    res.status(500).json({ error: '导出 CSV 失败' });
  }
});

// ============================================================
// 6. Global Uploads Storage & Orphan Cleanup
// ============================================================

async function getReferencedFilenames(): Promise<Set<string>> {
  const refs = new Set<string>();
  const [users, orders] = await Promise.all([
    prisma.user.findMany({ select: { avatarUrl: true } }),
    prisma.order.findMany({ select: { referenceImages: true } }),
  ]);

  const extract = (url?: string | null) => {
    if (!url || !url.includes('/uploads/')) return;
    const part = url.split('/uploads/')[1]?.split('?')[0]?.trim();
    if (part) refs.add(part);
  };

  for (const u of users) extract(u.avatarUrl);
  for (const o of orders) {
    try {
      const arr = JSON.parse(o.referenceImages || '[]');
      if (Array.isArray(arr)) {
        for (const item of arr) extract(String(item));
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return refs;
}

router.get('/uploads', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const [files, users, refs] = await Promise.all([
      prisma.uploadedFile.findMany({
        where: userId ? { userId } : undefined,
        orderBy: { createdAt: 'desc' },
        select: { id: true, userId: true, filename: true, mimeType: true, size: true, createdAt: true },
      }),
      prisma.user.findMany({ select: { id: true, username: true, studioName: true } }),
      getReferencedFilenames(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const items = files.map((f) => {
      const owner = f.userId ? userMap.get(f.userId) : null;
      return {
        ...f,
        url: `/uploads/${f.filename}`,
        inUse: refs.has(f.filename),
        owner: owner ? { id: owner.id, username: owner.username, studioName: owner.studioName } : null,
      };
    });

    const totalBytes = items.reduce((s, f) => s + f.size, 0);
    const orphanCount = items.filter((f) => !f.inUse).length;
    const orphanBytes = items.filter((f) => !f.inUse).reduce((s, f) => s + f.size, 0);

    res.json({
      files: items,
      summary: { totalCount: items.length, totalBytes, orphanCount, orphanBytes },
    });
  } catch (err) {
    console.error('Admin list uploads error:', err);
    res.status(500).json({ error: '获取文件存储列表失败' });
  }
});

router.delete('/uploads/:id', async (req: AdminRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const file = await prisma.uploadedFile.findUnique({
      where: { id },
      select: { id: true, filename: true, size: true },
    });
    if (!file) {
      res.status(404).json({ error: '文件不存在' });
      return;
    }

    await prisma.uploadedFile.delete({ where: { id } });
    await logAdminAudit(
      req.admin!.adminId,
      'UPLOAD_DELETE',
      'UploadedFile',
      id,
      `删除图片 ${file.filename}（${(file.size / 1024).toFixed(1)} KB）`,
      req
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete upload error:', err);
    res.status(500).json({ error: '删除文件失败' });
  }
});

router.post('/uploads/clean-orphans', async (req: AdminRequest, res: Response) => {
  try {
    const targetUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const [files, refs] = await Promise.all([
      prisma.uploadedFile.findMany({
        where: targetUserId ? { userId: targetUserId } : undefined,
        select: { id: true, filename: true, size: true },
      }),
      getReferencedFilenames(),
    ]);
    const orphans = files.filter((f) => !refs.has(f.filename));
    if (orphans.length === 0) {
      res.json({ success: true, deletedCount: 0, freedBytes: 0 });
      return;
    }

    const del = await prisma.uploadedFile.deleteMany({
      where: { id: { in: orphans.map((o) => o.id) } },
    });
    const freedBytes = orphans.reduce((s, o) => s + o.size, 0);

    await logAdminAudit(
      req.admin!.adminId,
      'UPLOAD_CLEAN_ORPHANS',
      'UploadedFile',
      targetUserId || '*',
      `${targetUserId ? '按账号' : '全站'}清理 ${del.count} 个孤儿图片，释放 ${(freedBytes / 1024 / 1024).toFixed(2)} MB`,
      req
    );

    res.json({ success: true, deletedCount: del.count, freedBytes });
  } catch (err) {
    console.error('Admin clean orphans error:', err);
    res.status(500).json({ error: '清理孤儿图片失败' });
  }
});

// ============================================================
// 7. System Config & Audit Logs
// ============================================================

router.put('/appearance', async (req: AdminRequest, res: Response) => {
  try {
    const { adminTheme, adminSnowEnabled } = req.body || {};
    const updated = await updateSystemConfig({
      ...(adminTheme === 'light' || adminTheme === 'dark' || adminTheme === 'christmas' || adminTheme === 'cny'
        ? { adminTheme }
        : {}),
      ...(typeof adminSnowEnabled === 'boolean' ? { adminSnowEnabled } : {}),
    });
    res.json({
      adminTheme: updated.adminTheme,
      adminSnowEnabled: updated.adminSnowEnabled,
    });
  } catch (err) {
    console.error('Admin update appearance error:', err);
    res.status(500).json({ error: '保存后台主题失败' });
  }
});

router.get('/config', async (_req: AdminRequest, res: Response) => {
  try {
    const [config, themeGroups] = await Promise.all([
      getSystemConfig(),
      prisma.user.groupBy({ by: ['theme'], _count: { _all: true } }),
    ]);
    const themeStats = Object.fromEntries(APP_THEME_IDS.map((k) => [k, 0])) as Record<string, number>;
    for (const g of themeGroups) {
      const normalized = normalizeAppTheme(g.theme);
      themeStats[normalized] = (themeStats[normalized] || 0) + g._count._all;
    }
    res.json({ config, themeStats });
  } catch (err) {
    console.error('Admin get config error:', err);
    res.status(500).json({ error: '获取系统配置失败' });
  }
});

router.put('/config', async (req: AdminRequest, res: Response) => {
  try {
    const {
      allowPublicRegister,
      registerInviteCode,
      maxUploadMbPerUser,
      maxUploadFilesPerUser,
      siteAnnouncement,
      maintenanceMode,
      maintenanceMessage,
      defaultTheme,
      forceTheme,
    } = req.body || {};
    const updated = await updateSystemConfig({
      ...(typeof allowPublicRegister === 'boolean' ? { allowPublicRegister } : {}),
      ...(typeof registerInviteCode === 'string' ? { registerInviteCode } : {}),
      ...(typeof maxUploadMbPerUser === 'number' ? { maxUploadMbPerUser } : {}),
      ...(typeof maxUploadFilesPerUser === 'number' ? { maxUploadFilesPerUser } : {}),
      ...(typeof siteAnnouncement === 'string' ? { siteAnnouncement } : {}),
      ...(typeof maintenanceMode === 'boolean' ? { maintenanceMode } : {}),
      ...(typeof maintenanceMessage === 'string' ? { maintenanceMessage } : {}),
      ...(isValidAppTheme(defaultTheme) ? { defaultTheme } : {}),
      ...(typeof forceTheme === 'boolean' ? { forceTheme } : {}),
    });

    await logAdminAudit(
      req.admin!.adminId,
      'CONFIG_UPDATE',
      'SystemConfig',
      'global',
      `更新系统配置：公开注册=${updated.allowPublicRegister ? '开启' : '关闭'}，维护模式=${updated.maintenanceMode ? '开启' : '关闭'}，默认主题=${updated.defaultTheme}${updated.forceTheme ? '(全站强制)' : ''}，配额=${updated.maxUploadMbPerUser}MB/${updated.maxUploadFilesPerUser}张`,
      req
    );

    res.json({ config: updated });
  } catch (err) {
    console.error('Admin update config error:', err);
    res.status(500).json({ error: '保存系统配置失败' });
  }
});

router.get('/audit-logs', async (req: AdminRequest, res: Response) => {
  try {
    const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));
    const action = String(req.query.action || '').trim();
    const logs = await prisma.adminAuditLog.findMany({
      where: action && action !== 'ALL' ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ logs });
  } catch (err) {
    console.error('Admin audit logs error:', err);
    res.status(500).json({ error: '获取审计日志失败' });
  }
});

// ============================================================
// 8. Full Per-Account Data CRUD (Profile / Orders / Payments / Expenses / Clients / Packages / Reminders)
// ============================================================

router.put('/users/:userId/profile', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const { studioName, phone, monthlyTarget, bio } = req.body || {};
    const data: any = {};
    if (typeof studioName === 'string' && studioName.trim()) data.studioName = studioName.trim().slice(0, 50);
    if (typeof phone === 'string' || phone === null) {
      const cleaned = typeof phone === 'string' ? phone.trim().slice(0, 20) : '';
      data.phone = cleaned || null;
    }
    if (typeof monthlyTarget === 'number' && Number.isFinite(monthlyTarget) && monthlyTarget >= 0) {
      data.monthlyTarget = monthlyTarget;
    }
    if (typeof bio === 'string') data.bio = bio.trim().slice(0, 120);

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        username: true,
        studioName: true,
        phone: true,
        monthlyTarget: true,
        bio: true,
        avatarUrl: true,
        disabled: true,
        theme: true,
        snowEnabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    await logAdminAudit(req.admin!.adminId, 'USER_PROFILE_UPDATE', 'User', userId, `修改用户 ${updated.username} 的基础资料`, req);
    res.json({ user: updated });
  } catch (err: any) {
    console.error('Admin update user profile error:', err);
    res.status(err?.code === 'P2002' ? 409 : 500).json({ error: err?.code === 'P2002' ? '手机号已被其他账号占用' : '更新资料失败' });
  }
});

// --- Orders CRUD ---
router.post('/users/:userId/orders', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const clientName = safeShortStr(b.clientName, 60);
    const clientPhone = safeShortStr(b.clientPhone, 30) || null;
    const title = safeShortStr(b.title, 120);
    const dateCheck = validateOrderDates(b.serviceDate, b.endDate);
    if (!clientName || !title) {
      res.status(400).json({ error: '请填写客户姓名和服务标题' });
      return;
    }
    if (!dateCheck.ok) {
      res.status(400).json({ error: dateCheck.error });
      return;
    }

    const totalAmount = safeMoney(b.totalAmount, 0);
    const depositPaid = safeMoney(b.depositPaid, 0);
    const balanceDue = safeMoney(Math.max(0, totalAmount - depositPaid), 0);
    const safeStart = isValidTimeHm(b.startTime) ? b.startTime.trim() : '06:00';
    const safeEnd = isValidTimeHm(b.endTime) ? b.endTime.trim() : '14:00';
    const safeStatus =
      typeof b.status === 'string' && ALLOWED_ORDER_STATUSES.has(b.status)
        ? b.status
        : totalAmount > 0 && balanceDue === 0
          ? 'SETTLED'
          : depositPaid > 0
            ? 'LOCKED'
            : 'RESERVED';

    const order = await prisma.$transaction(async (tx) => {
      // Link/create Client record so admin-created orders stay in sync with H5 CRM
      let client = clientPhone
        ? await tx.client.findFirst({ where: { userId, phone: clientPhone } })
        : null;
      if (!client) {
        client = await tx.client.findFirst({
          where: { userId, name: clientName, ...(clientPhone ? { phone: null } : {}) },
        });
      }
      if (!client) {
        client = await tx.client.create({
          data: { userId, name: clientName, phone: clientPhone },
        });
      }

      const created = await tx.order.create({
        data: {
          userId,
          clientId: client.id,
          clientName,
          clientPhone,
          title,
          serviceType: safeShortStr(b.serviceType, 60) || '新娘全天跟妆',
          serviceDate: dateCheck.serviceDate,
          endDate: dateCheck.endDate,
          startTime: safeStart,
          endTime: safeEnd,
          location: safeShortStr(b.location, 200),
          status: safeStatus,
          basePrice: totalAmount,
          totalAmount,
          depositPaid,
          balanceDue,
          notes: safeShortStr(b.notes, 2000),
        },
      });

      if (depositPaid > 0) {
        await tx.paymentRecord.create({
          data: {
            userId,
            orderId: created.id,
            type: balanceDue <= 0 ? 'BALANCE' : 'DEPOSIT',
            amount: depositPaid,
            channel: 'WECHAT',
            note: '超管后台建单记录',
          },
        });
      }
      return created;
    });

    await logAdminAudit(req.admin!.adminId, 'ORDER_CREATE', 'Order', order.id, `为用户新建订单：${clientName} · ${title} (¥${totalAmount})`, req);
    res.status(201).json({ order });
  } catch (err) {
    console.error('Admin create order error:', err);
    res.status(500).json({ error: '新建订单失败' });
  }
});

router.put('/users/:userId/orders/:orderId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const orderId = String(req.params.orderId);
    const existing = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    const b = req.body || {};
    let nextServiceDate = existing.serviceDate;
    let nextEndDate = existing.endDate;
    if (b.serviceDate !== undefined || b.endDate !== undefined) {
      const dateCheck = validateOrderDates(
        b.serviceDate !== undefined ? b.serviceDate : existing.serviceDate,
        b.endDate !== undefined ? b.endDate : existing.endDate
      );
      if (!dateCheck.ok) {
        res.status(400).json({ error: dateCheck.error });
        return;
      }
      nextServiceDate = dateCheck.serviceDate;
      nextEndDate = dateCheck.endDate;
    }

    if (b.clientName !== undefined && !safeShortStr(b.clientName, 60)) {
      res.status(400).json({ error: '客户姓名不能为空' });
      return;
    }
    if (b.title !== undefined && !safeShortStr(b.title, 120)) {
      res.status(400).json({ error: '服务标题不能为空' });
      return;
    }

    const totalAmount = b.totalAmount !== undefined ? safeMoney(b.totalAmount, existing.totalAmount) : existing.totalAmount;
    const depositPaid = b.depositPaid !== undefined ? safeMoney(b.depositPaid, existing.depositPaid) : existing.depositPaid;
    const balanceDue = safeMoney(Math.max(0, totalAmount - depositPaid), 0);
    const nextBasePrice =
      b.totalAmount !== undefined && Math.abs(totalAmount - existing.totalAmount) > 0.005
        ? safeMoney(Math.max(0, totalAmount - (existing.extraTotal || 0) + (existing.discount || 0)), 0)
        : existing.basePrice;

    const requestedStatus =
      typeof b.status === 'string' && ALLOWED_ORDER_STATUSES.has(b.status) ? b.status : undefined;
    let nextStatus = requestedStatus ?? existing.status;
    if (!requestedStatus && existing.status !== 'CANCELLED') {
      if (totalAmount > 0 && balanceDue === 0) nextStatus = 'SETTLED';
      else if (existing.status === 'SETTLED' && balanceDue > 0) nextStatus = depositPaid > 0 ? 'LOCKED' : 'RESERVED';
    }

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.order.update({
        where: { id: orderId },
        data: {
          ...(b.clientName !== undefined ? { clientName: safeShortStr(b.clientName, 60) } : {}),
          ...(b.clientPhone !== undefined ? { clientPhone: safeShortStr(b.clientPhone, 30) || null } : {}),
          ...(b.title !== undefined ? { title: safeShortStr(b.title, 120) } : {}),
          ...(b.serviceType !== undefined ? { serviceType: safeShortStr(b.serviceType, 60) || existing.serviceType } : {}),
          ...(b.serviceDate !== undefined ? { serviceDate: nextServiceDate } : {}),
          ...(b.endDate !== undefined ? { endDate: nextEndDate } : {}),
          ...(b.startTime !== undefined && isValidTimeHm(b.startTime) ? { startTime: String(b.startTime).trim() } : {}),
          ...(b.endTime !== undefined && isValidTimeHm(b.endTime) ? { endTime: String(b.endTime).trim() } : {}),
          ...(b.location !== undefined ? { location: safeShortStr(b.location, 200) } : {}),
          status: nextStatus,
          ...(b.notes !== undefined ? { notes: safeShortStr(b.notes, 2000) } : {}),
          basePrice: nextBasePrice,
          totalAmount,
          depositPaid,
          balanceDue,
        },
      });

      if (b.depositPaid !== undefined) {
        const existingPayments = await tx.paymentRecord.findMany({ where: { orderId } });
        const currentPaidSum = existingPayments.reduce((s, p) => s + p.amount, 0);
        const diff = Number((depositPaid - currentPaidSum).toFixed(2));
        if (depositPaid <= 0 && existingPayments.length > 0) {
          await tx.paymentRecord.deleteMany({ where: { orderId } });
        } else if (diff > 0.009) {
          await tx.paymentRecord.create({
            data: {
              userId,
              orderId,
              type: balanceDue <= 0 ? 'BALANCE' : 'DEPOSIT',
              amount: diff,
              channel: 'WECHAT',
              note: '超管后台调整已收款补差',
            },
          });
        } else if (diff < -0.009) {
          await tx.paymentRecord.deleteMany({ where: { orderId } });
          if (depositPaid > 0) {
            await tx.paymentRecord.create({
              data: {
                userId,
                orderId,
                type: balanceDue <= 0 ? 'BALANCE' : 'DEPOSIT',
                amount: depositPaid,
                channel: 'WECHAT',
                note: '超管后台重设已收款',
              },
            });
          }
        }
      }

      return row;
    });

    await logAdminAudit(req.admin!.adminId, 'ORDER_UPDATE', 'Order', orderId, `修改订单：${updated.clientName} · ${updated.title}`, req);
    res.json({ order: updated });
  } catch (err) {
    console.error('Admin update order error:', err);
    res.status(500).json({ error: '更新订单失败' });
  }
});

router.delete('/users/:userId/orders/:orderId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const orderId = String(req.params.orderId);
    const hard = req.query.hard === 'true';
    const existing = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }

    if (hard) {
      let candidateImgs: string[] = [];
      try {
        const arr = JSON.parse(existing.referenceImages || '[]');
        if (Array.isArray(arr)) candidateImgs = arr.map(String);
      } catch {
        candidateImgs = [];
      }
      await prisma.$transaction([
        prisma.expense.deleteMany({ where: { userId, orderId } }),
        prisma.bookingInquiry.updateMany({ where: { userId, convertedOrderId: orderId }, data: { convertedOrderId: null } }),
        prisma.order.delete({ where: { id: orderId } }),
      ]);
      if (candidateImgs.length > 0) {
        await cleanupOrphanUploadedFiles(candidateImgs);
      }
      await logAdminAudit(req.admin!.adminId, 'ORDER_DELETE_HARD', 'Order', orderId, `永久删除订单：${existing.clientName} · ${existing.title}`, req);
    } else {
      await prisma.order.update({ where: { id: orderId }, data: { deletedAt: new Date() } });
      await logAdminAudit(req.admin!.adminId, 'ORDER_DELETE_SOFT', 'Order', orderId, `移入回收站订单：${existing.clientName} · ${existing.title}`, req);
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete order error:', err);
    res.status(500).json({ error: '删除订单失败' });
  }
});

router.post('/users/:userId/orders/:orderId/restore', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const orderId = String(req.params.orderId);
    const existing = await prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!existing) {
      res.status(404).json({ error: '订单不存在' });
      return;
    }
    await prisma.order.update({ where: { id: orderId }, data: { deletedAt: null } });
    await logAdminAudit(req.admin!.adminId, 'ORDER_RESTORE', 'Order', orderId, `从回收站恢复订单：${existing.clientName} · ${existing.title}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin restore order error:', err);
    res.status(500).json({ error: '恢复订单失败' });
  }
});

// --- Payments CRUD ---
router.post('/users/:userId/payments', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const orderId = String(b.orderId || '').trim();
    const amount = safeMoney(b.amount, 0);
    if (!orderId || !Number.isFinite(Number(b.amount)) || amount <= 0) {
      res.status(400).json({ error: '请选择关联订单并填写有效收款金额' });
      return;
    }
    const order = await prisma.order.findFirst({ where: { id: orderId, userId, deletedAt: null } });
    if (!order) {
      res.status(404).json({ error: '关联订单不存在或已在回收站' });
      return;
    }
    if (order.status === 'CANCELLED') {
      res.status(400).json({ error: '已取消订单不能新增收款流水' });
      return;
    }
    const paidAt = b.paidAt ? dayjs(b.paidAt) : dayjs();
    if (!paidAt.isValid()) {
      res.status(400).json({ error: '收款时间格式无效' });
      return;
    }
    const safeType = ALLOWED_PAYMENT_TYPES.has(String(b.type)) ? String(b.type) : 'DEPOSIT';
    const safeChannel = ALLOWED_PAYMENT_CHANNELS.has(String(b.channel)) ? String(b.channel) : 'WECHAT';

    const payment = await prisma.paymentRecord.create({
      data: {
        userId,
        orderId,
        type: safeType,
        amount,
        channel: safeChannel,
        paidAt: paidAt.toDate(),
        note: safeShortStr(b.note, 200),
      },
    });
    await recalcOrderPayments(orderId);
    await logAdminAudit(req.admin!.adminId, 'PAYMENT_CREATE', 'PaymentRecord', payment.id, `新增收款 ¥${amount}（${order.clientName}）`, req);
    res.status(201).json({ payment });
  } catch (err) {
    console.error('Admin create payment error:', err);
    res.status(500).json({ error: '新增收款记录失败' });
  }
});

router.put('/users/:userId/payments/:paymentId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const paymentId = String(req.params.paymentId);
    const existing = await prisma.paymentRecord.findFirst({ where: { id: paymentId, userId } });
    if (!existing) {
      res.status(404).json({ error: '收款记录不存在' });
      return;
    }

    const b = req.body || {};
    const amount = b.amount !== undefined ? safeMoney(b.amount, 0) : existing.amount;
    if ((b.amount !== undefined && !Number.isFinite(Number(b.amount))) || amount <= 0) {
      res.status(400).json({ error: '收款金额必须大于 0' });
      return;
    }
    const paidAt = b.paidAt ? dayjs(b.paidAt) : null;
    if (paidAt && !paidAt.isValid()) {
      res.status(400).json({ error: '收款时间格式无效' });
      return;
    }

    const updated = await prisma.paymentRecord.update({
      where: { id: paymentId },
      data: {
        amount,
        ...(b.type !== undefined && ALLOWED_PAYMENT_TYPES.has(String(b.type)) ? { type: String(b.type) } : {}),
        ...(b.channel !== undefined && ALLOWED_PAYMENT_CHANNELS.has(String(b.channel)) ? { channel: String(b.channel) } : {}),
        ...(paidAt ? { paidAt: paidAt.toDate() } : {}),
        ...(b.note !== undefined ? { note: safeShortStr(b.note, 200) } : {}),
      },
    });
    await recalcOrderPayments(existing.orderId);
    await logAdminAudit(req.admin!.adminId, 'PAYMENT_UPDATE', 'PaymentRecord', paymentId, `修改收款记录金额为 ¥${amount}`, req);
    res.json({ payment: updated });
  } catch (err) {
    console.error('Admin update payment error:', err);
    res.status(500).json({ error: '修改收款记录失败' });
  }
});

router.delete('/users/:userId/payments/:paymentId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const paymentId = String(req.params.paymentId);
    const existing = await prisma.paymentRecord.findFirst({ where: { id: paymentId, userId } });
    if (!existing) {
      res.status(404).json({ error: '收款记录不存在' });
      return;
    }
    await prisma.paymentRecord.delete({ where: { id: paymentId } });
    await recalcOrderPayments(existing.orderId);
    await logAdminAudit(req.admin!.adminId, 'PAYMENT_DELETE', 'PaymentRecord', paymentId, `删除收款记录 ¥${existing.amount}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete payment error:', err);
    res.status(500).json({ error: '删除收款记录失败' });
  }
});

// --- Expenses CRUD ---
router.post('/users/:userId/expenses', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const amount = safeMoney(b.amount, 0);
    if (!Number.isFinite(Number(b.amount)) || amount <= 0) {
      res.status(400).json({ error: '请填写有效的开支金额' });
      return;
    }
    const incurredAt = b.incurredAt ? dayjs(b.incurredAt) : dayjs();
    if (!incurredAt.isValid()) {
      res.status(400).json({ error: '开支日期格式无效' });
      return;
    }
    const expense = await prisma.expense.create({
      data: {
        userId,
        category: safeShortStr(b.category, 40) || '其他',
        amount,
        incurredAt: incurredAt.toDate(),
        note: safeShortStr(b.note, 500),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'EXPENSE_CREATE', 'Expense', expense.id, `新增开支 ${expense.category} ¥${amount}`, req);
    res.status(201).json({ expense });
  } catch (err) {
    console.error('Admin create expense error:', err);
    res.status(500).json({ error: '新增开支失败' });
  }
});

router.put('/users/:userId/expenses/:expenseId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const expenseId = String(req.params.expenseId);
    const existing = await prisma.expense.findFirst({ where: { id: expenseId, userId } });
    if (!existing) {
      res.status(404).json({ error: '开支记录不存在' });
      return;
    }
    const b = req.body || {};
    const amount = b.amount !== undefined ? safeMoney(b.amount, 0) : existing.amount;
    if ((b.amount !== undefined && !Number.isFinite(Number(b.amount))) || amount <= 0) {
      res.status(400).json({ error: '开支金额必须大于 0' });
      return;
    }
    const incurredAt = b.incurredAt ? dayjs(b.incurredAt) : null;
    if (incurredAt && !incurredAt.isValid()) {
      res.status(400).json({ error: '开支日期格式无效' });
      return;
    }
    const updated = await prisma.expense.update({
      where: { id: expenseId },
      data: {
        amount,
        ...(b.category !== undefined ? { category: safeShortStr(b.category, 40) || existing.category } : {}),
        ...(incurredAt ? { incurredAt: incurredAt.toDate() } : {}),
        ...(b.note !== undefined ? { note: safeShortStr(b.note, 500) } : {}),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'EXPENSE_UPDATE', 'Expense', expenseId, `修改开支为 ${updated.category} ¥${amount}`, req);
    res.json({ expense: updated });
  } catch (err) {
    console.error('Admin update expense error:', err);
    res.status(500).json({ error: '修改开支失败' });
  }
});

router.delete('/users/:userId/expenses/:expenseId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const expenseId = String(req.params.expenseId);
    const existing = await prisma.expense.findFirst({ where: { id: expenseId, userId } });
    if (!existing) {
      res.status(404).json({ error: '开支记录不存在' });
      return;
    }
    await prisma.$transaction(async (tx) => {
      await tx.expense.delete({ where: { id: expenseId } });
      if (existing.orderId && existing.category === '助理费用') {
        const remaining = await tx.expense.count({
          where: { userId, orderId: existing.orderId, category: '助理费用' },
        });
        if (remaining === 0) {
          await tx.order.updateMany({
            where: { id: existing.orderId, userId },
            data: { assistantPaid: false },
          });
        }
      }
    });
    await logAdminAudit(req.admin!.adminId, 'EXPENSE_DELETE', 'Expense', expenseId, `删除开支 ${existing.category} ¥${existing.amount}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete expense error:', err);
    res.status(500).json({ error: '删除开支失败' });
  }
});

// --- Clients CRUD ---
router.post('/users/:userId/clients', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const name = String(b.name || '').trim();
    if (!name) {
      res.status(400).json({ error: '请填写客户姓名' });
      return;
    }
    const client = await prisma.client.create({
      data: {
        userId,
        name,
        phone: b.phone ? String(b.phone).trim() : null,
        wechat: b.wechat ? String(b.wechat).trim() : null,
        source: b.source ? String(b.source).trim() : null,
        skinType: b.skinType ? String(b.skinType).trim() : null,
        allergyNote: b.allergyNote ? String(b.allergyNote).trim() : null,
        hairNote: b.hairNote ? String(b.hairNote).trim() : null,
      },
    });
    await logAdminAudit(req.admin!.adminId, 'CLIENT_CREATE', 'Client', client.id, `新增客户：${name}`, req);
    res.status(201).json({ client });
  } catch (err) {
    console.error('Admin create client error:', err);
    res.status(500).json({ error: '新增客户失败' });
  }
});

router.put('/users/:userId/clients/:clientId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const clientId = String(req.params.clientId);
    const existing = await prisma.client.findFirst({ where: { id: clientId, userId } });
    if (!existing) {
      res.status(404).json({ error: '客户不存在' });
      return;
    }
    const b = req.body || {};
    const updated = await prisma.client.update({
      where: { id: clientId },
      data: {
        ...(b.name !== undefined ? { name: String(b.name).trim() } : {}),
        ...(b.phone !== undefined ? { phone: b.phone ? String(b.phone).trim() : null } : {}),
        ...(b.wechat !== undefined ? { wechat: b.wechat ? String(b.wechat).trim() : null } : {}),
        ...(b.source !== undefined ? { source: b.source ? String(b.source).trim() : null } : {}),
        ...(b.skinType !== undefined ? { skinType: b.skinType ? String(b.skinType).trim() : null } : {}),
        ...(b.allergyNote !== undefined ? { allergyNote: b.allergyNote ? String(b.allergyNote).trim() : null } : {}),
        ...(b.hairNote !== undefined ? { hairNote: b.hairNote ? String(b.hairNote).trim() : null } : {}),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'CLIENT_UPDATE', 'Client', clientId, `修改客户：${updated.name}`, req);
    res.json({ client: updated });
  } catch (err) {
    console.error('Admin update client error:', err);
    res.status(500).json({ error: '修改客户失败' });
  }
});

router.delete('/users/:userId/clients/:clientId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const clientId = String(req.params.clientId);
    const existing = await prisma.client.findFirst({ where: { id: clientId, userId } });
    if (!existing) {
      res.status(404).json({ error: '客户不存在' });
      return;
    }
    await prisma.client.delete({ where: { id: clientId } });
    await logAdminAudit(req.admin!.adminId, 'CLIENT_DELETE', 'Client', clientId, `删除客户：${existing.name}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete client error:', err);
    res.status(500).json({ error: '删除客户失败' });
  }
});

// --- Packages CRUD ---
router.post('/users/:userId/packages', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const name = String(b.name || '').trim();
    const price = Number(b.price);
    if (!name || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: '请填写套餐名称与有效价格' });
      return;
    }
    const pkg = await prisma.packageTemplate.create({
      data: {
        userId,
        name,
        category: String(b.category || 'MAIN'),
        price,
        defaultDurationMin: Math.max(0, Number(b.defaultDurationMin) || 360),
        description: String(b.description || '').trim(),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'PACKAGE_CREATE', 'PackageTemplate', pkg.id, `新增套餐：${name} (¥${price})`, req);
    res.status(201).json({ package: pkg });
  } catch (err) {
    console.error('Admin create package error:', err);
    res.status(500).json({ error: '新增套餐失败' });
  }
});

router.put('/users/:userId/packages/:packageId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const packageId = String(req.params.packageId);
    const existing = await prisma.packageTemplate.findFirst({ where: { id: packageId, userId } });
    if (!existing) {
      res.status(404).json({ error: '套餐不存在' });
      return;
    }
    const b = req.body || {};
    const updated = await prisma.packageTemplate.update({
      where: { id: packageId },
      data: {
        ...(b.name !== undefined ? { name: String(b.name).trim() } : {}),
        ...(b.category !== undefined ? { category: String(b.category) } : {}),
        ...(b.price !== undefined ? { price: Math.max(0, Number(b.price) || 0) } : {}),
        ...(b.defaultDurationMin !== undefined ? { defaultDurationMin: Math.max(0, Number(b.defaultDurationMin) || 0) } : {}),
        ...(b.description !== undefined ? { description: String(b.description).trim() } : {}),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'PACKAGE_UPDATE', 'PackageTemplate', packageId, `修改套餐：${updated.name}`, req);
    res.json({ package: updated });
  } catch (err) {
    console.error('Admin update package error:', err);
    res.status(500).json({ error: '修改套餐失败' });
  }
});

router.delete('/users/:userId/packages/:packageId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const packageId = String(req.params.packageId);
    const existing = await prisma.packageTemplate.findFirst({ where: { id: packageId, userId } });
    if (!existing) {
      res.status(404).json({ error: '套餐不存在' });
      return;
    }
    await prisma.packageTemplate.delete({ where: { id: packageId } });
    await logAdminAudit(req.admin!.adminId, 'PACKAGE_DELETE', 'PackageTemplate', packageId, `删除套餐：${existing.name}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete package error:', err);
    res.status(500).json({ error: '删除套餐失败' });
  }
});

// --- Reminders CRUD ---
router.post('/users/:userId/reminders', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const b = req.body || {};
    const title = safeShortStr(b.title, 100);
    if (!title || !isValidYmd(b.solarDate)) {
      res.status(400).json({ error: '请填写提醒标题和有效日期（YYYY-MM-DD）' });
      return;
    }
    const reminder = await prisma.calendarReminder.create({
      data: {
        userId,
        type: ['TASK', 'BIRTHDAY', 'ANNIVERSARY'].includes(String(b.type)) ? String(b.type) : 'TASK',
        title,
        calendarType: b.calendarType === 'LUNAR' ? 'LUNAR' : 'SOLAR',
        solarDate: b.solarDate.trim(),
        repeatType: ['NONE', 'MONTHLY', 'YEARLY'].includes(String(b.repeatType)) ? String(b.repeatType) : 'NONE',
        remindTime: b.remindTime && isValidTimeHm(b.remindTime) ? b.remindTime.trim() : null,
        note: safeShortStr(b.note, 500),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'REMINDER_CREATE', 'CalendarReminder', reminder.id, `新增提醒：${title}`, req);
    res.status(201).json({ reminder });
  } catch (err) {
    console.error('Admin create reminder error:', err);
    res.status(500).json({ error: '新增提醒失败' });
  }
});

router.put('/users/:userId/reminders/:reminderId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const reminderId = String(req.params.reminderId);
    const existing = await prisma.calendarReminder.findFirst({ where: { id: reminderId, userId } });
    if (!existing) {
      res.status(404).json({ error: '提醒不存在' });
      return;
    }
    const b = req.body || {};
    if (b.solarDate !== undefined && !isValidYmd(b.solarDate)) {
      res.status(400).json({ error: '请填写有效日期（YYYY-MM-DD）' });
      return;
    }
    const cleanTitle = b.title !== undefined ? safeShortStr(b.title, 100) : undefined;
    if (cleanTitle !== undefined && !cleanTitle) {
      res.status(400).json({ error: '提醒标题不能为空' });
      return;
    }
    const updated = await prisma.calendarReminder.update({
      where: { id: reminderId },
      data: {
        ...(cleanTitle !== undefined ? { title: cleanTitle } : {}),
        ...(b.type !== undefined && ['TASK', 'BIRTHDAY', 'ANNIVERSARY'].includes(String(b.type)) ? { type: String(b.type) } : {}),
        ...(b.calendarType !== undefined ? { calendarType: b.calendarType === 'LUNAR' ? 'LUNAR' : 'SOLAR' } : {}),
        ...(b.solarDate !== undefined ? { solarDate: String(b.solarDate).trim() } : {}),
        ...(b.repeatType !== undefined && ['NONE', 'MONTHLY', 'YEARLY'].includes(String(b.repeatType)) ? { repeatType: String(b.repeatType) } : {}),
        ...(b.remindTime !== undefined ? { remindTime: b.remindTime && isValidTimeHm(b.remindTime) ? b.remindTime.trim() : null } : {}),
        ...(b.note !== undefined ? { note: safeShortStr(b.note, 500) } : {}),
      },
    });
    await logAdminAudit(req.admin!.adminId, 'REMINDER_UPDATE', 'CalendarReminder', reminderId, `修改提醒：${updated.title}`, req);
    res.json({ reminder: updated });
  } catch (err) {
    console.error('Admin update reminder error:', err);
    res.status(500).json({ error: '修改提醒失败' });
  }
});

router.delete('/users/:userId/reminders/:reminderId', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.params.userId);
    const reminderId = String(req.params.reminderId);
    const existing = await prisma.calendarReminder.findFirst({ where: { id: reminderId, userId } });
    if (!existing) {
      res.status(404).json({ error: '提醒不存在' });
      return;
    }
    await prisma.calendarReminder.delete({ where: { id: reminderId } });
    await logAdminAudit(req.admin!.adminId, 'REMINDER_DELETE', 'CalendarReminder', reminderId, `删除提醒：${existing.title}`, req);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete reminder error:', err);
    res.status(500).json({ error: '删除提醒失败' });
  }
});

// ============================================================
// 9. Ops, Security Events, Device Labels, Backup & Consistency Diagnostics
// ============================================================

router.post('/revoke-admin-sessions', async (req: AdminRequest, res: Response) => {
  try {
    const updated = await prisma.adminAccount.update({
      where: { id: req.admin!.adminId },
      data: { tokenVersion: { increment: 1 } },
    });
    const freshToken = signAdminToken({
      adminId: updated.id,
      username: updated.username,
      scope: 'FULL',
      tokenVersion: updated.tokenVersion,
    });
    await logAdminAudit(updated.id, 'ADMIN_REVOKE_SESSIONS', 'AdminAccount', updated.id, '吊销所有其他超管登录凭证', req);
    await logSecurityEvent({
      scope: 'ADMIN_LOGIN',
      account: updated.username,
      eventType: 'ADMIN_TOKEN_REVOKED',
      ip: getClientIp(req),
      detail: `管理员手动吊销旧会话（tokenVersion -> ${updated.tokenVersion}）`,
    });
    res.json({ success: true, token: freshToken });
  } catch (err) {
    console.error('Revoke admin sessions error:', err);
    res.status(500).json({ error: '吊销超管会话失败' });
  }
});

router.patch('/sessions/:id/label', async (req: AdminRequest, res: Response) => {
  try {
    const sessionId = String(req.params.id);
    const label = String(req.body?.label ?? '').trim().slice(0, 32);
    const existing = await prisma.userSession.findUnique({ where: { id: sessionId } });
    if (!existing) {
      res.status(404).json({ error: '设备会话不存在' });
      return;
    }
    await prisma.userSession.updateMany({
      where: existing.deviceId
        ? { userId: existing.userId, deviceId: existing.deviceId }
        : { id: existing.id },
      data: { deviceLabel: label },
    });
    await logAdminAudit(req.admin!.adminId, 'SESSION_LABEL', 'UserSession', sessionId, `设置设备备注：${label || '(清除)'}`, req);
    res.json({ success: true, deviceLabel: label });
  } catch (err) {
    console.error('Admin label session error:', err);
    res.status(500).json({ error: '更新设备备注失败' });
  }
});

router.get('/security-events', async (req: AdminRequest, res: Response) => {
  try {
    const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));
    const events = await prisma.securityEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ events });
  } catch (err) {
    console.error('Admin security events error:', err);
    res.status(500).json({ error: '获取安全风控日志失败' });
  }
});

router.get('/backup', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const userWhere = userId ? { id: userId } : undefined;
    const relWhere = userId ? { userId } : undefined;

    const [users, clients, orders, payments, expenses, packages, reminders, blockedDates, inquiries] = await Promise.all([
      prisma.user.findMany({
        where: userWhere,
        select: {
          id: true,
          username: true,
          phone: true,
          studioName: true,
          bio: true,
          monthlyTarget: true,
          allowBookingInquiry: true,
          disabled: true,
          createdAt: true,
        },
      }),
      prisma.client.findMany({ where: relWhere }),
      prisma.order.findMany({ where: relWhere, include: { extraItems: true } }),
      prisma.paymentRecord.findMany({ where: relWhere }),
      prisma.expense.findMany({ where: relWhere }),
      prisma.packageTemplate.findMany({ where: relWhere }),
      prisma.calendarReminder.findMany({ where: relWhere }),
      prisma.blockedDate.findMany({ where: relWhere }),
      prisma.bookingInquiry.findMany({ where: relWhere }),
    ]);

    const snapshot = {
      exportedAt: new Date().toISOString(),
      scope: userId ? `user:${userId}` : 'global',
      version: '1.0',
      counts: {
        users: users.length,
        clients: clients.length,
        orders: orders.length,
        payments: payments.length,
        expenses: expenses.length,
        packages: packages.length,
        reminders: reminders.length,
        inquiries: inquiries.length,
      },
      data: { users, clients, orders, payments, expenses, packages, reminders, blockedDates, inquiries },
    };

    await logAdminAudit(
      req.admin!.adminId,
      'DATA_BACKUP',
      userId ? 'User' : 'System',
      userId || 'global',
      `导出${userId ? '单账号' : '全库'} JSON 数据备份（订单 ${orders.length} 条）`,
      req
    );

    const safeFileTag = userId ? userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'user' : 'all';
    const filename = `qingji-backup-${safeFileTag}-${dayjs().format('YYYYMMDD-HHmm')}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(JSON.stringify(snapshot, null, 2));
  } catch (err) {
    console.error('Admin backup error:', err);
    res.status(500).json({ error: '导出数据备份失败' });
  }
});

router.get('/diagnostics', async (_req: AdminRequest, res: Response) => {
  try {
    const now = new Date();
    const [files, refs, expiredSessionsCount, orphanClientsCount, activeOrders] = await Promise.all([
      prisma.uploadedFile.findMany({ select: { id: true, filename: true, size: true } }),
      getReferencedFilenames(),
      prisma.userSession.count({ where: { expiresAt: { lte: now } } }),
      prisma.client.count({ where: { orders: { none: {} } } }),
      prisma.order.findMany({
        where: { deletedAt: null, status: { not: 'CANCELLED' } },
        select: { id: true, clientName: true, title: true, depositPaid: true, payments: { select: { amount: true } } },
      }),
    ]);

    const orphanFiles = files.filter((f) => !refs.has(f.filename));
    const orphanBytes = orphanFiles.reduce((s, f) => s + f.size, 0);

    const paymentMismatches = activeOrders
      .map((o) => {
        const paySum = Number(o.payments.reduce((s, p) => s + p.amount, 0).toFixed(2));
        const delta = Number((o.depositPaid - paySum).toFixed(2));
        return { id: o.id, clientName: o.clientName, title: o.title, depositPaid: o.depositPaid, paySum, delta };
      })
      .filter((x) => Math.abs(x.delta) > 0.01);

    res.json({
      orphanFilesCount: orphanFiles.length,
      orphanFilesBytes: orphanBytes,
      expiredSessionsCount,
      orphanClientsCount,
      paymentMismatchesCount: paymentMismatches.length,
      paymentMismatches: paymentMismatches.slice(0, 20),
    });
  } catch (err) {
    console.error('Admin diagnostics error:', err);
    res.status(500).json({ error: '运行数据体检失败' });
  }
});

router.post('/diagnostics/fix', async (req: AdminRequest, res: Response) => {
  try {
    const target = String(req.body?.target || 'all');
    const summary: Record<string, number> = {};

    if (target === 'all' || target === 'expiredSessions') {
      const del = await prisma.userSession.deleteMany({ where: { expiresAt: { lte: new Date() } } });
      summary.expiredSessionsCleaned = del.count;
    }

    if (target === 'all' || target === 'orphanClients') {
      const del = await prisma.client.deleteMany({ where: { orders: { none: {} } } });
      summary.orphanClientsCleaned = del.count;
    }

    if (target === 'all' || target === 'orphanFiles') {
      const [files, refs] = await Promise.all([
        prisma.uploadedFile.findMany({ select: { id: true, filename: true } }),
        getReferencedFilenames(),
      ]);
      const orphanIds = files.filter((f) => !refs.has(f.filename)).map((f) => f.id);
      if (orphanIds.length > 0) {
        const del = await prisma.uploadedFile.deleteMany({ where: { id: { in: orphanIds } } });
        summary.orphanFilesCleaned = del.count;
      } else {
        summary.orphanFilesCleaned = 0;
      }
    }

    if (target === 'all' || target === 'paymentMismatches') {
      const orders = await prisma.order.findMany({
        where: { deletedAt: null, status: { not: 'CANCELLED' } },
        select: { id: true, userId: true, depositPaid: true, balanceDue: true, payments: { select: { amount: true } } },
      });
      let fixed = 0;
      for (const o of orders) {
        const paySum = Number(o.payments.reduce((s, p) => s + p.amount, 0).toFixed(2));
        const diff = Number((o.depositPaid - paySum).toFixed(2));
        if (diff > 0.01) {
          await prisma.paymentRecord.create({
            data: {
              userId: o.userId,
              orderId: o.id,
              type: o.balanceDue <= 0 ? 'BALANCE' : 'DEPOSIT',
              amount: diff,
              channel: 'WECHAT',
              note: '数据体检自动补齐流水',
            },
          });
          fixed += 1;
        } else if (diff < -0.01) {
          await recalcOrderPayments(o.id);
          fixed += 1;
        }
      }
      summary.paymentMismatchesFixed = fixed;
    }

    await logAdminAudit(
      req.admin!.adminId,
      'DIAGNOSTICS_FIX',
      'System',
      target,
      `执行数据体检修复（${JSON.stringify(summary)}）`,
      req
    );
    res.json({ success: true, summary });
  } catch (err) {
    console.error('Admin diagnostics fix error:', err);
    res.status(500).json({ error: '执行自动修复失败' });
  }
});

export default router;
