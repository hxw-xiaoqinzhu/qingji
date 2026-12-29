import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import dayjs from 'dayjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { getSystemConfig, isValidAppTheme, normalizeAppTheme } from '../lib/systemConfig';
import { resolveIpLocation } from '../lib/ipGeo';
import { checkPersistentLock, logSecurityEvent, recordPersistentFailure } from '../lib/securityLock';
import { cleanupOrphanUploadedFiles } from '../lib/uploadCleanup';
import { safeClientIp, sanitizeAvatarUrl, timingSafeStringEqual } from '../lib/securityUtils';

const DUMMY_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
import {
  AuthRequest,
  comparePassword,
  generateStrongToken,
  hashPassword,
  hashToken,
  parseDeviceInfo,
  requireAuth,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../lib/auth';

const router = Router();

// Strict rate limiting on auth endpoints to block AI/automated credential stuffing & spam signups
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '登录尝试过于频繁，请 15 分钟后再试' },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '注册请求过于频繁，请稍后再试' },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '刷新请求过于频繁，请稍后再试' },
});

const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: '密码修改操作过于频繁，请 15 分钟后再试' },
});

// Per-account brute-force lockout (6 consecutive wrong passwords -> 15 min lock)
const failedLogins = new Map<string, { count: number; lockUntil: number }>();
const MAX_FAILED_ATTEMPTS = 6;
const LOCKOUT_MS = 15 * 60 * 1000;

function checkAccountLock(key: string): number {
  const entry = failedLogins.get(key);
  if (!entry) return 0;
  if (entry.lockUntil > Date.now()) {
    return Math.ceil((entry.lockUntil - Date.now()) / 60000);
  }
  if (entry.lockUntil && entry.lockUntil <= Date.now()) {
    failedLogins.delete(key);
  }
  return 0;
}

function recordFailedLogin(key: string) {
  if (failedLogins.size >= 5000 && !failedLogins.has(key)) {
    const firstKey = failedLogins.keys().next().value;
    if (firstKey) failedLogins.delete(firstKey);
  }
  const cur = failedLogins.get(key) || { count: 0, lockUntil: 0 };
  cur.count += 1;
  if (cur.count >= MAX_FAILED_ATTEMPTS) {
    cur.lockUntil = Date.now() + LOCKOUT_MS;
    cur.count = 0;
  }
  failedLogins.set(key, cur);
}

function clearFailedLogin(key: string) {
  failedLogins.delete(key);
}

async function ensurePrivateTokens(user: any) {
  const patch: Record<string, string> = {};
  if (!user.calendarToken) patch.calendarToken = generateStrongToken(24);
  if (!user.shortcutToken) patch.shortcutToken = generateStrongToken(24);
  if (Object.keys(patch).length === 0) return user;
  return prisma.user.update({
    where: { id: user.id },
    data: patch,
  });
}

const registerSchema = z.object({
  username: z.string().min(2, '用户名至少2位').max(32),
  password: z.string().min(6, '密码至少6位').max(64),
  studioName: z.string().min(1).max(50).optional(),
  phone: z.string().max(20).optional().nullable(),
});

const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名或手机号'),
  password: z.string().min(1, '请输入密码'),
});

