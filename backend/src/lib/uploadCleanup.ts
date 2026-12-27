import { prisma } from './prisma';

function extractUploadFilename(url: string): string | null {
  if (!url || !url.includes('/uploads/')) return null;
  const part = url.split('/uploads/')[1]?.split('?')[0]?.trim();
  return part || null;
}

/**
 * Safely deletes UploadedFile rows for the given URLs ONLY if no remaining
 * Order.referenceImages or User.avatarUrl still references them.
 * When ownerUserId is provided (all normal user endpoints), strictly scopes deletion to that user to prevent cross-tenant IDOR.
 */
export async function cleanupOrphanUploadedFiles(candidateUrls: string[], ownerUserId?: string): Promise<number> {
  const filenames = Array.from(
    new Set(candidateUrls.map(extractUploadFilename).filter((f): f is string => Boolean(f)))
  );
  if (filenames.length === 0) return 0;

  try {
    const [users, orders] = await Promise.all([
      prisma.user.findMany({
        where: { avatarUrl: { not: null }, ...(ownerUserId ? { id: ownerUserId } : {}) },
        select: { avatarUrl: true },
      }),
      prisma.order.findMany({
        where: {
          referenceImages: { not: '[]' },
          ...(ownerUserId ? { userId: ownerUserId } : {}),
        },
        select: { referenceImages: true },
      }),
    ]);

    const stillReferenced = new Set<string>();
    for (const u of users) {
      const fn = u.avatarUrl ? extractUploadFilename(u.avatarUrl) : null;
      if (fn) stillReferenced.add(fn);
    }
    for (const o of orders) {
      if (!o.referenceImages || o.referenceImages === '[]') continue;
      try {
        const arr = JSON.parse(o.referenceImages);
        if (Array.isArray(arr)) {
          for (const item of arr) {
            const fn = extractUploadFilename(String(item));
            if (fn) stillReferenced.add(fn);
          }
        }
      } catch {
        // ignore
      }
    }

    const toDelete = filenames.filter((fn) => !stillReferenced.has(fn));
    if (toDelete.length === 0) return 0;

    const res = await prisma.uploadedFile.deleteMany({
      where: {
        filename: { in: toDelete },
        ...(ownerUserId ? { userId: ownerUserId } : {}),
      },
    });
    return res.count;
  } catch (err) {
    console.error('cleanupOrphanUploadedFiles error:', err);
    return 0;
  }
}
