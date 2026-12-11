<template>
  <div class="h-full w-full flex bg-[#FAFAFA] text-zinc-950 overflow-hidden">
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
          <div class="w-7 h-7 rounded-lg bg-zinc-900 text-white flex items-center justify-center">
            <ShieldCheck class="w-4 h-4" />
          </div>
          <div class="leading-tight">
            <div class="text-sm font-semibold tracking-tight text-zinc-950">晴记超管</div>
            <div class="text-[11px] text-zinc-500">Super Admin</div>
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
            <span class="text-zinc-400 hidden sm:inline">晴记控制台</span>
            <ChevronRight class="w-3.5 h-3.5 text-zinc-300 hidden sm:inline" />
            <span class="font-semibold text-zinc-950 truncate">{{ pageTitle }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs text-zinc-500">
          <span class="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Neon PostgreSQL 已连接
          </span>
        </div>
      </header>

      <!-- Scrollable Route Content (scrollbar-gutter: stable prevents horizontal jump when data loads) -->
      <main class="flex-1 overflow-y-auto p-4 lg:p-6" style="scrollbar-gutter: stable;">
        <div class="max-w-[1440px] mx-auto">
          <router-view />
        </div>
      </main>
    </div>

    <AdminDialogHost />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ChevronRight,
  ExternalLink,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorSmartphone,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-vue-next';
import { useAdminAuthStore } from '@/stores/adminAuth';
import AdminDialogHost from '@/components/AdminDialogHost.vue';

const route = useRoute();
const router = useRouter();
const adminAuth = useAdminAuthStore();
const mobileMenuOpen = ref(false);

const navItems = [
  { to: '/dashboard', label: '工作台总览', icon: LayoutDashboard },
  { to: '/users', label: '用户与全账号数据', icon: Users },
  { to: '/sessions', label: '设备与会话管控', icon: MonitorSmartphone },
  { to: '/ledger', label: '全局账务与订单', icon: ReceiptText },
  { to: '/storage', label: '图片与存储空间', icon: HardDrive },
  { to: '/settings', label: '系统配置与审计', icon: Settings },
];

const pageTitle = computed(() => String(route.meta.title || '超管后台'));

onMounted(async () => {
  const me = await adminAuth.fetchMe();
  if (!me) {
    router.replace('/login');
  } else if (me.mustChangePassword) {
    router.replace('/login?forceChange=1');
  }
});

async function handleLogout() {
  await adminAuth.logout();
  router.replace('/login');
}
</script>
