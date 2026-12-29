import { prisma } from './prisma';
import { isValidTimeHm, nowChina, safeMoney } from './securityUtils';

const lastSweepByUser = new Map<string, number>();
const SWEEP_TTL_MS = 20 * 1000;

export function invalidateAutoSettleCache(userId: string) {
  lastSweepByUser.delete(userId);
}

/**
 * Automatically settles past-due orders (excluding CalendarReminders, CANCELLED,
 * already SETTLED, and orders whose status was explicitly manually adjusted).
 *
 * Financial integrity: if balanceDue > 0, records an auditable PaymentRecord
 * ("行程结束自动结算") atomically inside a locked transaction so ledger sums
 * always reconcile 100% with order depositPaid/balanceDue.
 * Users remain free to change status or delete the auto-payment later; doing so
 * sets statusManuallySet = true so it is never re-overwritten.
 */
export async function autoSettleExpiredOrders(userId: string): Promise<number> {
  if (!userId) return 0;
  const nowMs = Date.now();
  const prev = lastSweepByUser.get(userId);
  if (prev && nowMs - prev < SWEEP_TTL_MS) {
    return 0;
  }
  lastSweepByUser.set(userId, nowMs);

  // Prevent unbounded cache map growth on long-lived servers
  if (lastSweepByUser.size > 2000) {
    const oldest = lastSweepByUser.keys().next().value;
    if (oldest) lastSweepByUser.delete(oldest);
  }

  try {
    const now = nowChina();
    const todayStr = now.format('YYYY-MM-DD');
    const nowHm = now.format('HH:mm');

    const candidates = await prisma.order.findMany({
      where: {
        userId,
        deletedAt: null,
        statusManuallySet: false,
        status: { in: ['RESERVED', 'LOCKED', 'COMPLETED'] },
        serviceDate: { lte: todayStr },
      },
      select: {
        id: true,
        serviceDate: true,
        endDate: true,
        endTime: true,
      },
    });

    const expiredIds: string[] = [];
    for (const o of candidates) {
      const effEndDate = o.endDate && o.endDate >= o.serviceDate ? o.endDate : o.serviceDate;
      const effEndTime = isValidTimeHm(o.endTime) ? o.endTime.trim() : '23:59';
      if (effEndDate < todayStr || (effEndDate === todayStr && effEndTime <= nowHm)) {
        expiredIds.push(o.id);
      }
    }

    if (expiredIds.length === 0) return 0;

    let settledCount = 0;
    for (const orderId of expiredIds) {
      const didSettle = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
        const fresh = await tx.order.findFirst({
          where: { id: orderId, userId, deletedAt: null },
        });
        if (
          !fresh ||
          fresh.statusManuallySet ||
          fresh.status === 'CANCELLED' ||
          fresh.status === 'SETTLED'
        ) {
          return false;
        }

        const preAgg = await tx.paymentRecord.aggregate({
          where: { orderId: fresh.id },
          _sum: { amount: true },
        });
        const recordedSum = safeMoney(preAgg._sum.amount || 0, 0);

        // Self-heal any unrecorded depositPaid delta first
        const legacyDelta = Number(((fresh.depositPaid || 0) - recordedSum).toFixed(2));
        let effectivePaid = recordedSum;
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
          effectivePaid = safeMoney(effectivePaid + legacyDelta, 0);
        }

        const remaining = safeMoney(Math.max(0, (fresh.totalAmount || 0) - effectivePaid), 0);
        if (remaining > 0.009) {
          await tx.paymentRecord.create({
            data: {
              userId,
              orderId: fresh.id,
              type: 'BALANCE',
              amount: remaining,
              channel: 'WECHAT',
              paidAt: new Date(),
              note: '行程结束自动结算',
            },
          });
          effectivePaid = safeMoney(effectivePaid + remaining, 0);
        }

        await tx.order.update({
          where: { id: fresh.id },
          data: {
            status: 'SETTLED',
            depositPaid: safeMoney(Math.max(fresh.totalAmount || 0, effectivePaid), 0),
            balanceDue: 0,
          },
        });
        return true;
      });
      if (didSettle) settledCount += 1;
    }

    return settledCount;
  } catch (err) {
    // Non-fatal: do not block reads if sweep fails transiently
    console.error('autoSettleExpiredOrders error:', err);
    return 0;
  }
}
