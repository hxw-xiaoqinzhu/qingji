import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { prisma } from './prisma';

const IS_PROD = process.env.NODE_ENV === 'production';

function loadJwtSecret(envName: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET', devFallback: string): string {
  const val = process.env[envName]?.trim();
  if (val && val.length >= 16) return val;
  if (IS_PROD) {
    throw new Error(`❌ FATAL: ${envName} must be set (>= 16 chars) in production!`);
  }
  return devFallback;
}

const ACCESS_SECRET = loadJwtSecret('JWT_ACCESS_SECRET', 'makeup-studio-access-secret-2026-dev');
const REFRESH_SECRET = loadJwtSecret('JWT_REFRESH_SECRET', 'makeup-studio-refresh-secret-2026-dev');

export function generateStrongToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export interface AuthPayload {
  userId: string;
  sessionId: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: '2h' });
}

export function signRefreshToken(payload: AuthPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '30d' });
}

export function verifyAccessToken(token: string): AuthPayload {
  return jwt.verify(token, ACCESS_SECRET, { algorithms: ['HS256'] }) as AuthPayload;
}

export function verifyRefreshToken(token: string): AuthPayload {
  return jwt.verify(token, REFRESH_SECRET, { algorithms: ['HS256'] }) as AuthPayload;
}

export function parseDeviceInfo(userAgent?: string): string {
  if (!userAgent) return '未知设备';
  const ua = userAgent.toLowerCase();
  let os = '未知系统';
  if (ua.includes('iphone')) os = 'iPhone';
  else if (ua.includes('ipad')) os = 'iPad';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('mac os')) os = 'macOS';
  else if (ua.includes('windows')) os = 'Windows';

  let browser = '浏览器';
  if (ua.includes('micromessenger')) browser = '微信内置浏览器';
  else if (ua.includes('edg')) browser = 'Edge';
  else if (ua.includes('chrome') && !ua.includes('edg')) browser = 'Chrome';
  else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
  else if (ua.includes('firefox')) browser = 'Firefox';

  return `${os} · ${browser}`;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: '未登录或登录已过期' });
      return;
    }
    const token = header.slice(7);
    const payload = verifyAccessToken(token);

    // Ensure session still exists and user is not disabled (supports kicking out devices / disabling accounts)
    const session = await prisma.userSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: { select: { disabled: true } } },
    });

    if (!session || session.userId !== payload.userId || session.expiresAt < new Date()) {
      res.status(401).json({ error: '当前设备登录已失效，请重新登录' });
      return;
    }

    if (session.user?.disabled) {
      res.status(401).json({ error: '该账号已被管理员禁用，请联系管理员' });
      return;
    }

    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: '登录凭证无效或已过期' });
  }
}
