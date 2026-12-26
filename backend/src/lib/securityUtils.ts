import dayjs from 'dayjs';
import { Request } from 'express';

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Strictly validates a real calendar YYYY-MM-DD date (rejects 2026-02-31, non-dates, etc.). */
export function isValidYmd(raw?: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const m = YMD_RE.exec(raw.trim());
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1970 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const parsed = dayjs(`${m[1]}-${m[2]}-${m[3]}`);
  return parsed.isValid() && parsed.year() === y && parsed.month() + 1 === mo && parsed.date() === d;
}

export function isValidTimeHm(raw?: unknown): raw is string {
  return typeof raw === 'string' && HHMM_RE.test(raw.trim());
}

/** Validates serviceDate & optional endDate (endDate >= serviceDate, span <= 90 days). */
export function validateOrderDates(
  serviceDate: unknown,
  endDate?: unknown
): { ok: true; serviceDate: string; endDate: string | null } | { ok: false; error: string } {
  const s = typeof serviceDate === 'string' ? serviceDate.trim() : '';
  if (!isValidYmd(s)) {
    return { ok: false, error: '请选择有效的服务日期（YYYY-MM-DD）' };
  }
  const eRaw = typeof endDate === 'string' ? endDate.trim() : '';
  if (!eRaw) {
    return { ok: true, serviceDate: s, endDate: null };
  }
  if (!isValidYmd(eRaw)) {
    return { ok: false, error: '跨天结束日期格式无效' };
  }
  if (eRaw < s) {
    return { ok: false, error: '跨天结束日期不能早于服务日期' };
  }
  const diffDays = dayjs(eRaw).diff(dayjs(s), 'day');
  if (diffDays > 90) {
    return { ok: false, error: '单笔订单跨天范围不能超过 90 天' };
  }
  return { ok: true, serviceDate: s, endDate: eRaw === s ? null : eRaw };
}

/** Safe finite non-negative money rounded to 2 decimal places. */
export function safeMoney(raw: unknown, fallback = 0, max = 100_000_000): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Number(Math.min(max, n).toFixed(2));
}

/** Neutralizes spreadsheet formula injection (=, +, -, @, leading tab/CR/whitespace) while keeping pure numbers numeric. */
export function sanitizeCsvCell(val: unknown): string {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return `"${val}"`;
  }
  const raw = String(val ?? '');
  const dangerous = /^[\s\t\r\n]*[=+\-@]|^[\t\r]/.test(raw);
  const safe = dangerous ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

const SAFE_UPLOAD_URL_RE = /^\/uploads\/[a-zA-Z0-9._-]+$/;
const SAFE_RASTER_DATA_URI_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

/** Sanitizes User.avatarUrl — strictly rejects SVG / HTML / javascript: URIs. */
export function sanitizeAvatarUrl(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('preset:') && /^preset:[a-zA-Z0-9_-]{1,32}$/.test(trimmed)) {
    return trimmed;
  }
  if (SAFE_UPLOAD_URL_RE.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('https://') && trimmed.length <= 1000) {
    return trimmed;
  }
  if (SAFE_RASTER_DATA_URI_RE.test(trimmed) && trimmed.length <= 500_000) {
    return trimmed;
  }
  return undefined;
}

/** Sanitizes Order.referenceImages — returns strictly allowlisted array of up to 20 safe URLs. */
export function sanitizeReferenceImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (SAFE_UPLOAD_URL_RE.test(trimmed) || (trimmed.startsWith('https://') && trimmed.length <= 1000)) {
      out.push(trimmed);
      if (out.length >= 20) break;
    }
  }
  return out;
}

/** Uses Express trust-proxy-aware req.ip (prevents client X-Forwarded-For spoofing). */
export function safeClientIp(req: Request): string {
  const ip = String(req.ip || req.socket.remoteAddress || '127.0.0.1')
    .replace(/^::ffff:/, '')
    .trim();
  return ip.slice(0, 64) || '127.0.0.1';
}
