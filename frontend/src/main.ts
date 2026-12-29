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

// Register offline-capable shell Service Worker in production (zero interference with /version.json auto-update)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // non-fatal
    });
  });
}
