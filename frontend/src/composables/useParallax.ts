import { onBeforeUnmount, onMounted, watch } from 'vue';
import { useUiStore } from '@/stores/ui';

/**
 * Spatial 3D Gyroscope / Tilt Depth Parallax for iPhone PWA & Desktop:
 * Drives GPU-composited `--px` and `--py` (-1..1) CSS custom properties smoothly via lerp,
 * giving festive top art & glass cards subtle iOS Lock-Screen spatial depth.
 * Strictly honors `prefers-reduced-motion` and pauses when tab is hidden.
 */
export async function requestParallaxPermissionIfNeeded(): Promise<boolean> {
  try {
    const dev = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof dev?.requestPermission === 'function') {
      const state = await dev.requestPermission();
      return state === 'granted';
    }
    return true;
  } catch {
    return false;
  }
}

export function useParallax() {
  const ui = useUiStore();
  let targetX = 0;
  let targetY = 0;
  let currX = 0;
  let currY = 0;
  let rafId: number | null = null;
  let active = false;

  const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

  function resetVars() {
    document.documentElement.style.setProperty('--px', '0');
    document.documentElement.style.setProperty('--py', '0');
  }

  function loop() {
    if (!active) {
      rafId = null;
      return;
    }
    currX += (targetX - currX) * 0.1;
    currY += (targetY - currY) * 0.1;

    if (Math.abs(currX) < 0.001 && Math.abs(targetX) < 0.001) currX = 0;
    if (Math.abs(currY) < 0.001 && Math.abs(targetY) < 0.001) currY = 0;

    document.documentElement.style.setProperty('--px', currX.toFixed(4));
    document.documentElement.style.setProperty('--py', currY.toFixed(4));

    if (Math.abs(targetX - currX) > 0.002 || Math.abs(targetY - currY) > 0.002) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  function scheduleLoop() {
    if (rafId === null && active) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function onDeviceOrientation(e: DeviceOrientationEvent) {
    if (!active || document.hidden) return;
    if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
    // Normal holding angle on iPhone: gamma ~0 (-28..28), beta ~45 (18..72)
    targetX = clamp(e.gamma / 24);
    targetY = clamp((e.beta - 46) / 26);
    scheduleLoop();
  }

  function onPointerMove(e: PointerEvent) {
    if (!active || document.hidden || e.pointerType === 'touch') return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    targetX = clamp((e.clientX / w - 0.5) * 1.6);
    targetY = clamp((e.clientY / h - 0.5) * 1.6);
    scheduleLoop();
  }

  function start() {
    if (active) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    active = true;
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  function stop() {
    active = false;
    window.removeEventListener('deviceorientation', onDeviceOrientation);
    window.removeEventListener('pointermove', onPointerMove);
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    targetX = 0;
    targetY = 0;
    currX = 0;
    currY = 0;
    resetVars();
  }

  watch(
    () => ui.parallaxEnabled,
    (enabled) => {
      if (enabled) start();
      else stop();
    },
    { immediate: false }
  );

  onMounted(() => {
    resetVars();
    if (ui.parallaxEnabled) start();
  });

  onBeforeUnmount(() => {
    stop();
  });
}
