<template>
  <div class="h-full w-full flex flex-col text-ink overflow-hidden relative">
    <!-- Global Living Pale-Pastel Aurora Mesh Background across ALL routes -->
    <AmbientSilkBackground />

    <!-- Global Site Maintenance Overlay (Controlled from Super Admin Console) -->
    <div
      v-if="siteStatus.maintenanceMode"
      class="fixed inset-0 z-[99] backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
      :class="ui.themeConfig.maintenanceBgClass"
    >
      <div class="w-14 h-14 rounded-2xl bg-brand-soft text-brand-deep flex items-center justify-center text-2xl mb-4">
        ✨
      </div>
      <h2
        class="text-[18px] font-semibold"
        :class="ui.isCny ? 'cny-on-red-title' : 'text-ink'"
      >
        系统维护中
      </h2>
      <p
        class="text-[13.5px] mt-2 leading-relaxed max-w-xs"
        :class="ui.isCny ? 'cny-on-red-sub' : 'text-ink-secondary'"
      >
        {{ siteStatus.maintenanceMessage || '系统正在例行升级维护中，请稍后再试' }}
      </p>
    </div>

    <!-- Subtle Update Pill (Only shown if a new build arrived while user was actively editing a form) -->
    <div
      v-if="hasPendingUpdate && !siteStatus.maintenanceMode"
      class="relative z-30 mx-3 mt-1.5 px-3.5 py-2 rounded-2xl bg-brand text-white text-[12px] font-medium flex items-center justify-between gap-2 shadow-sm shrink-0"
    >
      <span>✨ 晴记已有新版本，保存后点击立即升级</span>
      <button
        type="button"
        class="px-2.5 py-0.5 rounded-full bg-white text-brand-deep text-[11px] font-semibold shrink-0"
        @click="applyUpdateNow()"
      >
        立即更新
      </button>
    </div>

    <!-- Dismissible Global Announcement Strip -->
    <div
      v-if="siteStatus.announcement && !announcementDismissed && !siteStatus.maintenanceMode"
      class="relative z-30 mx-3 mt-1.5 px-3.5 py-2 rounded-2xl bg-white/90 border border-brand/20 text-[12px] text-brand-deep flex items-center justify-between gap-2 shadow-sm shrink-0"
    >
      <span class="truncate">📣 {{ siteStatus.announcement }}</span>
      <button
        type="button"
        class="text-[11px] text-ink-muted shrink-0 px-1"
        @click="announcementDismissed = true"
      >
        关闭
      </button>
    </div>

    <!-- Each page manages its own fixed header + scrollable body -->
    <div class="relative z-10 flex-1 min-h-0 w-full overflow-hidden flex flex-col">
      <router-view v-slot="{ Component }">
        <transition name="fade-up" mode="out-in" @after-leave="onRouteAfterLeave">
          <component :is="Component" class="flex-1 min-h-0" />
        </transition>
      </router-view>
    </div>

    <transition name="tabbar-fade">
      <FloatingTabbar v-if="showTabbar" />
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import http from '@/api/http';
import { isFirebaseMode } from '@/lib/firebase';
import { waitForFirebaseUser, watchFirebaseSessionRevoked } from '@/api/firebaseBackend';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useViewportLock } from '@/composables/useViewportLock';
import { useAutoUpdate } from '@/composables/useAutoUpdate';
import AmbientSilkBackground from '@/components/AmbientSilkBackground.vue';
import FloatingTabbar from '@/components/FloatingTabbar.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

useViewportLock();
const { hasPendingUpdate, applyUpdateNow } = useAutoUpdate();

const showTabbar = computed(() => Boolean(route.meta.showTabbar) && !ui.loginThemeLocked);

let loginUnlockFallbackTimer: ReturnType<typeof setTimeout> | null = null;

function onRouteAfterLeave() {
  if (loginUnlockFallbackTimer) {
    clearTimeout(loginUnlockFallbackTimer);
    loginUnlockFallbackTimer = null;
  }
  if (route.path === '/login') {
    ui.setLoginThemeLocked(true, true);
  } else if (ui.loginThemeLocked) {
    ui.setLoginThemeLocked(false, true);
  }
}

watch(
  () => route.path,
  (path) => {
    if (loginUnlockFallbackTimer) {
      clearTimeout(loginUnlockFallbackTimer);
      loginUnlockFallbackTimer = null;
    }
    if (path !== '/login' && ui.loginThemeLocked) {
      // Safety net in case initial redirect or instant route change skips transition after-leave
      loginUnlockFallbackTimer = setTimeout(() => {
        if (route.path !== '/login' && ui.loginThemeLocked) {
          ui.setLoginThemeLocked(false, true);
        }
        loginUnlockFallbackTimer = null;
      }, 240);
    }
  }
);

