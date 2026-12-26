<template>
  <router-view />
  <AdminDialogHost />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import AdminDialogHost from '@/components/AdminDialogHost.vue';

const ADMIN_RELOAD_KEY = 'qj_admin_reloaded_ver';
const PRELOAD_RETRY_KEY = 'qj_admin_preload_retry_at';

async function checkAdminVersion() {
  if (!import.meta.env.PROD || document.visibilityState === 'hidden') return;
  try {
    const res = await fetch(`/admin/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as { version?: string };
    const remote = String(data?.version || '').trim();
    const local = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '';
    if (!remote || !local || remote === local) return;
    if (sessionStorage.getItem(ADMIN_RELOAD_KEY) === remote) return;
    // Only auto-reload when no input/textarea is actively focused
    const active = document.activeElement as HTMLElement | null;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
    sessionStorage.setItem(ADMIN_RELOAD_KEY, remote);
    window.location.reload();
  } catch {
    // ignore
  }
}

function onVisible() {
  if (document.visibilityState === 'visible') void checkAdminVersion();
}

function onPreloadError(e: Event) {
  e.preventDefault();
  const lastRetry = Number(sessionStorage.getItem(PRELOAD_RETRY_KEY) || 0);
  if (Date.now() - lastRetry < 30_000) return;
  sessionStorage.setItem(PRELOAD_RETRY_KEY, String(Date.now()));
  window.location.reload();
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('vite:preloadError', onPreloadError);
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('vite:preloadError', onPreloadError);
});
</script>
