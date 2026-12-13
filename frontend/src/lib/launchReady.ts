import { nextTick } from 'vue';

let resolved = false;
const waiters: Array<() => void> = [];

/**
 * Signal that the initial landing screen has finished fetching its data
 * and rendered its populated DOM underneath the cold-launch splash screen.
 */
export function markInitialScreenReady() {
  if (resolved) return;
  resolved = true;
  // Wait for Vue DOM commit + 1 paint frame so the populated page is already on screen before splash fades
  nextTick(() => {
    requestAnimationFrame(() => {
      while (waiters.length > 0) {
        const fn = waiters.shift();
        fn?.();
      }
    });
  });
}

/**
 * Resolves once the initial landing view signals ready, or after `maxWaitMs` safety timeout.
 */
export function waitForInitialScreenReady(maxWaitMs = 6500): Promise<void> {
  if (resolved) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, maxWaitMs);
    waiters.push(finish);
  });
}
