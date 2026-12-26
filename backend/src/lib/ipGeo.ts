import net from 'net';

const geoCache = new Map<string, { label: string; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_GEO_CACHE = 2000;

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/, '').trim();
  if (!clean || clean === '127.0.0.1' || clean === '::1' || clean === 'localhost') return true;
  if (clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)) return true;
  if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) return true;
  return false;
}

export async function resolveIpLocation(rawIp: string): Promise<string> {
  const ip = rawIp.replace(/^::ffff:/, '').trim();
  if (!ip) return '';
  if (isPrivateOrLocalIp(ip)) return '本地网络';
  if (net.isIP(ip) === 0) return '';

  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.label;
  }

  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?lang=zh-CN&fields=status,country,regionName,city,isp`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return '';
    const data: any = await res.json();
    if (data?.status !== 'success') return '';

    const parts: string[] = [];
    if (data.country && data.country !== '中国') parts.push(data.country);
    if (data.regionName && !parts.includes(data.regionName)) parts.push(data.regionName);
    if (data.city && data.city !== data.regionName) parts.push(data.city);

    let label = parts.join(' ').trim();
    if (data.isp) {
      const shortIsp = String(data.isp)
        .replace(/China\s*/i, '')
        .replace(/Communications\s*/i, '')
        .replace(/Corporation/i, '')
        .trim()
        .slice(0, 18);
      if (shortIsp) label = label ? `${label} · ${shortIsp}` : shortIsp;
    }

    if (label) {
      if (geoCache.size >= MAX_GEO_CACHE) {
        const oldestKey = geoCache.keys().next().value;
        if (oldestKey) geoCache.delete(oldestKey);
      }
      geoCache.set(ip, { label, expiresAt: Date.now() + CACHE_TTL_MS });
    }
    return label;
  } catch {
    return '';
  }
}
