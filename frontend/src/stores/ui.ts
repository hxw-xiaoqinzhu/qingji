import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useStorage } from '@vueuse/core';
import dayjs from 'dayjs';
import type { AppThemeId } from '@/types';

const THEME_META_COLOR: Record<AppThemeId, string> = {
  rose: '#FDF5F8',
  christmas: '#151923',
};

export const useUiStore = defineStore('ui', () => {
  const privacyMode = useStorage('ms_privacy_mode', false);
  const userTheme = useStorage<AppThemeId>('ms_user_theme', 'rose');
  const snowEnabled = useStorage<boolean>('ms_snow_enabled', true);
  const selectedCalendarDate = ref(dayjs().format('YYYY-MM-DD'));

  // Site-wide holiday override pushed from Super Admin Console
  const siteDefaultTheme = ref<AppThemeId>('rose');
  const siteForceTheme = ref<boolean>(false);

  const activeTheme = computed<AppThemeId>(() => {
    if (siteForceTheme.value) return siteDefaultTheme.value;
    return userTheme.value === 'christmas' ? 'christmas' : 'rose';
  });

  const isChristmas = computed(() => activeTheme.value === 'christmas');

  function applyThemeToDocument(theme: AppThemeId) {
    const html = document.documentElement;
    if (theme === 'christmas') {
      html.classList.add('theme-christmas');
    } else {
      html.classList.remove('theme-christmas');
    }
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
    if (theme === 'christmas' || theme === 'rose') {
      userTheme.value = theme;
    }
    if (typeof snow === 'boolean') {
      snowEnabled.value = snow;
    }
  }

  function syncSiteThemeConfig(defaultTheme?: string | null, forceTheme?: boolean) {
    siteDefaultTheme.value = defaultTheme === 'christmas' ? 'christmas' : 'rose';
    siteForceTheme.value = Boolean(forceTheme);
  }

  function setUserTheme(theme: AppThemeId) {
    userTheme.value = theme;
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
    isChristmas,
    selectedCalendarDate,
    syncThemeFromUser,
    syncSiteThemeConfig,
    setUserTheme,
    setSnowEnabled,
    togglePrivacy,
    formatMoney,
  };
});
