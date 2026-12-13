import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'vant/lib/index.css';
import {
  Popup,
  Toast,
  Dialog,
  SwipeCell,
  Switch,
  ActionSheet,
  DatePicker,
  Picker,
  ImagePreview,
} from 'vant';
import App from './App.vue';
import router from './router';
import './style.css';
import { markInitialScreenReady, waitForInitialScreenReady } from './lib/launchReady';

// Fix iOS Home-Screen PWA (apple-mobile-web-app-status-bar-style="black-translucent")
// where window.innerHeight subtracts status-bar height (~47px-59px), leaving a gap at the bottom.
function syncAppViewportHeight() {
  const isStandalone =
    (window.navigator as any).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  const isPortrait = window.innerHeight >= window.innerWidth;
  const screenH = isPortrait
    ? Math.max(window.screen.height, window.screen.width)
    : Math.min(window.screen.height, window.screen.width);

  const exactHeight = isStandalone
    ? Math.max(window.innerHeight, screenH)
    : window.visualViewport?.height || window.innerHeight;

  document.documentElement.style.setProperty('--app-height', `${exactHeight}px`);
}

syncAppViewportHeight();
window.addEventListener('resize', syncAppViewportHeight, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(syncAppViewportHeight, 100), { passive: true });
window.visualViewport?.addEventListener('resize', syncAppViewportHeight, { passive: true });

const app = createApp(App);
app.use(createPinia());
app.use(router);

app.use(Popup);
app.use(Toast);
app.use(Dialog);
app.use(SwipeCell);
app.use(Switch);
app.use(ActionSheet);
app.use(DatePicker);
app.use(Picker);
app.use(ImagePreview);

app.mount('#app');

// Dismiss cold-launch cursive splash ONLY after BOTH:
// 1. Complete first cursive "Qingji" animation has rendered cleanly (~2.25s)
// 2. Initial landing screen data has finished loading & painted (with 6.5s max safety cap)
const ASYNC_LANDING_ROUTES = new Set(['Calendar', 'Orders', 'Finance', 'PublicSchedule']);

router.isReady().finally(async () => {
  const splash = document.getElementById('qj-launch-splash');
  if (!splash) return;

  const initialRouteName = String(router.currentRoute.value.name || '');
  if (!ASYNC_LANDING_ROUTES.has(initialRouteName)) {
    markInitialScreenReady();
  }

  await waitForInitialScreenReady(6500);

  const startedAt = Number((window as any).__QJ_SPLASH_START__ || Date.now());
  const elapsed = Date.now() - startedAt;
  const firstPassMinMs = 2250; // 1850ms unbroken cursive + 400ms clean finished-word hold
  const cycleMs = 3070;        // 1850 write + 720 hold + 340 fade + 160 pause

  let wait = 0;
  if (elapsed < firstPassMinMs) {
    wait = firstPassMinMs - elapsed;
  } else {
    // If data took > 1 cycle and we are mid-stroke of a subsequent loop, finish the stroke cleanly
    const phase = elapsed % cycleMs;
    if (phase > 80 && phase < 1850) {
      wait = Math.min(1150, 1950 - phase);
    }
  }

  setTimeout(() => {
    splash.classList.add('is-leaving');
    setTimeout(() => splash.remove(), 360);
  }, wait);
});
