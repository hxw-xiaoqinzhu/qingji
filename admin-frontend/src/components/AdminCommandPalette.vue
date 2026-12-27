<template>
  <transition name="admin-modal">
    <div
      v-if="open"
      class="fixed inset-0 z-[95] flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="快捷指令面板"
    >
      <div class="fixed inset-0 bg-black/45 backdrop-blur-[2px]" @click="close" />
      <div
        class="admin-modal-panel relative z-10 w-full max-w-[560px] bg-white border border-zinc-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <!-- Search Input Row -->
        <div class="flex items-center gap-2.5 px-4 h-12 border-b border-zinc-200">
          <Search class="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            placeholder="搜索页面、切换主题、快捷操作或输入账号名直达..."
            class="flex-1 bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
            @keydown.down.prevent="moveSelection(1)"
            @keydown.up.prevent="moveSelection(-1)"
            @keydown.enter="onEnterKey"
            @keydown.escape.prevent="close"
          />
          <kbd class="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-zinc-200 bg-zinc-50 text-[10px] font-mono text-zinc-500">
            ESC
          </kbd>
        </div>

        <!-- Result List -->
        <div ref="listRef" class="max-h-[380px] overflow-y-auto p-2 space-y-2">
          <template v-if="flatItems.length > 0">
            <div v-for="group in groupedItems" :key="group.title" class="space-y-0.5">
              <div class="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                {{ group.title }}
              </div>
              <button
                v-for="item in group.items"
                :key="item.id"
                :data-cmd-idx="item.flatIndex"
                type="button"
                class="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left text-[13px] transition-colors"
                :class="
                  item.flatIndex === activeIndex
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                "
                @mouseenter="activeIndex = item.flatIndex"
                @click="executeItem(item)"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <component :is="item.icon" class="w-4 h-4 shrink-0 opacity-85" />
                  <div class="min-w-0">
                    <div class="font-medium truncate">{{ item.label }}</div>
                    <div
                      v-if="item.hint"
                      class="text-[11px] truncate"
                      :class="item.flatIndex === activeIndex ? 'opacity-75' : 'text-zinc-400'"
                    >
                      {{ item.hint }}
                    </div>
                  </div>
                </div>
                <span
                  v-if="item.badge"
                  class="text-[10.5px] px-1.5 py-0.5 rounded font-mono shrink-0"
                  :class="
                    item.flatIndex === activeIndex
                      ? 'cmd-badge-active bg-white/15 text-current'
                      : 'bg-zinc-100 text-zinc-500'
                  "
                >
                  {{ item.badge }}
                </span>
              </button>
            </div>
          </template>

          <div v-else class="py-10 text-center text-xs text-zinc-400">
            未找到匹配指令或账号
          </div>
        </div>

        <!-- Footer Hints -->
        <div class="px-4 py-2 border-t border-zinc-200 bg-zinc-50/80 flex items-center justify-between text-[11px] text-zinc-400">
          <div class="flex items-center gap-3">
            <span>↑↓ 选择</span>
            <span>↵ 执行</span>
            <span>ESC 关闭</span>
          </div>
          <span>{{ usersCache.loading ? '正在索引账号...' : `已索引 ${usersCache.users.length} 个工作室账号` }}</span>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue';
import { useRouter } from 'vue-router';
import {
  ExternalLink,
  HardDrive,
  LayoutDashboard,
  MonitorSmartphone,
  Moon,
  ReceiptText,
  RefreshCw,
  Search,
  Settings,
  Snowflake,
  Sparkles,
  Sun,
  UserCheck,
  Users,
} from 'lucide-vue-next';
import { useAdminThemeStore, type AdminThemeId } from '@/stores/adminTheme';
import { useAdminUsersCacheStore } from '@/stores/adminUsersCache';
import { adminToast } from '@/composables/useAdminDialog';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  badge?: string;
  keywords: string;
  icon: Component;
  action: () => void | Promise<void>;
}

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ (e: 'update:open', val: boolean): void }>();

