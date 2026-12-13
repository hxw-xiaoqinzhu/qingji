import { prisma } from './prisma';

export async function logSecurityEvent(params: {
  scope: 'USER_LOGIN' | 'ADMIN_LOGIN' | 'PUBLIC_INQUIRY';
  account: string;
  eventType: 'LOGIN_FAILED' | 'ACCOUNT_LOCKED' | 'NEW_DEVICE_LOGIN' | 'ADMIN_TOKEN_REVOKED';
  ip?: string;
  location?: string;
  detail?: string;
}) {
  try {
    await prisma.securityEvent.create({
      data: {
        scope: params.scope,
        account: params.account.slice(0, 64),
        eventType: params.eventType,
        ip: (params.ip || '').slice(0, 64),
        location: (params.location || '').slice(0, 80),
        detail: (params.detail || '').slice(0, 300),
      },
    });
  } catch (err) {
    console.error('Failed to write SecurityEvent:', err);
  }
}

/**
 * Checks if an account is currently locked based on persisted SecurityEvent records
 * (survives container restarts!). Returns remaining lockout minutes (0 if not locked).
 */
export async function checkPersistentLock(
  scope: 'USER_LOGIN' | 'ADMIN_LOGIN',
  account: string,
  lockMinutes: number
): Promise<number> {
  try {
    const normalized = account.trim().toLowerCase();
    const cutoff = new Date(Date.now() - lockMinutes * 60 * 1000);
    const latestLock = await prisma.securityEvent.findFirst({
      where: {
        scope,
        account: normalized,
        eventType: 'ACCOUNT_LOCKED',
        createdAt: { gt: cutoff },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!latestLock) return 0;
    const unlockAt = latestLock.createdAt.getTime() + lockMinutes * 60 * 1000;
    const remainMs = unlockAt - Date.now();
    return remainMs > 0 ? Math.ceil(remainMs / 60000) : 0;
  } catch {
    return 0;
  }
}

/**
 * Records a failed login attempt in DB; if failures within window >= maxAttempts,
 * writes an ACCOUNT_LOCKED event that persists across restarts.
 */
export async function recordPersistentFailure(params: {
  scope: 'USER_LOGIN' | 'ADMIN_LOGIN';
  account: string;
  ip: string;
  location?: string;
  maxAttempts: number;
  lockMinutes: number;
}) {
  const normalized = params.account.trim().toLowerCase();
  try {
    await logSecurityEvent({
      scope: params.scope,
      account: normalized,
      eventType: 'LOGIN_FAILED',
      ip: params.ip,
      location: params.location || '',
      detail: '密码验证失败',
    });

    const windowStart = new Date(Date.now() - params.lockMinutes * 60 * 1000);
    const recentFails = await prisma.securityEvent.count({
      where: {
        scope: params.scope,
        account: normalized,
        eventType: 'LOGIN_FAILED',
        createdAt: { gt: windowStart },
      },
    });

    if (recentFails >= params.maxAttempts) {
      await logSecurityEvent({
        scope: params.scope,
        account: normalized,
        eventType: 'ACCOUNT_LOCKED',
        ip: params.ip,
        location: params.location || '',
        detail: `连续 ${recentFails} 次密码错误，触发 ${params.lockMinutes} 分钟安全锁定`,
      });
    }
  } catch {
    // non-fatal
  }
}
