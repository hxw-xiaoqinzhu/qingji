import { prisma } from './prisma';

export interface AppSystemConfig {
  allowPublicRegister: boolean;
  registerInviteCode: string;
  maxUploadMbPerUser: number;
  maxUploadFilesPerUser: number;
}

const DEFAULT_CONFIG: AppSystemConfig = {
  allowPublicRegister: process.env.ALLOW_PUBLIC_REGISTER !== 'false',
  registerInviteCode: (process.env.REGISTER_INVITE_CODE || '').trim(),
  maxUploadMbPerUser: 50,
  maxUploadFilesPerUser: 100,
};

let cache: { data: AppSystemConfig; expiresAt: number } | null = null;

export function invalidateSystemConfigCache() {
  cache = null;
}

export async function getSystemConfig(): Promise<AppSystemConfig> {
  if (cache && cache.expiresAt > Date.now()) {
    return cache.data;
  }

  try {
    const rows = await prisma.systemConfig.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const allowRaw = map.get('allowPublicRegister');
    const inviteRaw = map.get('registerInviteCode');
    const maxMbRaw = map.get('maxUploadMbPerUser');
    const maxFilesRaw = map.get('maxUploadFilesPerUser');

    const parsedMb = maxMbRaw !== undefined ? Number(maxMbRaw) : DEFAULT_CONFIG.maxUploadMbPerUser;
    const parsedFiles = maxFilesRaw !== undefined ? Number(maxFilesRaw) : DEFAULT_CONFIG.maxUploadFilesPerUser;

    const data: AppSystemConfig = {
      allowPublicRegister:
        allowRaw !== undefined ? allowRaw === 'true' : DEFAULT_CONFIG.allowPublicRegister,
      registerInviteCode:
        inviteRaw !== undefined ? inviteRaw.trim() : DEFAULT_CONFIG.registerInviteCode,
      maxUploadMbPerUser: Number.isFinite(parsedMb) && parsedMb >= 5 && parsedMb <= 500 ? Math.round(parsedMb) : 50,
      maxUploadFilesPerUser: Number.isFinite(parsedFiles) && parsedFiles >= 10 && parsedFiles <= 2000 ? Math.round(parsedFiles) : 100,
    };

    cache = { data, expiresAt: Date.now() + 5000 };
    return data;
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export async function updateSystemConfig(patch: Partial<AppSystemConfig>): Promise<AppSystemConfig> {
  const entries: Array<[string, string]> = [];
  if (typeof patch.allowPublicRegister === 'boolean') {
    entries.push(['allowPublicRegister', String(patch.allowPublicRegister)]);
  }
  if (typeof patch.registerInviteCode === 'string') {
    entries.push(['registerInviteCode', patch.registerInviteCode.trim().slice(0, 64)]);
  }
  if (typeof patch.maxUploadMbPerUser === 'number' && Number.isFinite(patch.maxUploadMbPerUser)) {
    const clamped = Math.min(500, Math.max(5, Math.round(patch.maxUploadMbPerUser)));
    entries.push(['maxUploadMbPerUser', String(clamped)]);
  }
  if (typeof patch.maxUploadFilesPerUser === 'number' && Number.isFinite(patch.maxUploadFilesPerUser)) {
    const clamped = Math.min(2000, Math.max(10, Math.round(patch.maxUploadFilesPerUser)));
    entries.push(['maxUploadFilesPerUser', String(clamped)]);
  }

  for (const [key, value] of entries) {
    await prisma.systemConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  invalidateSystemConfigCache();
  return getSystemConfig();
}
