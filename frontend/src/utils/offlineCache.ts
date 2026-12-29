import { reactive } from 'vue';
import dayjs from 'dayjs';

const DB_NAME = 'qingji_offline_cache_v1';
const STORE_NAME = 'responses';
const META_SYNC_KEY = 'qj_offline_last_sync';
const META_COUNT_KEY = 'qj_offline_cached_count';

export const offlineState = reactive({
  isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  usingCachedData: false,
  lastSyncAt: Number(localStorage.getItem(META_SYNC_KEY) || 0),
  cachedCount: Number(localStorage.getItem(META_COUNT_KEY) || 0),
});

const CACHEABLE_PREFIXES = [
  '/auth/me',
  '/calendar/month',
  '/orders',
  '/reminders',
  '/packages',
  '/clients',
  '/stats/overview',
  '/inquiries',
];

export function isCacheableReadUrl(url?: string): boolean {
  if (!url) return false;
  const clean = url.split('?')[0];
  if (clean === '/orders/conflicts' || clean === '/auth/ping' || clean === '/auth/site-status') {
    return false;
  }
  return CACHEABLE_PREFIXES.some((p) => clean === p || clean.startsWith(`${p}/`));
}

function getUserScope(): string {
  const token = localStorage.getItem('ms_access_token') || '';
  if (!token) return 'anon';
  // Use stable short hash suffix from JWT payload so cache is isolated per account
  let hash = 0;
  const sample = token.slice(-32);
  for (let i = 0; i < sample.length; i++) {
    hash = (hash * 31 + sample.charCodeAt(i)) >>> 0;
  }
  return `u_${hash.toString(36)}`;
}

export function buildOfflineKey(url: string, params?: Record<string, any>): string {
  const clean = url.startsWith('/') ? url : `/${url}`;
  const queryEntries = params
    ? Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${String(v)}`)
        .join('&')
    : '';
  return `${getUserScope()}::${clean}${queryEntries ? `?${queryEntries}` : ''}`;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveOfflineResponse(key: string, data: any): Promise<void> {
  const now = Date.now();
  const entry = { data, savedAt: now };
  try {
    const db = await openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(entry, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      const count = await new Promise<number>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const cReq = tx.objectStore(STORE_NAME).count();
        cReq.onsuccess = () => resolve(cReq.result || 0);
        cReq.onerror = () => resolve(offlineState.cachedCount);
      });
      offlineState.cachedCount = count;
      localStorage.setItem(META_COUNT_KEY, String(count));
    } else {
      localStorage.setItem(`qj_off_${key}`, JSON.stringify(entry));
    }
    offlineState.lastSyncAt = now;
    localStorage.setItem(META_SYNC_KEY, String(now));
  } catch {
    // non-fatal storage quota error
  }
}

export async function readOfflineResponse(key: string): Promise<{ data: any; savedAt: number } | null> {
  try {
    const db = await openDb();
    if (db) {
      const res = await new Promise<{ data: any; savedAt: number } | null>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
      if (res) return res;
    }
    const raw = localStorage.getItem(`qj_off_${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearOfflineCache(): Promise<void> {
  offlineState.usingCachedData = false;
  offlineState.cachedCount = 0;
  offlineState.lastSyncAt = 0;
  localStorage.removeItem(META_SYNC_KEY);
  localStorage.removeItem(META_COUNT_KEY);
  try {
    const db = await openDb();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('qj_off_')) localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

export async function readOfflineOrderFilterFallback(
  params?: Record<string, any>
): Promise<{ data: any; savedAt: number } | null> {
  const allEntry =
    (await readOfflineResponse(buildOfflineKey('/orders', { status: 'ALL' }))) ||
    (await readOfflineResponse(buildOfflineKey('/orders')));
  if (!allEntry?.data || !Array.isArray(allEntry.data.orders)) return null;

  let list: any[] = allEntry.data.orders;
  const status = String(params?.status || 'ALL');
  const search = String(params?.search || '').trim().toLowerCase();
  const date = String(params?.date || '').trim();

  if (date) {
    list = list.filter(
      (o) => o.serviceDate === date || (o.serviceDate <= date && o.endDate && o.endDate >= date)
    );
  }
  if (status && status !== 'ALL') {
    if (status === 'PENDING_SERVICE') {
      list = list.filter((o) => o.status === 'RESERVED' || o.status === 'LOCKED');
    } else if (status === 'PENDING_BALANCE') {
      list = list.filter((o) => o.status !== 'CANCELLED' && Number(o.balanceDue || 0) > 0);
    } else if (status === 'COMPLETED') {
      list = list.filter((o) => o.status === 'COMPLETED' || o.status === 'SETTLED');
    } else {
      list = list.filter((o) => o.status === status);
    }
  }
  if (search) {
    list = list.filter((o) =>
      [o.clientName, o.clientPhone, o.location, o.title, o.serviceType, o.notes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(search))
    );
  }

  return {
    data: {
      orders: list,
      pendingBalanceCount: allEntry.data.pendingBalanceCount ?? 0,
    },
    savedAt: allEntry.savedAt,
  };
}

export function formatLastSyncTime(): string {
  if (!offlineState.lastSyncAt) return '尚未同步';
  return dayjs(offlineState.lastSyncAt).format('MM-DD HH:mm');
}
