import { onBeforeUnmount, onMounted } from 'vue';

function isTextInput(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'date', 'time'].includes(type);
  }
  return el.isContentEditable;
}

/**
 * Keyboard-immune full-screen viewport lock:
 * - In iOS Standalone Home-Screen PWA (`display-mode: standalone`): uses `100vh` (exact physical
 *   screen height, never 34px short like `window.innerHeight` / `fixed bottom:0` on `html`, and
 *   never 44px too tall like `100lvh`, AND naturally immune to soft-keyboard shrink!).
 * - In Safari / WeChat / Android browsers: locks `--app-height` to pre-keyboard `window.innerHeight`
 *   in pixels so `#app` never shrinks or exposes a gap when the virtual keyboard opens.
 */
export function useViewportLock() {
  let lockedHeight = 0;
  let lastWidth = 0;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  function isStandalone(): boolean {
    return (
      (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.navigator as any).standalone === true
    );
  }

  function getSafeAreaTop(): number {
    if (typeof document === 'undefined' || !document.body) return 0;
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    return h;
  }

  function applyAppHeight(h: number) {
    if (isStandalone()) {
      const safeTop = getSafeAreaTop();
      document.documentElement.classList.toggle('is-dynamic-island', safeTop >= 54);
      const screenH = window.screen.height;
      const vv = window.visualViewport;
      const visibleH = !isTextInput(document.activeElement) && vv ? Math.min(h, vv.height) : h;
      // When iOS places the standalone webview BELOW the status bar (safeTop === 0 and visibleH < screen.height),
      // 100vh equals the full physical screen height and overflows the bottom by ~59px, clipping the TabBar in half.
      // Lock to exact visibleH so the bottom TabBar stays 100% visible and flush.
      if (safeTop < 1 && visibleH > 200 && visibleH < screenH - 10) {
        lockedHeight = visibleH;
        document.documentElement.style.setProperty('--app-height', `${Math.round(visibleH)}px`);
        return;
      }
      lockedHeight = Math.max(visibleH, screenH);
      document.documentElement.style.setProperty('--app-height', '100vh');
      return;
    }
    if (h > 200) {
      lockedHeight = h;
      document.documentElement.style.setProperty('--app-height', `${Math.round(h)}px`);
    }
  }

  function pinWindowTop() {
    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
    }
    if (document.documentElement.scrollTop !== 0) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body.scrollTop !== 0) {
      document.body.scrollTop = 0;
    }
  }

  function ensureActiveInputVisible(kbHeight: number) {
    const active = document.activeElement;
    if (!isTextInput(active)) return;

    const vv = window.visualViewport;
    const visibleBottom = vv ? vv.height : lockedHeight - kbHeight;
    const rect = active.getBoundingClientRect();

    if (rect.bottom > visibleBottom - 20) {
      const scrollContainer = active.closest('.van-popup, .scroll-pane') as HTMLElement | null;
      if (scrollContainer) {
        const delta = rect.bottom - (visibleBottom - 36);
        scrollContainer.scrollBy({ top: delta, behavior: 'smooth' });
      }
    }
  }

  function syncViewport() {
    pinWindowTop();

    const w = window.innerWidth;
    const innerH = window.innerHeight;
    const vv = window.visualViewport;
    const vvH = vv ? vv.height : innerH;
    const inputFocused = isTextInput(document.activeElement);

    if (!lockedHeight || Math.abs(w - lastWidth) > 24) {
      lastWidth = w;
      applyAppHeight(innerH);
    } else if (!inputFocused && innerH >= lockedHeight - 80) {
      applyAppHeight(innerH);
    }

    const baseCompare = lockedHeight || innerH;
    const rawKb = Math.max(0, Math.round(baseCompare - vvH - (vv ? vv.offsetTop : 0)));
    const kbOpen = inputFocused && rawKb > 100;
    const kbPx = kbOpen ? rawKb : 0;

    document.documentElement.style.setProperty('--kb-height', `${kbPx}px`);
    document.documentElement.classList.toggle('kb-open', kbOpen);

    if (kbOpen) {
      ensureActiveInputVisible(kbPx);
    }
  }

  let focusTimerA: ReturnType<typeof setTimeout> | null = null;
  let focusTimerB: ReturnType<typeof setTimeout> | null = null;

  function onFocusIn(e: FocusEvent) {
    if (!isTextInput(e.target as Element)) return;
    pinWindowTop();
    if (focusTimerA) clearTimeout(focusTimerA);
    if (focusTimerB) clearTimeout(focusTimerB);
    focusTimerA = setTimeout(syncViewport, 80);
    focusTimerB = setTimeout(syncViewport, 280);
  }

  function onFocusOut() {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      pinWindowTop();
      syncViewport();
    }, 100);
  }

  onMounted(() => {
    lastWidth = window.innerWidth;
    applyAppHeight(window.innerHeight);
    syncViewport();

    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('scroll', pinWindowTop, { passive: true });
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewport, { passive: true });
      window.visualViewport.addEventListener('scroll', pinWindowTop, { passive: true });
    }
  });

  onBeforeUnmount(() => {
    if (settleTimer) clearTimeout(settleTimer);
    if (focusTimerA) clearTimeout(focusTimerA);
    if (focusTimerB) clearTimeout(focusTimerB);
    window.removeEventListener('resize', syncViewport);
    window.removeEventListener('scroll', pinWindowTop);
    window.removeEventListener('focusin', onFocusIn);
    window.removeEventListener('focusout', onFocusOut);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', syncViewport);
      window.visualViewport.removeEventListener('scroll', pinWindowTop);
    }
  });
}
