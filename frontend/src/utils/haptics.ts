/**
 * Lightweight progressive-enhancement haptics (Android Chrome / supported browsers; safe no-op on iOS Safari).
 */
function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // non-fatal
  }
}

export function hapticLight() {
  vibrate(8);
}

export function hapticMedium() {
  vibrate(14);
}

export function hapticSuccess() {
  vibrate([10, 35, 12]);
}
