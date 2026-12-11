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
import { getSystemConfig, updateSystemConfig } from '../lib/systemConfig';

const router = Router();

// Strict rate limit for super admin login
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '超管登录尝试过于频繁，请 15 分钟后再试' },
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
  const raw = String(v ?? '');
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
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
    const remainMin = checkAdminLock(lockKey);
    if (remainMin > 0) {
      res.status(429).json({ error: `连续密码错误过多，管理员登录已锁定，请 ${remainMin} 分钟后再试` });
      return;
    }

    const admin = await prisma.adminAccount.findUnique({ where: { username } });
    if (!admin || !(await compareAdminPassword(password, admin.passwordHash))) {
      recordAdminFailed(lockKey);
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
});

router.post('/change-password', requireAdminAuth({ allowPwdChangeOnly: true }), async (req: AdminRequest, res: Response) => {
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
      data: { passwordHash, mustChangePassword: false },
    });

    const token = signAdminToken({
      adminId: updated.id,
      username: updated.username,
      scope: 'FULL',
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
  await logAdminAudit(req.admin!.adminId, 'ADMIN_LOGOUT', 'AdminAccount', req.admin!.adminId, '退出超管后台', req);
  res.json({ success: true });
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
      activeSessionsCount,
      orders,
      payments,
      expenses,
      clientsCount,
      packagesCount,
      remindersCount,
      uploadAgg,
      recentAuditLogs,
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
      prisma.userSession.count({ where: { expiresAt: { gt: now } } }),
      prisma.order.findMany({
        select: {
          id: true,
          userId: true,
          status: true,
          totalAmount: true,
          depositPaid: true,
          balanceDue: true,
          deletedAt: true,
          createdAt: true,
        },
      }),
      prisma.paymentRecord.findMany({
        select: {
          id: true,
          userId: true,
          amount: true,
          paidAt: true,
        },
      }),
      prisma.expense.findMany({
        select: {
          id: true,
          userId: true,
          amount: true,
          incurredAt: true,
        },
      }),
      prisma.client.count(),
      prisma.packageTemplate.count(),
      prisma.calendarReminder.count({ where: { deletedAt: null } }),
      prisma.uploadedFile.aggregate({ _count: { id: true }, _sum: { size: true } }),
      prisma.adminAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);

    const activeSessionsByUser = await prisma.userSession.groupBy({
      by: ['userId'],
      where: { expiresAt: { gt: now } },
      _count: { id: true },
    });
    const sessionCountMap = new Map(activeSessionsByUser.map((s) => [s.userId, s._count.id]));

    const uploadsByUser = await prisma.uploadedFile.groupBy({
      by: ['userId'],
      _count: { id: true },
      _sum: { size: true },
    });
    const uploadMap = new Map(
      uploadsByUser.map((u) => [u.userId || '', { count: u._count.id, bytes: u._sum.size || 0 }])
    );

    // Global totals (exclude deleted and cancelled from revenue)
    let totalOrders = 0;
    let deletedOrders = 0;
    let totalRevenue = 0;
    let totalReceived = 0;
    let totalBalanceDue = 0;

    const userStats = new Map<
      string,
      { orders: number; revenue: number; received: number; balanceDue: number; expenses: number }
    >();
    const ensureUserStat = (uid: string) => {
      let s = userStats.get(uid);
      if (!s) {
        s = { orders: 0, revenue: 0, received: 0, balanceDue: 0, expenses: 0 };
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
        totalRevenue += o.totalAmount;
        totalReceived += o.depositPaid;
        totalBalanceDue += Math.max(0, o.balanceDue);
        st.revenue += o.totalAmount;
        st.received += o.depositPaid;
        st.balanceDue += Math.max(0, o.balanceDue);
      }
    }

    let totalExpenses = 0;
    for (const e of expenses) {
      totalExpenses += e.amount;
      ensureUserStat(e.userId).expenses += e.amount;
    }

    // 30-day trend
    const trendMap = new Map<string, { date: string; orders: number; income: number; expense: number }>();
    for (let i = 0; i < 30; i++) {
      const d = dayjs(thirtyDaysAgo).add(i, 'day').format('YYYY-MM-DD');
      trendMap.set(d, { date: d, orders: 0, income: 0, expense: 0 });
    }
    for (const o of orders) {
      if (o.deletedAt || o.createdAt < thirtyDaysAgo) continue;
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
        const st = userStats.get(u.id) || { orders: 0, revenue: 0, received: 0, balanceDue: 0, expenses: 0 };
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
          netProfit: Number((st.received - st.expenses).toFixed(2)),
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
        netProfit: Number((totalReceived - totalExpenses).toFixed(2)),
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

    const users = await prisma.user.findMany({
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
    });

    const [orders, expenses, activeSessions, uploads] = await Promise.all([
      prisma.order.findMany({
        select: { userId: true, status: true, totalAmount: true, depositPaid: true, balanceDue: true, deletedAt: true },
      }),
      prisma.expense.groupBy({ by: ['userId'], _sum: { amount: true } }),
      prisma.userSession.groupBy({
        by: ['userId'],
        where: { expiresAt: { gt: now } },
        _count: { id: true },
        _max: { lastActiveAt: true },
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
    const sessionMap = new Map(
      activeSessions.map((s) => [s.userId, { count: s._count.id, lastActiveAt: s._max.lastActiveAt }])
    );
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
        where: { userId },
        orderBy: { paidAt: 'desc' },
        include: {
          order: { select: { id: true, title: true, clientName: true, serviceDate: true } },
        },
      }),
      prisma.expense.findMany({
        where: { userId },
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
        select: { id: true, deviceInfo: true, ip: true, lastActiveAt: true, createdAt: true, expiresAt: true },
      }),
      prisma.uploadedFile.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { id: true, filename: true, mimeType: true, size: true, createdAt: true },
      }),
    ]);

    const activeOrders = orders.filter((o) => !o.deletedAt);
    const validOrders = activeOrders.filter((o) => o.status !== 'CANCELLED');
    const revenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const received = validOrders.reduce((s, o) => s + o.depositPaid, 0);
    const balanceDue = validOrders.reduce((s, o) => s + Math.max(0, o.balanceDue), 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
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
        netProfit: Number((received - totalExpenses).toFixed(2)),
        clientsCount: clients.length,
        packagesCount: packages.length,
        remindersCount: reminders.filter((r) => !r.deletedAt).length,
        activeSessionsCount: sessions.length,
        uploadsCount: uploads.length,
        uploadsBytes,
      },
      orders,
      payments,
      expenses,
      clients,
      packages,
      reminders,
      sessions,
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

    await prisma.uploadedFile.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });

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
        deviceInfo: true,
        ip: true,
        lastActiveAt: true,
        createdAt: true,
        expiresAt: true,
        user: {
          select: { id: true, username: true, studioName: true, disabled: true },
        },
      },
    });

    const filtered = q
      ? sessions.filter((s) => {
          const hay = `${s.user.username} ${s.user.studioName} ${s.deviceInfo} ${s.ip}`.toLowerCase();
          return hay.includes(q);
        })
      : sessions;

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

    await prisma.userSession.delete({ where: { id: sessionId } });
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
    const del = await prisma.userSession.deleteMany({});
    await logAdminAudit(
      req.admin!.adminId,
      'SESSION_REVOKE_ALL',
      'UserSession',
      '*',
      `执行全局紧急下线，清除全部 ${del.count} 个用户登录会话`,
      req
    );
    res.json({ success: true, count: del.count });
  } catch (err) {
    console.error('Admin revoke all sessions error:', err);
    res.status(500).json({ error: '全局下线失败' });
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
    const q = String(req.query.q || '').trim().toLowerCase();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 200));

    const orders = await prisma.order.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      orderBy: [{ serviceDate: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      include: {
        user: { select: { id: true, username: true, studioName: true } },
        _count: { select: { payments: true, extraItems: true } },
      },
    });

    const filtered = q
      ? orders.filter((o) => {
          const hay = `${o.title} ${o.clientName} ${o.clientPhone || ''} ${o.location} ${o.user.username} ${o.user.studioName}`.toLowerCase();
          return hay.includes(q);
        })
      : orders;

    const valid = filtered.filter((o) => !o.deletedAt && o.status !== 'CANCELLED');
    const summary = {
      count: filtered.length,
      totalAmount: Number(valid.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
      depositPaid: Number(valid.reduce((s, o) => s + o.depositPaid, 0).toFixed(2)),
      balanceDue: Number(valid.reduce((s, o) => s + Math.max(0, o.balanceDue), 0).toFixed(2)),
    };

    res.json({ orders: filtered, summary });
  } catch (err) {
    console.error('Admin global orders error:', err);
    res.status(500).json({ error: '获取全局订单失败' });
  }
});