const router = useRouter();
const adminTheme = useAdminThemeStore();
const usersCache = useAdminUsersCacheStore();
const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLElement | null>(null);
const query = ref('');
const activeIndex = ref(0);

function close() {
  emit('update:open', false);
}

async function switchTheme(t: AdminThemeId, title: string) {
  await adminTheme.setTheme(t);
  adminToast(`已切换主题：${title}`);
}

const baseItems = computed<PaletteItem[]>(() => [
  {
    id: 'nav-dashboard',
    group: '快捷导航',
    label: '工作台总览',
    hint: '全局 KPI、30 天趋势图与各账号数据汇总',
    badge: 'Dashboard',
    keywords: 'dashboard 工作台 总览 首页 统计 营收',
    icon: LayoutDashboard,
    action: () => {
      void router.push('/dashboard');
    },
  },
  {
    id: 'nav-users',
    group: '快捷导航',
    label: '用户与全账号数据',
    hint: '搜索、创建、禁用或穿透管理账号数据',
    badge: 'Users',
    keywords: 'users 用户 账号 工作室 创建 密码',
    icon: Users,
    action: () => {
      void router.push('/users');
    },
  },
  {
    id: 'nav-sessions',
    group: '快捷导航',
    label: '设备与会话管控',
    hint: '查看在线设备、备注与紧急踢下线',
    badge: 'Sessions',
    keywords: 'sessions 设备 会话 在线 下线 踢出 ip',
    icon: MonitorSmartphone,
    action: () => {
      void router.push('/sessions');
    },
  },
  {
    id: 'nav-ledger',
    group: '快捷导航',
    label: '全局账务与订单',
    hint: '跨账号查询订单档期、开支与导出 CSV',
    badge: 'Ledger',
    keywords: 'ledger 账务 订单 开支 导出 csv 财务',
    icon: ReceiptText,
    action: () => {
      void router.push('/ledger');
    },
  },
  {
    id: 'nav-storage',
    group: '快捷导航',
    label: '图片与存储空间',
    hint: '预览全部图片并清理未引用孤儿文件',
    badge: 'Storage',
    keywords: 'storage 图片 存储 孤儿 清理 空间',
    icon: HardDrive,
    action: () => {
      void router.push('/storage');
    },
  },
  {
    id: 'nav-settings',
    group: '快捷导航',
    label: '系统配置与审计',
    hint: '维护模式、公告、数据体检、全库备份与风控日志',
    badge: 'Settings',
    keywords: 'settings 配置 设置 维护 公告 备份 体检 审计 主题',
    icon: Settings,
    action: () => {
      void router.push('/settings');
    },
  },
  {
    id: 'open-h5',
    group: '快捷操作',
    label: '在新标签页打开 H5 用户端',
    hint: '/calendar',
    badge: 'H5',
    keywords: 'h5 用户端 前台 手机 日历',
    icon: ExternalLink,
    action: () => {
      window.open('/calendar', '_blank', 'noopener,noreferrer');
    },
  },
  {
    id: 'refresh-users-index',
    group: '快捷操作',
    label: '刷新工作室账号索引缓存',
    hint: '强制从后端同步最新工作室账号列表',
    badge: 'Sync',
    keywords: 'refresh sync 刷新 同步 缓存',
    icon: RefreshCw,
    action: async () => {
      await usersCache.ensureLoaded(true);
      adminToast(`已同步 ${usersCache.users.length} 个工作室账号`);
    },
  },
  ...(adminTheme.isChristmas
    ? [
        {
          id: 'toggle-snow',
          group: '外观主题',
          label: adminTheme.snowEnabled ? '关闭圣诞飘雪动画' : '开启圣诞飘雪动画',
          badge: adminTheme.snowEnabled ? '已开' : '已关',
          keywords: 'snow 飘雪 特效 圣诞',
          icon: Snowflake,
          action: () => {
            adminTheme.setSnowEnabled(!adminTheme.snowEnabled);
            adminToast(adminTheme.snowEnabled ? '已开启圣诞飘雪 ❄️' : '已关闭圣诞飘雪');
          },
        } as PaletteItem,
      ]
    : []),
  {
    id: 'theme-light',
    group: '外观主题',
    label: '切换为极简白主题',
    badge: adminTheme.theme === 'light' ? '当前' : 'Light',
    keywords: 'theme light 极简白 浅色 亮色 主题',
    icon: Sun,
    action: () => switchTheme('light', '☀️ 极简白'),
  },
  {
    id: 'theme-dark',
    group: '外观主题',
    label: '切换为曜石黑主题',
    badge: adminTheme.theme === 'dark' ? '当前' : 'Dark',
    keywords: 'theme dark 曜石黑 深色 暗黑 主题',
    icon: Moon,
    action: () => switchTheme('dark', '🌙 曜石黑'),
  },
  {
    id: 'theme-christmas',
    group: '外观主题',
    label: '切换为圣诞星夜限定主题',
    badge: adminTheme.theme === 'christmas' ? '当前' : 'Christmas',
    keywords: 'theme christmas 圣诞 星夜 飘雪 限定 主题',
    icon: Sparkles,
    action: () => switchTheme('christmas', '🎄 圣诞限定'),
  },
]);

