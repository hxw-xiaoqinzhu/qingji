import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { prisma } from './prisma';

const IS_PROD = process.env.NODE_ENV === 'production';

function loadAdminJwtSecret(): string {
  const dedicated = process.env.ADMIN_JWT_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;

  // Cryptographically derive a separate signing key from JWT_ACCESS_SECRET so user JWTs can NEVER verify as admin JWTs
  const base = process.env.JWT_ACCESS_SECRET?.trim();
  if (base && base.length >= 16) {
    return crypto.createHmac('sha256', base).update('qingji:super-admin-jwt-v1').digest('hex');
  }
  if (IS_PROD) {
    throw new Error('❌ FATAL: ADMIN_JWT_SECRET or JWT_ACCESS_SECRET must be set in production!');
  }
  return 'makeup-studio-super-admin-secret-2026-dev';
}

const ADMIN_JWT_SECRET = loadAdminJwtSecret();

export interface AdminTokenPayload {
  adminId: string;
  username: string;
  role: 'SUPER_ADMIN';
  scope: 'FULL' | 'PWD_CHANGE_ONLY';
  tokenVersion: number;
}

export interface AdminRequest extends Request {
  admin?: AdminTokenPayload;
}

export function getClientIp(req: Request): string {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    '127.0.0.1'
  );
}

export async function hashAdminPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function compareAdminPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAdminToken(payload: Omit<AdminTokenPayload, 'role'>): string {
  const fullPayload: AdminTokenPayload = { ...payload, role: 'SUPER_ADMIN' };
  const expiresIn = payload.scope === 'PWD_CHANGE_ONLY' ? '30m' : '8h';
  return jwt.sign(fullPayload, ADMIN_JWT_SECRET, { expiresIn });
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  const decoded = jwt.verify(token, ADMIN_JWT_SECRET) as AdminTokenPayload;
  if (!decoded || decoded.role !== 'SUPER_ADMIN' || !decoded.adminId) {
    throw new Error('Invalid admin token');
  }
  return decoded;
}

let seededPromise: Promise<void> | null = null;

/**
 * Ensures initial super-admin account (admin / admin, hashed with bcrypt cost 12)
 * exists on first boot with mustChangePassword = true.
 */
export function ensureInitialAdmin(): Promise<void> {
  if (!seededPromise) {
    seededPromise = (async () => {
      try {
        const count = await prisma.adminAccount.count();
        if (count === 0) {
          const passwordHash = await hashAdminPassword('admin');
          await prisma.adminAccount.create({
            data: {
              username: 'admin',
              passwordHash,
              mustChangePassword: true,
            },
          });
          console.log('🛡️ Initial Super Admin account seeded (username: admin, must change password on first login).');
        }
      } catch (err) {
        // Reset promise so next request can retry if DB was still warming up
        seededPromise = null;
        console.error('Failed to seed initial admin account:', err);
      }
    })();
  }
  return seededPromise;
}

export function requireAdminAuth(options?: { allowPwdChangeOnly?: boolean }) {
  const allowPwdChangeOnly = Boolean(options?.allowPwdChangeOnly);

  return async (req: AdminRequest, res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        res.status(401).json({ error: '请先登录超管后台' });
        return;
      }

      const token = header.slice(7);
      const payload = verifyAdminToken(token);

      const admin = await prisma.adminAccount.findUnique({
        where: { id: payload.adminId },
      });

      if (!admin) {
        res.status(401).json({ error: '管理员账号不存在或已失效' });
        return;
      }

      // Server-side JWT revocation: changing password or revoking sessions increments tokenVersion
      if (typeof payload.tokenVersion === 'number' && payload.tokenVersion !== admin.tokenVersion) {
        res.status(401).json({ error: '管理员会话已失效，请重新登录' });
        return;
      }

      if ((admin.mustChangePassword || payload.scope === 'PWD_CHANGE_ONLY') && !allowPwdChangeOnly) {
        res.status(403).json({
          code: 'MUST_CHANGE_PASSWORD',
          error: '首次登录必须先修改默认密码后才能进入后台',
        });
        return;
      }

      req.admin = {
        adminId: admin.id,
        username: admin.username,
        role: 'SUPER_ADMIN',
        scope: admin.mustChangePassword ? 'PWD_CHANGE_ONLY' : 'FULL',
        tokenVersion: admin.tokenVersion,
      };
      next();
    } catch {
      res.status(401).json({ error: '管理员登录凭证无效或已过期' });
    }
  };
}

export async function logAdminAudit(
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
  req: Request
) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId,
        action,
        targetType,
        targetId,
        summary: summary.slice(0, 500),
        ip: getClientIp(req),
      },
    });
  } catch (err) {
    console.error('Failed to write admin audit log:', err);
  }
}
