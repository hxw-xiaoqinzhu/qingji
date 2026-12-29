import { prisma } from './prisma';

export const APP_THEME_IDS = [
  'light',
  'dark',
  'mint',
  'oatmeal',
  'ocean',
  'lavender',
  'butter',
  'forest',
  'sakura',
  'starlight',
  'christmas',
  'cny',
] as const;
export type AppThemeId = (typeof APP_THEME_IDS)[number];
export type AdminThemeId = 'light' | 'dark' | 'christmas' | 'cny';

const APP_THEME_SET = new Set<string>(APP_THEME_IDS);

export function isValidAppTheme(raw?: unknown): raw is AppThemeId {
  return typeof raw === 'string' && APP_THEME_SET.has(raw);
}

export function normalizeAppTheme(raw?: string | null): AppThemeId {
  if (raw && APP_THEME_SET.has(raw)) {
    return raw as AppThemeId;
  }
  return 'light';
}

export interface AppSystemConfig {
  allowPublicRegister: boolean;
  registerInviteCode: string;
  maxUploadMbPerUser: number;
  maxUploadFilesPerUser: number;
  siteAnnouncement: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  defaultTheme: AppThemeId;
  forceTheme: boolean;
  adminTheme: AdminThemeId;
  adminSnowEnabled: boolean;
}

const DEFAULT_CONFIG: AppSystemConfig = {
  allowPublicRegister: process.env.ALLOW_PUBLIC_REGISTER !== 'false',
  registerInviteCode: (process.env.REGISTER_INVITE_CODE || '').trim(),
  maxUploadMbPerUser: 50,
  maxUploadFilesPerUser: 100,
  siteAnnouncement: '',
  maintenanceMode: false,
  maintenanceMessage: '系统正在例行升级维护中，请稍后再试',
  defaultTheme: 'light',
  forceTheme: false,
  adminTheme: 'light',
  adminSnowEnabled: true,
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
    const announcementRaw = map.get('siteAnnouncement');
    const maintModeRaw = map.get('maintenanceMode');
    const maintMsgRaw = map.get('maintenanceMessage');
    const defaultThemeRaw = map.get('defaultTheme');
    const forceThemeRaw = map.get('forceTheme');
    const adminThemeRaw = map.get('adminTheme');
    const adminSnowRaw = map.get('adminSnowEnabled');

    const parsedMb = maxMbRaw !== undefined ? Number(maxMbRaw) : DEFAULT_CONFIG.maxUploadMbPerUser;
    const parsedFiles = maxFilesRaw !== undefined ? Number(maxFilesRaw) : DEFAULT_CONFIG.maxUploadFilesPerUser;

    const data: AppSystemConfig = {
      allowPublicRegister:
        allowRaw !== undefined ? allowRaw === 'true' : DEFAULT_CONFIG.allowPublicRegister,
      registerInviteCode:
        inviteRaw !== undefined ? inviteRaw.trim() : DEFAULT_CONFIG.registerInviteCode,
      maxUploadMbPerUser: Number.isFinite(parsedMb) && parsedMb >= 5 && parsedMb <= 500 ? Math.round(parsedMb) : 50,
      maxUploadFilesPerUser: Number.isFinite(parsedFiles) && parsedFiles >= 10 && parsedFiles <= 2000 ? Math.round(parsedFiles) : 100,
      siteAnnouncement: announcementRaw !== undefined ? announcementRaw.trim().slice(0, 300) : '',
      maintenanceMode: maintModeRaw === 'true',
      maintenanceMessage: maintMsgRaw?.trim() || DEFAULT_CONFIG.maintenanceMessage,
      defaultTheme: normalizeAppTheme(defaultThemeRaw),
      forceTheme: forceThemeRaw === 'true',
      adminTheme:
        adminThemeRaw === 'dark' || adminThemeRaw === 'christmas' || adminThemeRaw === 'cny'
          ? adminThemeRaw
          : 'light',
      adminSnowEnabled: adminSnowRaw !== 'false',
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
  if (typeof patch.siteAnnouncement === 'string') {
    entries.push(['siteAnnouncement', patch.siteAnnouncement.trim().slice(0, 300)]);
  }
  if (typeof patch.maintenanceMode === 'boolean') {
    entries.push(['maintenanceMode', String(patch.maintenanceMode)]);
  }
  if (typeof patch.maintenanceMessage === 'string') {
    entries.push(['maintenanceMessage', patch.maintenanceMessage.trim().slice(0, 200) || DEFAULT_CONFIG.maintenanceMessage]);
  }
  if (isValidAppTheme(patch.defaultTheme)) {
    entries.push(['defaultTheme', patch.defaultTheme]);
  }
  if (typeof patch.forceTheme === 'boolean') {
    entries.push(['forceTheme', String(patch.forceTheme)]);
  }
  if (
    patch.adminTheme === 'light' ||
    patch.adminTheme === 'dark' ||
    patch.adminTheme === 'christmas' ||
    patch.adminTheme === 'cny'
  ) {
    entries.push(['adminTheme', patch.adminTheme]);
  }
  if (typeof patch.adminSnowEnabled === 'boolean') {
    entries.push(['adminSnowEnabled', String(patch.adminSnowEnabled)]);
  }

  if (entries.length > 0) {
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.systemConfig.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );
  }

  invalidateSystemConfigCache();
  return getSystemConfig();
}
