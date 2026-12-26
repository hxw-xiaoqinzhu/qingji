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