const siteStatus = reactive({
  announcement: '',
  maintenanceMode: false,
  maintenanceMessage: '',
});
const announcementDismissed = ref(false);

async function fetchSiteStatus() {
  if (isFirebaseMode) return;
  try {
    const { data } = await http.get('/auth/site-status');
    siteStatus.announcement = data?.announcement || '';
    siteStatus.maintenanceMode = Boolean(data?.maintenanceMode);
    siteStatus.maintenanceMessage = data?.maintenanceMessage || '';
    ui.syncSiteThemeConfig(data?.defaultTheme, data?.forceTheme);
  } catch {
    // non-fatal
  }
}

let fbSessionUnsub: (() => void) | null = null;
let pulseTimer: ReturnType<typeof setInterval> | null = null;
let handlingRevoke = false;

function handleForcedLogout() {
  if (handlingRevoke) return;
  handlingRevoke = true;
  stopSessionWatch();
  auth.clearAuth();
  if (!route.path.startsWith('/login') && !route.path.startsWith('/s/') && !route.path.startsWith('/admin')) {
    showToast('当前设备已被移除，请重新登录');
    router.replace('/login');
  }
  setTimeout(() => {
    handlingRevoke = false;
  }, 800);
}

async function checkSessionAlive() {
  if (!auth.accessToken || document.visibilityState === 'hidden') return;
  try {
    await http.get('/auth/ping');
  } catch {
    // 401 is automatically handled by http interceptor -> qingji:session-revoked
  }
}

let fbSessionWatchGen = 0;

function startSessionWatch(token: string | null) {
  stopSessionWatch();
  if (!token) return;
  const gen = ++fbSessionWatchGen;

  if (isFirebaseMode) {
    // 1. Real-time Firestore onSnapshot listener for instant multi-device kick
    waitForFirebaseUser().then((u) => {
      if (!u || !auth.accessToken || gen !== fbSessionWatchGen) return;
      fbSessionUnsub = watchFirebaseSessionRevoked(() => {
        handleForcedLogout();
      });
    });
  }

  // Periodic liveness pulse via Authorization header (never passes JWT in URL query params)
  pulseTimer = setInterval(() => {
    checkSessionAlive();
  }, 8000);
}

function stopSessionWatch() {
  fbSessionWatchGen += 1;
  if (fbSessionUnsub) {
    fbSessionUnsub();
    fbSessionUnsub = null;
  }
  if (pulseTimer) {
    clearInterval(pulseTimer);
    pulseTimer = null;
  }
}

function onVisibilityOrFocus() {
  if (document.visibilityState === 'visible' && auth.accessToken) {
    checkSessionAlive();
  }
}

function onTokensRefreshed(e: Event) {
  const detail = (e as CustomEvent).detail;
  if (detail?.accessToken && detail?.refreshToken) {
    auth.setTokens(detail.accessToken, detail.refreshToken, detail.sessionId);
  }
}

function onStorageSync(e: StorageEvent) {
  if (e.key === 'ms_access_token' && !e.newValue && auth.accessToken) {
    handleForcedLogout();
  }
}

// Block iOS Safari / Standalone PWA left-edge swipe-back gesture on top-level Tab pages & Login
function onEdgeSwipeGuard(e: TouchEvent) {
  if (!showTabbar.value && route.path !== '/login') return;
  if (e.touches.length !== 1) return;
  const x = e.touches[0].pageX;
  if (x <= 28) {
    e.preventDefault();
  }
}

watch(
  () => auth.accessToken,
  (token) => {
    if (token) {
      startSessionWatch(token);
    } else {
      stopSessionWatch();
    }
  },
  { immediate: true }
);

onMounted(() => {
  fetchSiteStatus();
  if (auth.isAuthenticated && !auth.user) {
    auth.fetchMe();
  }
  window.addEventListener('qingji:session-revoked', handleForcedLogout);
  window.addEventListener('qingji:tokens-refreshed', onTokensRefreshed);
  document.addEventListener('visibilitychange', onVisibilityOrFocus);
  window.addEventListener('focus', onVisibilityOrFocus);
  window.addEventListener('storage', onStorageSync);
  document.addEventListener('touchstart', onEdgeSwipeGuard, { passive: false });
});

onBeforeUnmount(() => {
  if (loginUnlockFallbackTimer) {
    clearTimeout(loginUnlockFallbackTimer);
    loginUnlockFallbackTimer = null;
  }
  stopSessionWatch();
  window.removeEventListener('qingji:session-revoked', handleForcedLogout);
  window.removeEventListener('qingji:tokens-refreshed', onTokensRefreshed);
  document.removeEventListener('visibilitychange', onVisibilityOrFocus);
  window.removeEventListener('focus', onVisibilityOrFocus);
  window.removeEventListener('storage', onStorageSync);
  document.removeEventListener('touchstart', onEdgeSwipeGuard);
});
</script>
