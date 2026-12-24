import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useStorage } from '@vueuse/core';
import dayjs from 'dayjs';
import type { AppThemeId } from '@/types';

const THEME_META_COLOR: Record<AppThemeId, string> = {
  light: '#F7F7F9',
  dark: '#0B0C10',
  mint: '#F3FAF5',
  christmas: '#151923',
};

export function normalizeTheme(raw?: string | null): AppThemeId {
  if (raw === 'light' || raw === 'dark' || raw === 'mint' || raw === 'christmas') {
    return raw;
  }
  // Legacy 'rose' or unset defaults to clean white theme ('light')
  return 'light';
}

export const useUiStore = defineStore('ui', () => {
  const privacyMode = useStorage('ms_privacy_mode', false);
  const rawStored = useStorage<string>('ms_user_theme', 'light');
  const snowEnabled = useStorage<boolean>('ms_snow_enabled', true);
  const selectedCalendarDate = ref(dayjs().format('YYYY-MM-DD'));

  // Normalize legacy 'rose' -> 'light' without ever disturbing 'christmas', 'dark', 'mint', or 'light'
  if (rawStored.value !== 'light' && rawStored.value !== 'dark' && rawStored.value !== 'mint' && rawStored.value !== 'christmas') {
    rawStored.value = 'light';
  }

  const userTheme = computed<AppThemeId>({
    get: () => normalizeTheme(rawStored.value),
    set: (val: AppThemeId) => {
      rawStored.value = normalizeTheme(val);
    },
  });

  // Site-wide theme override pushed from Super Admin Console
  const siteDefaultTheme = ref<AppThemeId>('light');
  const siteForceTheme = ref<boolean>(false);

  const activeTheme = computed<AppThemeId>(() => {
    if (siteForceTheme.value) return siteDefaultTheme.value;
    return userTheme.value;
  });

  const isLight = computed(() => activeTheme.value === 'light');
  const isDark = computed(() => activeTheme.value === 'dark');
  const isMint = computed(() => activeTheme.value === 'mint');
  const isChristmas = computed(() => activeTheme.value === 'christmas');
  const isDarkSurface = computed(() => activeTheme.value === 'dark' || activeTheme.value === 'christmas');

  function applyThemeToDocument(theme: AppThemeId) {
    const html = document.documentElement;
    html.classList.toggle('theme-light', theme === 'light');
    html.classList.toggle('theme-dark', theme === 'dark');
    html.classList.toggle('theme-mint', theme === 'mint');
    html.classList.toggle('theme-christmas', theme === 'christmas');
    html.classList.toggle('theme-is-dark', theme === 'dark' || theme === 'christmas');
    html.style.backgroundColor = THEME_META_COLOR[theme];
    try {
      localStorage.setItem('ms_active_theme', theme);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_META_COLOR[theme]);
    }
  }

  watch(
    activeTheme,
    (theme) => {
      applyThemeToDocument(theme);
    },
    { immediate: true }
  );

  function syncThemeFromUser(theme?: string | null, snow?: boolean | null) {
    if (theme === 'light' || theme === 'dark' || theme === 'mint' || theme === 'christmas') {
      userTheme.value = theme;
    } else if (theme === 'rose') {
      userTheme.value = 'light';
    }
    if (typeof snow === 'boolean') {
      snowEnabled.value = snow;
    }
  }

  function syncSiteThemeConfig(defaultTheme?: string | null, forceTheme?: boolean) {
    siteDefaultTheme.value = normalizeTheme(defaultTheme);
    siteForceTheme.value = Boolean(forceTheme);
  }

  function setUserTheme(theme: AppThemeId) {
    userTheme.value = normalizeTheme(theme);
  }

  function setSnowEnabled(val: boolean) {
    snowEnabled.value = val;
  }

  function togglePrivacy() {
    privacyMode.value = !privacyMode.value;
  }

  function formatMoney(amount: number | string | undefined | null, prefix = '¥'): string {
    if (privacyMode.value) return `${prefix}****`;
    const num = Number(amount || 0);
    return `${prefix}${num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }

  return {
    privacyMode,
    userTheme,
    snowEnabled,
    siteDefaultTheme,
    siteForceTheme,
    activeTheme,
    isLight,
    isDark,
    isMint,
    isChristmas,
    isDarkSurface,
    selectedCalendarDate,
    syncThemeFromUser,
    syncSiteThemeConfig,
    setUserTheme,
    setSnowEnabled,
    togglePrivacy,
    formatMoney,
  };
});
