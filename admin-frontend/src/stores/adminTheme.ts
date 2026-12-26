import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import adminHttp, { ADMIN_TOKEN_KEY } from '@/api/adminHttp';

export type AdminThemeId = 'light' | 'dark' | 'christmas';

const THEME_KEY = 'qj_admin_theme';
const SNOW_KEY = 'qj_admin_snow';

const THEME_COLORS: Record<AdminThemeId, string> = {
  light: '#FAFAFA',
  dark: '#09090B',
  christmas: '#131722',
};

function sanitizeTheme(v: unknown): AdminThemeId {
  return v === 'dark' || v === 'christmas' ? v : 'light';
}

export function applyAdminThemeToDom(theme: AdminThemeId) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.classList.toggle('admin-dark', theme === 'dark');
  html.classList.toggle('admin-christmas', theme === 'christmas');
  html.dataset.adminTheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEME_COLORS[theme]);
  }
}

export const useAdminThemeStore = defineStore('adminTheme', () => {
  const theme = ref<AdminThemeId>(sanitizeTheme(localStorage.getItem(THEME_KEY)));
  const snowEnabled = ref<boolean>(localStorage.getItem(SNOW_KEY) !== '0');
  const saving = ref(false);
  const pendingLocalChoice = ref(false);

  const isDark = computed(() => theme.value === 'dark');
  const isChristmas = computed(() => theme.value === 'christmas');

  applyAdminThemeToDom(theme.value);

  async function loadPublicAppearance() {
    if (pendingLocalChoice.value) return;
    try {
      const { data } = await adminHttp.get('/appearance');
      if (pendingLocalChoice.value) return;
      if (data?.adminTheme) {
        const next = sanitizeTheme(data.adminTheme);
        theme.value = next;
        localStorage.setItem(THEME_KEY, next);
        applyAdminThemeToDom(next);
      }
      if (typeof data?.adminSnowEnabled === 'boolean') {
        snowEnabled.value = data.adminSnowEnabled;
        localStorage.setItem(SNOW_KEY, data.adminSnowEnabled ? '1' : '0');
      }
    } catch {
      // keep cached local appearance
    }
  }

  async function setTheme(next: AdminThemeId) {
    const valid = sanitizeTheme(next);
    theme.value = valid;
    localStorage.setItem(THEME_KEY, valid);
    applyAdminThemeToDom(valid);

    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) {
      pendingLocalChoice.value = true;
      return;
    }
    pendingLocalChoice.value = false;
    saving.value = true;
    try {
      await adminHttp.put('/appearance', { adminTheme: valid });
    } catch {
      // local preference already applied
    } finally {
      saving.value = false;
    }
  }

  async function syncPendingTheme() {
    if (!pendingLocalChoice.value || !localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    pendingLocalChoice.value = false;
    try {
      await adminHttp.put('/appearance', { adminTheme: theme.value });
    } catch {
      // non-fatal
    }
  }

  async function setSnowEnabled(val: boolean) {
    snowEnabled.value = val;
    localStorage.setItem(SNOW_KEY, val ? '1' : '0');

    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    try {
      await adminHttp.put('/appearance', { adminSnowEnabled: val });
    } catch {
      // local preference already applied
    }
  }

  return {
    theme,
    snowEnabled,
    saving,
    isDark,
    isChristmas,
    loadPublicAppearance,
    setTheme,
    syncPendingTheme,
    setSnowEnabled,
  };
});
