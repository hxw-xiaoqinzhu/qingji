<template>
  <div class="h-full w-full flex bg-[#FAFAFA] text-zinc-950 overflow-hidden relative">
    <AdminSnowCanvas />
    <!-- Mobile Backdrop -->
    <div
      v-if="mobileMenuOpen"
      class="fixed inset-0 z-40 bg-black/40 lg:hidden"
      @click="mobileMenuOpen = false"
    />

    <!-- shadcn/ui Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-50 w-60 bg-white border-r border-zinc-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0',
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <!-- Sidebar Brand -->
      <div class="h-14 px-4 border-b border-zinc-200 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="relative w-7 h-7 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0">
            <ShieldCheck class="w-4 h-4" />
            <img
              v-if="adminTheme.isChristmas"
              :src="adminAsset('themes/christmas/santa-hat.png')"
              alt=""
              class="pointer-events-none absolute -top-3.5 -right-2.5 w-6 h-6 object-contain rotate-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
            />
          </div>
          <div class="leading-tight">
            <div class="text-sm font-semibold tracking-tight text-zinc-950 flex items-center gap-1">
              <span>晴记超管</span>
              <span v-if="adminTheme.isChristmas" class="text-[11px]">🎄</span>
            </div>
            <div class="text-[11px] text-zinc-500">
              {{ adminTheme.isChristmas ? 'Christmas Night' : 'Super Admin' }}
            </div>
          </div>
        </div>
        <button class="lg:hidden p-1 rounded-md hover:bg-zinc-100 text-zinc-500" @click="mobileMenuOpen = false">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Nav Items -->
      <nav class="flex-1 overflow-y-auto p-3 space-y-1">
        <div class="px-2.5 pb-1.5 pt-1 text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
          平台治理
        </div>
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors"
          :class="
            route.path === item.to || route.path.startsWith(item.to + '/')
              ? 'bg-zinc-900 text-white shadow-xs'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
          "
          @click="mobileMenuOpen = false"
        >
          <component :is="item.icon" class="w-4 h-4 shrink-0" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <!-- Festive Christmas Atelier Sidebar Card (Shown in Christmas Night theme) -->
      <div v-if="adminTheme.isChristmas" class="px-3 pb-2 shrink-0">
        <div
          class="relative overflow-hidden rounded-xl border border-[#EBBF7C]/30 p-3"
          style="background: linear-gradient(145deg, #1E2436 0%, #151925 100%);"
        >
          <img
            :src="adminAsset('themes/christmas/night-gifts-square.jpg')"
            alt=""
            class="pointer-events-none absolute right-0 top-0 h-full w-24 object-cover opacity-55"
          />
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(95deg, rgba(22, 27, 40, 0.96) 0%, rgba(22, 27, 40, 0.78) 54%, rgba(22, 27, 40, 0.12) 100%);"
          />
          <div class="relative z-10 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#EBBF7C]">
                HOLIDAY EDITION
              </div>
              <div class="text-xs font-semibold text-[#F6EFE6] mt-0.5 truncate">
                🎄 圣诞星夜限定
              </div>
              <button
                type="button"
                class="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border border-[#EBBF7C]/35 text-[#F2CA8C] hover:bg-[#EBBF7C]/15 transition-colors"
                @click="adminTheme.setSnowEnabled(!adminTheme.snowEnabled)"
              >
                <Snowflake class="w-3 h-3" />
                <span>{{ adminTheme.snowEnabled ? '飘雪开启中' : '飘雪已暂停' }}</span>
              </button>
            </div>
            <img
              :src="adminAsset('themes/christmas/mini-tree.png')"
              alt=""
              class="w-10 h-11 object-contain shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
            />
          </div>
        </div>
      </div>

      <!-- Sidebar Footer -->
      <div class="p-3 border-t border-zinc-200 space-y-2 shrink-0">
        <div class="px-2.5 py-2 rounded-lg bg-zinc-50 border border-zinc-200/80 flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-full bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {{ (adminAuth.admin?.username || 'A').slice(0, 1).toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold text-zinc-900 truncate">{{ adminAuth.admin?.username || 'admin' }}</div>
            <div class="text-[11px] text-zinc-500 truncate">超级管理员</div>
          </div>
        </div>
        <div class="flex gap-1.5">
          <a
            href="/calendar"
            target="_blank"
            rel="noopener noreferrer"
            class="shadcn-btn-outline flex-1 h-8 text-xs px-2"
            title="在新标签页打开用户端"
          >
            <ExternalLink class="w-4 h-4 shrink-0" />
            <span>用户端</span>
          </a>
          <button
            class="shadcn-btn-outline flex-1 h-8 text-xs px-2 text-red-600 hover:text-red-700 hover:bg-red-50 hover:border-red-200"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4 shrink-0" />
            <span>退出</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Content Shell -->
    <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
      <!-- Top Bar -->
      <header class="h-14 bg-white border-b border-zinc-200 px-4 lg:px-6 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <button
            class="lg:hidden p-1.5 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
            @click="mobileMenuOpen = true"
          >
            <Menu class="w-4 h-4" />
          </button>
          <div class="flex items-center gap-2 text-sm min-w-0">
            <router-link to="/dashboard" class="text-zinc-400 hover:text-zinc-700 transition-colors hidden sm:inline shrink-0">
              晴记控制台
            </router-link>
            <ChevronRight class="w-3.5 h-3.5 text-zinc-300 hidden sm:inline shrink-0" />
            <template v-if="isUserDetailRoute">
              <router-link to="/users" class="text-zinc-500 hover:text-zinc-900 transition-colors hidden md:inline shrink-0">
                用户与全账号数据
              </router-link>
              <ChevronRight class="w-3.5 h-3.5 text-zinc-300 hidden md:inline shrink-0" />
            </template>
            <span class="font-semibold text-zinc-950 truncate">{{ pageTitle }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs text-zinc-500">
          <!-- Command Palette Trigger (⌘K / Ctrl+K) -->
          <button
            type="button"
            class="inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition-colors"
            title="打开快捷指令面板 (⌘K / Ctrl+K)"
            @click="commandPaletteOpen = true"
          >
            <Search class="w-3.5 h-3.5 shrink-0" />
            <span class="hidden md:inline text-xs">快捷跳转 / 搜索账号</span>
            <kbd class="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-zinc-200 bg-white text-[10px] font-mono text-zinc-500">
              ⌘K
            </kbd>
          </button>

          <!-- 3-Theme Switcher Pill (Light / Dark / Midnight Christmas — Persisted to DB) -->
          <div
            class="inline-flex items-center p-0.5 rounded-lg border border-zinc-200 bg-zinc-50"
            role="radiogroup"
            aria-label="后台主题切换"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
              :class="
                adminTheme.theme === 'light'
                  ? 'bg-white text-zinc-950 shadow-xs border border-zinc-200/80'
                  : 'text-zinc-500 hover:text-zinc-900'
              "
              title="极简白主题"
              @click="switchTheme('light')"
            >
              <Sun class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">浅色</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
              :class="
                adminTheme.theme === 'dark'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              "
              title="曜石黑主题"
              @click="switchTheme('dark')"
            >
              <Moon class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">深色</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium transition-all"
              :class="
                adminTheme.theme === 'christmas'
                  ? 'bg-[#C43A52] text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900'
              "
              title="圣诞限定星夜主题"
              @click="switchTheme('christmas')"
            >
              <Sparkles class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">圣诞</span>
            </button>
          </div>

          <span class="hidden xl:inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
            <span class="status-beacon relative w-2 h-2 rounded-full bg-emerald-500 text-emerald-500" />
            Neon PostgreSQL 已连接
          </span>
        </div>
      </header>

      <!-- Scrollable Route Content (scrollbar-gutter: stable prevents horizontal jump when data loads) -->
      <main class="flex-1 overflow-y-auto p-4 lg:p-6" style="scrollbar-gutter: stable;">
        <div class="max-w-[1440px] mx-auto">
          <router-view v-slot="{ Component }">
            <transition name="admin-route-fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
      </main>
    </div>

    <AdminCommandPalette v-model:open="commandPaletteOpen" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ChevronRight,
  ExternalLink,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorSmartphone,
  Moon,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-vue-next';
import { ADMIN_TOKEN_KEY } from '@/api/adminHttp';
import { useAdminAuthStore } from '@/stores/adminAuth';
import { useAdminThemeStore, type AdminThemeId } from '@/stores/adminTheme';
import { adminToast } from '@/composables/useAdminDialog';
import { adminAsset } from '@/utils/safeUrl';
import AdminCommandPalette from '@/components/AdminCommandPalette.vue';
import AdminSnowCanvas from '@/components/AdminSnowCanvas.vue';

const route = useRoute();
const router = useRouter();
const adminAuth = useAdminAuthStore();
const adminTheme = useAdminThemeStore();
const mobileMenuOpen = ref(false);
const commandPaletteOpen = ref(false);

const navItems = [
  { to: '/dashboard', label: '工作台总览', icon: LayoutDashboard },
  { to: '/users', label: '用户与全账号数据', icon: Users },
  { to: '/sessions', label: '设备与会话管控', icon: MonitorSmartphone },
  { to: '/ledger', label: '全局账务与订单', icon: ReceiptText },
  { to: '/storage', label: '图片与存储空间', icon: HardDrive },
  { to: '/settings', label: '系统配置与审计', icon: Settings },
];

const pageTitle = computed(() => String(route.meta.title || '超管后台'));
const isUserDetailRoute = computed(() => /^\/users\/[^/]+/.test(route.path));

function onStorageSync(e: StorageEvent) {
  if (e.key === ADMIN_TOKEN_KEY && !e.newValue) {
    adminAuth.clearSession();
    router.replace('/login');
  }
}

onMounted(async () => {
  window.addEventListener('storage', onStorageSync);
  void adminTheme.loadPublicAppearance();
  const me = await adminAuth.fetchMe();
  if (!me && !adminAuth.isAuthenticated) {
    router.replace('/login');
  } else if (me?.mustChangePassword) {
    router.replace('/login?forceChange=1');
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('storage', onStorageSync);
});

async function switchTheme(next: AdminThemeId) {
  await adminTheme.setTheme(next);
  const label = next === 'christmas' ? '🎄 圣诞限定' : next === 'dark' ? '🌙 曜石黑' : '☀️ 极简白';
  adminToast(`已切换主题：${label}`);
}

async function handleLogout() {
  await adminAuth.logout();
  router.replace('/login');
}
</script>