function sanitizeUser(user: any) {
  return {
    id: user.id,
    username: user.username,
    phone: user.phone,
    studioName: user.studioName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    monthlyTarget: user.monthlyTarget,
    noticeTemplate: user.noticeTemplate,
    checklistTemplate: (() => {
      try {
        return JSON.parse(user.checklistTemplate || '[]');
      } catch {
        return [];
      }
    })(),
    scriptTemplates: (() => {
      try {
        const parsed = JSON.parse(user.scriptTemplatesJson || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    })(),
    shareToken: user.shareToken,
    calendarToken: user.calendarToken || null,
    shortcutToken: user.shortcutToken || null,
    allowBookingInquiry: user.allowBookingInquiry !== false,
    theme: normalizeAppTheme(user.theme),
    snowEnabled: user.snowEnabled !== false,
    createdAt: user.createdAt,
  };
}

function readDeviceId(req: Request): string | null {
  const raw = String(req.headers['x-device-id'] || '').trim();
  if (!raw) return null;
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return clean.length >= 6 ? clean : null;
}

function readDeviceName(req: Request): string {
  const raw = req.headers['x-device-name'];
  if (typeof raw === 'string' && raw.trim()) {
    try {
      return decodeURIComponent(raw).trim().slice(0, 80);
    } catch {
      return raw.trim().slice(0, 80);
    }
  }
  return parseDeviceInfo(req.headers['user-agent']);
}

async function createSessionTokens(userId: string, req: Request) {
  const expiresAt = dayjs().add(30, 'day').toDate();
  const deviceId = readDeviceId(req);
  const deviceInfo = readDeviceName(req);
  const ip = safeClientIp(req);

  // Single lookup for prior device session (detects new device AND preserves custom deviceLabel)
  const existingDeviceSessions = deviceId
    ? await prisma.userSession.findMany({
        where: { userId, deviceId },
        select: { id: true, deviceLabel: true, ip: true, ipLocation: true },
        orderBy: { lastActiveAt: 'desc' },
        take: 5,
      })
    : [];

  const isBrandNewDevice = Boolean(deviceId && existingDeviceSessions.length === 0);
  const preservedLabel = existingDeviceSessions.find((s) => s.deviceLabel)?.deviceLabel || '';
  const cachedSameIpLoc = existingDeviceSessions.find((s) => s.ip === ip && s.ipLocation)?.ipLocation || '';

  // Clean up expired sessions AND any prior session for the same Device ID (fallback to same IP for legacy clients)
  await prisma.userSession.deleteMany({
    where: {
      userId,
      OR: [
        { expiresAt: { lte: new Date() } },
        deviceId ? { deviceId } : { ip },
      ],
    },
  });

  // Pre-generate session ID so access/refresh tokens and hash persist in a SINGLE insert
  const sessionId = crypto.randomUUID();
  const payload = { userId, sessionId };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.userSession.create({
    data: {
      id: sessionId,
      userId,
      refreshTokenHash: hashToken(refreshToken),
      deviceId,
      deviceInfo,
      deviceLabel: preservedLabel,
      ip,
      ipLocation: cachedSameIpLoc,
      expiresAt,
    },
  });

  // Resolve GeoIP & new-device telemetry asynchronously so login never stalls up to 2.5s
  void (async () => {
    try {
      const ipLocation = cachedSameIpLoc || (await resolveIpLocation(ip));
      if (ipLocation && ipLocation !== cachedSameIpLoc) {
        await prisma.userSession.updateMany({
          where: { id: sessionId, userId },
          data: { ipLocation },
        });
      }
      if (isBrandNewDevice) {
        const userRec = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
        await logSecurityEvent({
          scope: 'USER_LOGIN',
          account: userRec?.username || userId,
          eventType: 'NEW_DEVICE_LOGIN',
          ip,
          location: ipLocation,
          detail: `新设备登录：${deviceInfo}`,
        });
      }
    } catch {
      // non-fatal background enrichment
    }
  })();

  return { accessToken, refreshToken, sessionId };
}

router.post('/register', registerLimiter, async (req: Request, res: Response) => {
  try {
    const sysConfig = await getSystemConfig();
    if (!sysConfig.allowPublicRegister) {
      res.status(403).json({ error: '当前已关闭公开注册，请联系管理员' });
      return;
    }

    const expectedInvite = sysConfig.registerInviteCode;
    if (expectedInvite) {
      const provided = String(req.body?.inviteCode || '').trim();
      const a = Buffer.from(provided);
      const b = Buffer.from(expectedInvite);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ error: '邀请码无效，无法注册' });
        return;
      }
    }

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message || '参数错误' });
      return;
    }

    const { username, password, studioName, phone } = parsed.data;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ username }, ...(phone ? [{ phone }] : [])],
      },
    });
    if (existing) {
      res.status(409).json({ error: '用户名或手机号已被注册' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        username,
        phone: phone || null,
        passwordHash,
        studioName: studioName || '晴记工作室',
        theme: sysConfig.defaultTheme || 'light',
        calendarToken: generateStrongToken(24),
        shortcutToken: generateStrongToken(24),
      },
    });

    // Seed default packages for new user
    await prisma.packageTemplate.createMany({
      data: [
        { userId: user.id, name: '新娘全天跟妆', category: 'MAIN', price: 2880, defaultDurationMin: 600, description: '含早妆+仪式+敬酒共3套造型，免费试妆一次' },
        { userId: user.id, name: '新娘早妆（半天）', category: 'MAIN', price: 1580, defaultDurationMin: 240, description: '含晨袍+出门秀禾/主纱造型' },
        { userId: user.id, name: '妈妈妆 / 伴娘妆', category: 'EXTRA', price: 280, defaultDurationMin: 60, description: '精致清透妆面+简约盘发' },
        { userId: user.id, name: '早起费（6点前）', category: 'EXTRA', price: 200, defaultDurationMin: 0, description: '早上 6:00 每提前一小时加 100' },
      ],
    });

    const tokens = await createSessionTokens(user.id, req);
    res.status(201).json({
      user: sanitizeUser(user),
      ...tokens,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: '注册失败，请稍后重试' });
  }
});

