import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

/**
 * Smooth cubic ease-out number counter for executive KPI cards.
 * Immediately snaps when user prefers reduced motion.
 */
export function useCountUp(source: Ref<number | undefined>, duration = 420) {
  const display = ref(0);
  let rafId: number | null = null;

  function cancel() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  watch(
    source,
    (nextVal) => {
      cancel();
      const target = Number(nextVal || 0);
      if (!Number.isFinite(target)) {
        display.value = 0;
        return;
      }
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || duration <= 0) {
        display.value = target;
        return;
      }

      const start = display.value;
      const diff = target - start;
      if (Math.abs(diff) < 0.001) {
        display.value = target;
        return;
      }
      const t0 = performance.now();
      const isInt = Number.isInteger(target);

      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = start + diff * eased;
        display.value = isInt ? Math.round(cur) : Number(cur.toFixed(2));
        if (p < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          display.value = target;
          rafId = null;
        }
      };
      rafId = requestAnimationFrame(step);
    },
    { immediate: true }
  );

  onBeforeUnmount(cancel);
  return display;
}
