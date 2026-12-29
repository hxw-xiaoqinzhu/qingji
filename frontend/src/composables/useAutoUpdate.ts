import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const RELOAD_GUARD_KEY = 'qj_auto_reloaded_version';
const CHUNK_HEAL_KEY = 'qj_chunk_heal_ts';
const CHECK_THROTTLE_MS = 30 * 1000;
const PERIODIC_CHECK_MS = 5 * 60 * 1000;

/**
 * Seamless iOS Home-Screen PWA Auto-Update + Broken Chunk Self-Healing:
 * 1. Checks /version.json?t=... when returning to foreground (visibilitychange / pageshow / focus)
 *    and periodically every 5 min.
 * 2. If a newer build is live:
 *    - On safe browse pages (not editing a form, no focused input, no open modal): reloads silently.
 *    - While editing / typing / modal open: never interrupts! Shows subtle update pill AND
 *      seamlessly upgrades via full navigation on the very next route switch.
 * 3. Listens to `vite:preloadError` and Vue Router dynamic import errors to auto-heal 404 chunks.
 */
export function useAutoUpdate() {
  const router = useRouter();
  const hasPendingUpdate = ref(false);
  const pendingVersion = ref('');

  let lastCheckAt = 0;
  let mountTimer: ReturnType<typeof setTimeout> | null = null;
  let periodicTimer: ReturnType<typeof setInterval> | null = null;
  let removeNavHook: (() => void) | null = null;
  let removeErrorHook: (() => void) | null = null;

  function isUserBusyEditing(): boolean {
    const path = router.currentRoute.value.path || window.location.pathname;
    if (path === '/orders/new' || path.endsWith('/edit') || path === '/login') {
      return true;
    }
    const active = document.activeElement as HTMLElement | null;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) {
      return true;
    }
    // Check ALL Vant popup/dialog overlays (ProfileView mounts multiple popups)
    const overlays = Array.from(document.querySelectorAll('.van-overlay'));
    if (overlays.some((el) => getComputedStyle(el).display !== 'none')) {
      return true;
    }
    return false;
  }

  function stripVersionParam() {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_v')) {
        url.searchParams.delete('_v');
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore
    }
  }

  function resolveSafeSameOriginUrl(targetUrl?: string): URL {
    const fallback = new URL(window.location.href);
    if (!targetUrl) return fallback;
    try {
      const candidate = new URL(targetUrl, window.location.origin);
      if (candidate.origin !== window.location.origin) return fallback;
      return candidate;
    } catch {
      return fallback;
    }
  }

  async function applyUpdateNow(targetUrl?: string) {
    const ver = pendingVersion.value || String(Date.now());
    if (pendingVersion.value) {
      try {
        sessionStorage.setItem(RELOAD_GUARD_KEY, pendingVersion.value);
      } catch {
        // ignore storage restrictions
      }
    }
    // Proactively clear stale shell/theme SW caches so updated artwork shows on the very first reload
    try {
      if ('caches' in window) {
        const keys = await Promise.race([
          caches.keys(),
          new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 300)),
        ]);
        await Promise.race([
          Promise.all(keys.map((k) => caches.delete(k))),
          new Promise<void>((resolve) => setTimeout(resolve, 300)),
        ]);
      }
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        reg?.update().catch(() => {});
      }
    } catch {
      // ignore
    }
    try {
      const next = resolveSafeSameOriginUrl(targetUrl);
      next.searchParams.set('_v', ver);
      window.location.replace(next.toString());
    } catch {
      window.location.reload();
    }
  }

  async function checkForUpdate(trigger: 'mount' | 'resume' | 'interval' = 'resume') {
    if (!import.meta.env.PROD) return;
    if (document.visibilityState === 'hidden') return;

    const now = Date.now();
    if (trigger !== 'mount' && now - lastCheckAt < CHECK_THROTTLE_MS) return;
    lastCheckAt = now;

    try {
      const res = await fetch(`/version.json?t=${now}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { version?: string };
      const remoteVersion = String(data?.version || '').trim();
      const localVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '';

      if (!remoteVersion || !localVersion || remoteVersion === localVersion) return;

      // Prevent infinite reload loop if CDN or proxy ever served stale HTML
      try {
        if (sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteVersion) return;
      } catch {
        // ignore
      }

      pendingVersion.value = remoteVersion;

      // Whenever user is NOT busy editing a form or viewing a popup, perform silent seamless update
      if (!isUserBusyEditing()) {
        applyUpdateNow();
        return;
      }

      // Otherwise wait politely so we never lose form input
      hasPendingUpdate.value = true;
    } catch {
      // Offline or transient network hiccup — ignore quietly
    }
  }

  function selfHealChunkError(targetUrl?: string) {
    if (!import.meta.env.PROD) return;
    try {
      const lastHeal = Number(sessionStorage.getItem(CHUNK_HEAL_KEY) || '0');
      if (Date.now() - lastHeal < 15_000) return;
      sessionStorage.setItem(CHUNK_HEAL_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    if (targetUrl) {
      const safe = resolveSafeSameOriginUrl(targetUrl);
      window.location.assign(safe.toString());
    } else {
      window.location.reload();
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') {
      void checkForUpdate('resume');
    }
  }

  function onPageShow(e: PageTransitionEvent) {
    // Fires when iOS Safari / Standalone PWA restores page from bfcache
    if (e.persisted) {
      void checkForUpdate('resume');
    }
  }

  function onFocus() {
    void checkForUpdate('resume');
  }

  function onPreloadError(e: Event) {
    e.preventDefault();
    selfHealChunkError();
  }

  onMounted(() => {
    stripVersionParam();
    if (!import.meta.env.PROD) return;

    // Initial quiet check shortly after launch (catches stale iOS PWA cached HTML immediately)
    mountTimer = setTimeout(() => {
      void checkForUpdate('mount');
    }, 900);

    // Seamless upgrade on next route navigation if an update was queued while user was editing
    removeNavHook = router.beforeEach((to) => {
      if (hasPendingUpdate.value && !to.path.endsWith('/edit') && to.path !== '/orders/new') {
        applyUpdateNow(to.fullPath);
        return false;
      }
      return true;
    });

    removeErrorHook = router.onError((err, to) => {
      const msg = String((err as any)?.message || err || '');
      if (
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('Loading chunk')
      ) {
        selfHealChunkError(to?.fullPath);
      }
    });

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focus', onFocus);
    window.addEventListener('vite:preloadError', onPreloadError);

    periodicTimer = setInterval(() => {
      void checkForUpdate('interval');
    }, PERIODIC_CHECK_MS);
  });

  onBeforeUnmount(() => {
    if (mountTimer) clearTimeout(mountTimer);
    if (removeNavHook) removeNavHook();
    if (removeErrorHook) removeErrorHook();
    if (periodicTimer) clearInterval(periodicTimer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('vite:preloadError', onPreloadError);
  });

  return {
    hasPendingUpdate,
    applyUpdateNow,
  };
}
