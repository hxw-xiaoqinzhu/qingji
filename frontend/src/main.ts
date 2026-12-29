import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'vant/es/popup/style/index';
import 'vant/es/toast/style/index';
import 'vant/es/dialog/style/index';
import 'vant/es/swipe-cell/style/index';
import 'vant/es/switch/style/index';
import 'vant/es/image-preview/style/index';
import {
  Popup,
  Toast,
  Dialog,
  SwipeCell,
  Switch,
  ImagePreview,
} from 'vant';
import App from './App.vue';
import router from './router';
import './style.css';

const app = createApp(App);
app.use(createPinia());
app.use(router);

app.use(Popup);
app.use(Toast);
app.use(Dialog);
app.use(SwipeCell);
app.use(Switch);
app.use(ImagePreview);

app.mount('#app');

// Global iOS/Android native-app guard: disable long-press text selection & copy callout on ALL pages
// while preserving full typing, cursor selection & paste inside inputs/textareas and programmatic copy buttons.
function isEditableNode(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function isSaveableImageNode(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  if (target.classList.contains('saveable-poster-img')) return true;
  return Boolean(target.closest('.saveable-poster-img'));
}

document.addEventListener(
  'selectstart',
  (e) => {
    if (!isEditableNode(e.target) && !isSaveableImageNode(e.target)) {
      e.preventDefault();
    }
  },
  { passive: false }
);

document.addEventListener(
  'contextmenu',
  (e) => {
    if (!isEditableNode(e.target) && !isSaveableImageNode(e.target)) {
      e.preventDefault();
    }
  },
  { passive: false }
);

document.addEventListener(
  'copy',
  (e) => {
    if (!isEditableNode(e.target) && !isEditableNode(document.activeElement)) {
      e.preventDefault();
    }
  },
  { passive: false }
);

document.addEventListener('selectionchange', () => {
  if (isEditableNode(document.activeElement)) return;
  const sel = window.getSelection?.();
  if (sel && !sel.isCollapsed) {
    try {
      sel.removeAllRanges();
    } catch {
      // ignore
    }
  }
});

// Register offline-capable shell Service Worker in production (zero interference with /version.json auto-update)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch(() => {
        // non-fatal
      });
  });
}
