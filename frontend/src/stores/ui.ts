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
  const touchSparklesEnabled = useStorage<boolean>('ms_touch_sparkles', true);
  const parallaxEnabled = useStorage<boolean>('ms_parallax_enabled', true);
  const autoDayNightEnabled = useStorage<boolean>('ms_auto_day_night', false);
  const autoDayTheme = useStorage<AppThemeId>('ms_auto_day_theme', 'sakura');
  const autoNightTheme = useStorage<AppThemeId>('ms_auto_night_theme', 'starlight');
  const monthlyRevenueGoal = useStorage<number>('ms_monthly_revenue_goal', 15000);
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
  // Temporary read-only theme override for public Bridal Portal pages (/b/:token)
  const publicPreviewTheme = ref<AppThemeId | null>(null);

  // Lock Login page to clean porcelain white so unauthenticated views & login submit never flash
  // a previously stored or newly fetched user theme until AFTER leaving /login into the main app.
  function detectInitialLoginContext(): boolean {
    try {
      const path = window.location.pathname || '/';
      const hash = window.location.hash || '';
      const isLoginPath = path === '/login' || hash.startsWith('#/login');
      const isPublicPath =
        path.startsWith('/s/') ||
        hash.startsWith('#/s/') ||
        path.startsWith('/b/') ||
        hash.startsWith('#/b/');
      const hasToken = Boolean(localStorage.getItem('ms_access_token'));
      return isLoginPath || (!hasToken && !isPublicPath);
    } catch {
      return false;
    }
  }

  const loginThemeLocked = ref<boolean>(detectInitialLoginContext());
  let transitionTimer: ReturnType<typeof setTimeout> | null = null;

  function triggerSmoothThemeTransition() {
    const html = document.documentElement;
    html.classList.add('theme-transitioning');
    if (transitionTimer) clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      html.classList.remove('theme-transitioning');
      transitionTimer = null;
    }, 440);
  }

  function setLoginThemeLocked(locked: boolean, smooth = false) {
    if (loginThemeLocked.value === locked) return;
    if (smooth) triggerSmoothThemeTransition();
    loginThemeLocked.value = locked;
  }

  const activeTheme = computed<AppThemeId>(() => {
    if (publicPreviewTheme.value) return publicPreviewTheme.value;
    if (loginThemeLocked.value) return 'light';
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
  const isSakura = computed(() => activeTheme.value === 'sakura');
  const isStarlight = computed(() => activeTheme.value === 'starlight');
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
    if (!loginThemeLocked.value) {
      try {
        localStorage.setItem('ms_active_theme', theme);
      } catch {
        // ignore
      }
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', cfg.pageBg);
    }
    const statusBarMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (statusBarMeta) {
      statusBarMeta.setAttribute('content', cfg.isDarkSurface || theme === 'cny' ? 'black-translucent' : 'default');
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
    } else if (theme === 'persimmon') {
      userTheme.value = 'sakura';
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

  function setUserTheme(theme: AppThemeId, evt?: MouseEvent) {
    const normalized = normalizeAppTheme(theme);
    if (userTheme.value === normalized) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const startVT = (document as any).startViewTransition as undefined | ((cb: () => void) => { ready: Promise<void> });

    if (startVT && !reduced) {
      const x = evt ? evt.clientX : window.innerWidth / 2;
      const y = evt ? evt.clientY : window.innerHeight * 0.65;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      try {
        const vt = startVT.call(document, () => {
          userTheme.value = normalized;
          applyThemeToDocument(activeTheme.value);
        });
        vt.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 420,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {});
        return;
      } catch {
        // fallback below
      }
    }
    triggerSmoothThemeTransition();
    userTheme.value = normalized;
  }

  function evaluateAutoDayNight(smooth = true) {
    if (!autoDayNightEnabled.value || siteForceTheme.value || loginThemeLocked.value || publicPreviewTheme.value) {
      return;
    }
    const hour = new Date().getHours();
    const isDay = hour >= 6 && hour < 19;
    const target = normalizeAppTheme(isDay ? autoDayTheme.value : autoNightTheme.value);
    if (userTheme.value !== target) {
      if (smooth) triggerSmoothThemeTransition();
      userTheme.value = target;
    }
  }

  function setMonthlyRevenueGoal(amount: number) {
    const clean = Math.max(1000, Math.min(9999999, Math.round(Number(amount) || 15000)));
    monthlyRevenueGoal.value = clean;
  }

  function resetOnLogout() {
    privacyMode.value = false;
    selectedCalendarDate.value = dayjs().format('YYYY-MM-DD');
    userTheme.value = 'light';
    snowEnabled.value = true;
    autoDayNightEnabled.value = false;
    loginThemeLocked.value = true;
  }

  function setPublicPreviewTheme(theme: string | null) {
    publicPreviewTheme.value = theme ? normalizeAppTheme(theme) : null;
  }

  function setSnowEnabled(val: boolean) {
    snowEnabled.value = val;
  }

  function togglePrivacy() {
    privacyMode.value = !privacyMode.value;
  }

  function formatMoney(amount: number | string | undefined | null, prefix = '¥'): string {
    if (privacyMode.value) return `${prefix}****`;
    const parsed = Number(amount ?? 0);
    const num = Number.isFinite(parsed) ? parsed : 0;
    return `${prefix}${num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }

  return {
    privacyMode,
    userTheme,
    snowEnabled,
    touchSparklesEnabled,
    parallaxEnabled,
    autoDayNightEnabled,
    autoDayTheme,
    autoNightTheme,
    monthlyRevenueGoal,
    siteDefaultTheme,
    siteForceTheme,
    loginThemeLocked,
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
    isSakura,
    isStarlight,
    isChristmas,
    isCny,
    isDarkSurface,
    hasFestiveArt,
    selectedCalendarDate,
    setLoginThemeLocked,
    setPublicPreviewTheme,
    syncThemeFromUser,
    syncSiteThemeConfig,
    setUserTheme,
    evaluateAutoDayNight,
    setMonthlyRevenueGoal,
    resetOnLogout,
    setSnowEnabled,
    togglePrivacy,
    formatMoney,
  };
});