router.post('/login', loginLimiter, async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message || '请输入账号密码' });
      return;
    }

    const { username, password } = parsed.data;
    const lockKey = username.trim().toLowerCase();
    const remainMin = Math.max(checkAccountLock(lockKey), await checkPersistentLock('USER_LOGIN', lockKey, 15));
    if (remainMin > 0) {
      res.status(429).json({ error: `该账号密码错误次数过多，请 ${remainMin} 分钟后再试` });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { phone: username }],
      },
    });

    const passwordValid = user
      ? await comparePassword(password, user.passwordHash)
      : await comparePassword(password, DUMMY_PASSWORD_HASH).then(() => false);

    if (!user || !passwordValid) {
      recordFailedLogin(lockKey);
      const reqIp = safeClientIp(req);
      void recordPersistentFailure({
        scope: 'USER_LOGIN',
        account: lockKey,
        ip: reqIp,
        maxAttempts: MAX_FAILED_ATTEMPTS,
        lockMinutes: 15,
      });
      res.status(401).json({ error: '账号或密码不正确' });
      return;
    }

    if (user.disabled) {
      res.status(403).json({ error: '该账号已被管理员禁用，请联系管理员' });
      return;
    }

    clearFailedLogin(lockKey);
    const syncedUser = await ensurePrivateTokens(user);
    const tokens = await createSessionTokens(syncedUser.id, req);
    res.json({
      user: sanitizeUser(syncedUser),
      ...tokens,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: '登录失败，请稍后重试' });
  }
});

router.post('/refresh', refreshLimiter, async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: '缺少刷新凭证' });
      return;
    }

    const payload = verifyRefreshToken(refreshToken);
    const session = await prisma.userSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: { select: { disabled: true, username: true } } },
    });

    const presentedHash = hashToken(refreshToken);
    if (!session || session.user?.disabled || session.userId !== payload.userId || session.expiresAt < new Date()) {
      res.status(401).json({ error: '登录已失效，请重新登录' });
      return;
    }
    if (!timingSafeStringEqual(session.refreshTokenHash, presentedHash)) {
      // Refresh token reuse detected — revoke session immediately and record telemetry
      await prisma.userSession.deleteMany({ where: { id: session.id } });
      void logSecurityEvent({
        scope: 'USER_LOGIN',
        account: session.user?.username || session.userId,
        eventType: 'LOGIN_FAILED',
        ip: safeClientIp(req),
        detail: '检测到已轮换 Refresh Token 异常复用，已自动吊销该会话',
      });
      res.status(401).json({ error: '登录已失效，请重新登录' });
      return;
    }

    const newAccessToken = signAccessToken({ userId: payload.userId, sessionId: session.id });
    const newRefreshToken = signRefreshToken({ userId: payload.userId, sessionId: session.id });
    const currentIp = safeClientIp(req) || session.ip;
    const needsGeo = currentIp !== session.ip || !session.ipLocation;
    const nextDeviceId = readDeviceId(req) || session.deviceId;
    const nextDeviceInfo = req.headers['x-device-name'] ? readDeviceName(req) : session.deviceInfo;

    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: hashToken(newRefreshToken),
        deviceId: nextDeviceId,
        deviceInfo: nextDeviceInfo,
        ip: currentIp,
        lastActiveAt: new Date(),
        expiresAt: dayjs().add(30, 'day').toDate(),
      },
    });

    if (needsGeo) {
      void resolveIpLocation(currentIp)
        .then((loc) =>
          loc ? prisma.userSession.updateMany({ where: { id: session.id }, data: { ipLocation: loc } }) : null
        )
        .catch(() => {});
    }

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      sessionId: session.id,
    });
  } catch {
    res.status(401).json({ error: '刷新凭证无效，请重新登录' });
  }
});

