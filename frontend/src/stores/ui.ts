import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useStorage } from '@vueuse/core';
import dayjs from 'dayjs';
import {
  APP_THEME_IDS,
  THEME_MAP,
  isValidAppTheme,
  normalizeAppTheme,
  type AppThemeId,
  type ThemeConfig,
} from '@/theme/themes';

export { normalizeAppTheme as normalizeTheme };

export const useUiStore = defineStore('ui', () => {
  const privacyMode = useStorage('ms_privacy_mode', false);
  const rawStored = useStorage<string>('ms_user_theme', 'light');
  const snowEnabled = useStorage<boolean>('ms_snow_enabled', true);
  const selectedCalendarDate = ref(dayjs().format('YYYY-MM-DD'));

  // Normalize legacy 'rose' -> 'light' without ever disturbing any valid selected theme
  if (!isValidAppTheme(rawStored.value)) {
    rawStored.value = 'light';
  }

  const userTheme = computed<AppThemeId>({
    get: () => normalizeAppTheme(rawStored.value),
    set: (val: AppThemeId) => {
      rawStored.value = normalizeAppTheme(val);
    },
  });

  // Site-wide theme override pushed from Super Admin Console
  const siteDefaultTheme = ref<AppThemeId>('light');
  const siteForceTheme = ref<boolean>(false);

  const activeTheme = computed<AppThemeId>(() => {
    if (siteForceTheme.value) return siteDefaultTheme.value;
    return userTheme.value;
  });

  const themeConfig = computed<ThemeConfig>(() => THEME_MAP[activeTheme.value] || THEME_MAP.light);

  const isLight = computed(() => activeTheme.value === 'light');
  const isDark = computed(() => activeTheme.value === 'dark');
  const isMint = computed(() => activeTheme.value === 'mint');
  const isOatmeal = computed(() => activeTheme.value === 'oatmeal');
  const isOcean = computed(() => activeTheme.value === 'ocean');
  const isLavender = computed(() => activeTheme.value === 'lavender');
  const isButter = computed(() => activeTheme.value === 'butter');
  const isForest = computed(() => activeTheme.value === 'forest');
  const isPersimmon = computed(() => activeTheme.value === 'persimmon');
  const isChristmas = computed(() => activeTheme.value === 'christmas');
  const isCny = computed(() => activeTheme.value === 'cny');
  const isDarkSurface = computed(() => themeConfig.value.isDarkSurface);
  const hasFestiveArt = computed(() => themeConfig.value.hasFestiveArt);

  function applyThemeToDocument(theme: AppThemeId) {
    const html = document.documentElement;
    for (const id of APP_THEME_IDS) {
      html.classList.toggle(`theme-${id}`, theme === id);
    }
    const cfg = THEME_MAP[theme] || THEME_MAP.light;
    html.classList.toggle('theme-is-dark', cfg.isDarkSurface);
    html.dataset.theme = theme;
    html.style.backgroundColor = cfg.pageBg;
    try {
      localStorage.setItem('ms_active_theme', theme);
    } catch {
      // ignore
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', cfg.pageBg);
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
    if (isValidAppTheme(theme)) {
      userTheme.value = theme;
    } else if (theme === 'rose') {
      userTheme.value = 'light';
    }
    if (typeof snow === 'boolean') {
      snowEnabled.value = snow;
    }
  }

  function syncSiteThemeConfig(defaultTheme?: string | null, forceTheme?: boolean) {
    siteDefaultTheme.value = normalizeAppTheme(defaultTheme);
    siteForceTheme.value = Boolean(forceTheme);
  }

  function setUserTheme(theme: AppThemeId) {
    userTheme.value = normalizeAppTheme(theme);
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
    themeConfig,
    isLight,
    isDark,
    isMint,
    isOatmeal,
    isOcean,
    isLavender,
    isButter,
    isForest,
    isPersimmon,
    isChristmas,
    isCny,
    isDarkSurface,
    hasFestiveArt,
    selectedCalendarDate,
    syncThemeFromUser,
    syncSiteThemeConfig,
    setUserTheme,
    setSnowEnabled,
    togglePrivacy,
    formatMoney,
  };
});