router.get('/expenses', async (req: AdminRequest, res: Response) => {
  try {
    const userId = String(req.query.userId || '').trim();
    const category = String(req.query.category || '').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 200));

    const expenses = await prisma.expense.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(category && category !== 'ALL' ? { category } : {}),
      },
      orderBy: { incurredAt: 'desc' },
      take: limit,
      include: {
        user: { select: { id: true, username: true, studioName: true } },
        order: { select: { id: true, title: true, clientName: true } },
      },
    });

    const filtered = q
      ? expenses.filter((e) => {
          const hay = `${e.category} ${e.note} ${e.user.username} ${e.user.studioName} ${e.order?.title || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : expenses;

    const totalAmount = Number(filtered.reduce((s, e) => s + e.amount, 0).toFixed(2));
    res.json({ expenses: filtered, summary: { count: filtered.length, totalAmount } });
  } catch (err) {
    console.error('Admin global expenses error:', err);
    res.status(500).json({ error: '获取全局开支失败' });
  }
});

router.get('/export', async (req: AdminRequest, res: Response) => {
  try {
    const type = String(req.query.type || 'orders');
    const userId = String(req.query.userId || '').trim();

    if (type === 'expenses') {
      const expenses = await prisma.expense.findMany({
        where: userId ? { userId } : undefined,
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
    const [files, refs] = await Promise.all([
      prisma.uploadedFile.findMany({ select: { id: true, filename: true, size: true } }),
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
      '*',
      `清理 ${del.count} 个孤儿图片，释放 ${(freedBytes / 1024 / 1024).toFixed(2)} MB`,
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

router.get('/config', async (_req: AdminRequest, res: Response) => {
  const config = await getSystemConfig();
  res.json({ config });
});

router.put('/config', async (req: AdminRequest, res: Response) => {
  try {
    const { allowPublicRegister, registerInviteCode, maxUploadMbPerUser, maxUploadFilesPerUser } = req.body || {};
    const updated = await updateSystemConfig({
      ...(typeof allowPublicRegister === 'boolean' ? { allowPublicRegister } : {}),
      ...(typeof registerInviteCode === 'string' ? { registerInviteCode } : {}),
      ...(typeof maxUploadMbPerUser === 'number' ? { maxUploadMbPerUser } : {}),
      ...(typeof maxUploadFilesPerUser === 'number' ? { maxUploadFilesPerUser } : {}),
    });

    await logAdminAudit(
      req.admin!.adminId,
      'CONFIG_UPDATE',
      'SystemConfig',
      'global',
      `更新系统配置：公开注册=${updated.allowPublicRegister ? '开启' : '关闭'}，单账号配额=${updated.maxUploadMbPerUser}MB/${updated.maxUploadFilesPerUser}张`,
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

export default router;