router.post('/logout', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.userSession.deleteMany({
      where: { id: req.user!.sessionId, userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '退出登录失败' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }
    const syncedUser = await ensurePrivateTokens(user);
    res.json({ user: sanitizeUser(syncedUser), currentSessionId: req.user!.sessionId });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: '获取账号信息失败' });
  }
});

router.put('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const {
      studioName,
      phone,
      monthlyTarget,
      noticeTemplate,
      checklistTemplate,
      scriptTemplates,
      avatarUrl,
      bio,
      allowBookingInquiry,
      theme,
      snowEnabled,
    } = req.body;
    const data: any = {};
    if (typeof studioName === 'string' && studioName.trim()) data.studioName = studioName.trim().slice(0, 50);
    if (typeof phone === 'string' || phone === null) {
      const cleanedPhone = typeof phone === 'string' ? phone.trim().slice(0, 20) : '';
      data.phone = cleanedPhone || null;
    }
    if (typeof monthlyTarget === 'number' && Number.isFinite(monthlyTarget) && monthlyTarget >= 0 && monthlyTarget <= 100_000_000) {
      data.monthlyTarget = monthlyTarget;
    }
    if (typeof noticeTemplate === 'string') data.noticeTemplate = noticeTemplate.slice(0, 2000);
    if (typeof allowBookingInquiry === 'boolean') data.allowBookingInquiry = allowBookingInquiry;
    if (isValidAppTheme(theme)) data.theme = theme;
    if (typeof snowEnabled === 'boolean') data.snowEnabled = snowEnabled;
    if (Array.isArray(checklistTemplate)) {
      const cleanList = checklistTemplate
        .filter((x) => typeof x === 'string')
        .map((x) => x.trim().slice(0, 100))
        .filter(Boolean)
        .slice(0, 50);
      data.checklistTemplate = JSON.stringify(cleanList);
    }
    if (Array.isArray(scriptTemplates)) {
      const cleanScripts = scriptTemplates
        .filter((x) => x && typeof x === 'object')
        .map((x: any, idx: number) => ({
          id: String(x.id || `tpl-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `tpl-${idx + 1}`,
          title: String(x.title || '').trim().slice(0, 40),
          category: String(x.category || '常用').trim().slice(0, 20) || '常用',
          content: String(x.content || '').trim().slice(0, 1000),
        }))
        .filter((x) => x.title && x.content)
        .slice(0, 30);
      data.scriptTemplatesJson = JSON.stringify(cleanScripts);
    }
    let prevAvatarToClean: string | null = null;
    if (avatarUrl !== undefined) {
      const cleanAvatar = sanitizeAvatarUrl(avatarUrl);
      if (cleanAvatar !== undefined) {
        const before = await prisma.user.findUnique({
          where: { id: req.user!.userId },
          select: { avatarUrl: true },
        });
        if (before?.avatarUrl && before.avatarUrl !== cleanAvatar && before.avatarUrl.includes('/uploads/')) {
          prevAvatarToClean = before.avatarUrl;
        }
        data.avatarUrl = cleanAvatar;
      }
    }
    if (typeof bio === 'string') data.bio = bio.trim().slice(0, 80);

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data,
    });
    if (prevAvatarToClean) {
      void cleanupOrphanUploadedFiles([prevAvatarToClean], req.user!.userId);
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err: any) {
    console.error('Update profile error:', err);
    if (err?.code === 'P2002') {
      res.status(409).json({ error: '该手机号已被其他账号绑定' });
      return;
    }
    res.status(500).json({ error: '更新资料失败' });
  }
});

// Rotate private Apple Calendar (.ics) subscription token if ever leaked
router.post('/reset-calendar-token', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { calendarToken: generateStrongToken(24) },
    });
    res.json({ calendarToken: user.calendarToken });
  } catch {
    res.status(500).json({ error: '重置日历订阅密钥失败' });
  }
});

// Rotate private iPhone Shortcut expense reporting token
router.post('/reset-shortcut-token', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { shortcutToken: generateStrongToken(24) },
    });
    res.json({ shortcutToken: user.shortcutToken });
  } catch {
    res.status(500).json({ error: '重置快捷指令密钥失败' });
  }
});

router.post('/change-password', passwordChangeLimiter, requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const oldPassword = typeof req.body?.oldPassword === 'string' ? req.body.oldPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!oldPassword || !newPassword || newPassword.length < 6 || newPassword.length > 64) {
      res.status(400).json({ error: '新密码长度需在 6 - 64 位之间' });
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user || !(await comparePassword(oldPassword, user.passwordHash))) {
      res.status(400).json({ error: '原密码不正确' });
      return;
    }
    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Revoke all other logged-in device sessions on password change
    await prisma.userSession.deleteMany({
      where: { userId: user.id, id: { not: req.user!.sessionId } },
    });

    res.json({ success: true });
  } catch {
    res.status(500).json({ error: '修改密码失败' });
  }
});

// Public site announcement, maintenance & global theme status for H5
router.get('/site-status', async (_req: Request, res: Response) => {
  try {
    const cfg = await getSystemConfig();
    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json({
      announcement: cfg.siteAnnouncement,
      maintenanceMode: cfg.maintenanceMode,
      maintenanceMessage: cfg.maintenanceMessage,
      defaultTheme: cfg.defaultTheme,
      forceTheme: cfg.forceTheme,
    });
  } catch (err) {
    console.error('Site status error:', err);
    res.status(500).json({ error: '获取站点状态失败' });
  }
});

// Lightweight session liveness check (used on visibilitychange / background pulse via Authorization header)
router.get('/ping', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ ok: true, sessionId: req.user!.sessionId });
});

router.get('/sessions', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await prisma.userSession.findMany({
      where: {
        userId: req.user!.userId,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        deviceId: true,
        deviceInfo: true,
        deviceLabel: true,
        ip: true,
        ipLocation: true,
        lastActiveAt: true,
        createdAt: true,
      },
    });

    // Deduplicate by persistent deviceId (fallback to IP for legacy sessions without deviceId)
    const byKey = new Map<string, typeof sessions[number] & { isCurrent: boolean }>();
    for (const s of sessions) {
      const key = s.deviceId ? `dev:${s.deviceId}` : `ip:${s.ip}`;
      const isCurrent = s.id === req.user!.sessionId;
      const prev = byKey.get(key);
      if (!prev || isCurrent) {
        byKey.set(key, { ...s, isCurrent });
      }
    }

    const sorted = Array.from(byKey.values()).sort((a, b) =>
      a.isCurrent === b.isCurrent ? 0 : a.isCurrent ? -1 : 1
    );

    res.json({ sessions: sorted });
  } catch (err) {
    console.error('List sessions error:', err);
    res.status(500).json({ error: '加载登录设备列表失败' });
  }
});

router.patch('/sessions/:id/label', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const targetId = String(req.params.id);
    const label = String(req.body?.label ?? '').trim().slice(0, 32);
    const target = await prisma.userSession.findFirst({
      where: { id: targetId, userId: req.user!.userId },
    });
    if (!target) {
      res.status(404).json({ error: '设备会话不存在' });
      return;
    }
    await prisma.userSession.updateMany({
      where: target.deviceId
        ? { userId: req.user!.userId, deviceId: target.deviceId }
        : { id: target.id },
      data: { deviceLabel: label },
    });
    res.json({ success: true, deviceLabel: label });
  } catch (err) {
    console.error('Update session label error:', err);
    res.status(500).json({ error: '更新设备备注失败' });
  }
});

router.delete('/sessions/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const targetId = String(req.params.id);
    const target = await prisma.userSession.findFirst({
      where: { id: targetId, userId: req.user!.userId },
    });
    if (target) {
      await prisma.userSession.deleteMany({
        where: target.deviceId
          ? { userId: req.user!.userId, deviceId: target.deviceId }
          : { userId: req.user!.userId, ip: target.ip },
      });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Delete session error:', err);
    res.status(500).json({ error: '移除设备失败' });
  }
});

export default router;