const userItems = computed<PaletteItem[]>(() =>
  usersCache.users.map((u) => ({
    id: `user-${u.id}`,
    group: '直达账号数据',
    label: u.studioName || u.username,
    hint: `@${u.username}`,
    badge: u.disabled ? '已禁用' : '查看数据',
    keywords: `${u.studioName} ${u.username} 账号 工作室`,
    icon: UserCheck,
    action: () => {
      void router.push(`/users/${u.id}`);
    },
  }))
);

const flatItems = computed(() => {
  const kw = query.value.trim().toLowerCase();
  const all = [...baseItems.value, ...userItems.value];
  const matched = kw
    ? all.filter(
        (item) =>
          item.label.toLowerCase().includes(kw) ||
          (item.hint || '').toLowerCase().includes(kw) ||
          item.keywords.toLowerCase().includes(kw)
      )
    : [...baseItems.value, ...userItems.value.slice(0, 6)];
  return matched.map((item, idx) => ({ ...item, flatIndex: idx }));
});

const groupedItems = computed(() => {
  const map = new Map<string, Array<PaletteItem & { flatIndex: number }>>();
  for (const item of flatItems.value) {
    if (!map.has(item.group)) map.set(item.group, []);
    map.get(item.group)!.push(item);
  }
  return Array.from(map.entries()).map(([title, items]) => ({ title, items }));
});

watch(flatItems, (list) => {
  if (activeIndex.value >= list.length) {
    activeIndex.value = Math.max(0, list.length - 1);
  }
});

watch(activeIndex, async (idx) => {
  await nextTick();
  const btn = listRef.value?.querySelector(`[data-cmd-idx="${idx}"]`) as HTMLElement | null;
  btn?.scrollIntoView({ block: 'nearest' });
});

watch(
  () => props.open,
  async (val) => {
    if (val) {
      query.value = '';
      activeIndex.value = 0;
      void usersCache.ensureLoaded();
      await nextTick();
      inputRef.value?.focus();
    }
  }
);

function moveSelection(delta: number) {
  const len = flatItems.value.length;
  if (!len) return;
  activeIndex.value = (activeIndex.value + delta + len) % len;
}

function executeItem(item: PaletteItem) {
  close();
  void item.action();
}

function onEnterKey(e: KeyboardEvent) {
  if (e.isComposing || e.keyCode === 229) return;
  e.preventDefault();
  const target = flatItems.value[activeIndex.value];
  if (target) executeItem(target);
}

function onGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    emit('update:open', !props.open);
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown));
</script>
