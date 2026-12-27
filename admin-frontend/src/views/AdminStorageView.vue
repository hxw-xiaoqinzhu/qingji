<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">图片与存储空间</h1>
        <p class="text-sm text-zinc-500 mt-0.5">管理 Neon PostgreSQL 中存储的所有图片，一键识别并清理未被任何订单或头像引用的孤儿文件</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadFiles">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button
          class="shadcn-btn-destructive"
          :disabled="summary.orphanCount === 0 || cleaning"
          @click="cleanOrphans"
        >
          <Trash2 class="w-4 h-4 shrink-0" />
          <span>{{ selectedUserId ? `清理该账号孤儿 (${summary.orphanCount})` : `清理孤儿图片 (${summary.orphanCount})` }}</span>
        </button>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <template v-if="loading && !initialized">
        <div v-for="i in 3" :key="i" class="shadcn-card p-4 space-y-2">
          <div class="shadcn-skeleton h-3 w-20" />
          <div class="shadcn-skeleton h-7 w-28" />
        </div>
      </template>
      <template v-else>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">图片总数</div>
          <div class="text-xl font-bold mt-1 tabular-nums">{{ summary.totalCount }} 张</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">数据库图片总占用</div>
          <div class="text-xl font-bold mt-1 tabular-nums">{{ fmtBytes(summary.totalBytes) }}</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">可清理孤儿文件</div>
          <div class="text-xl font-bold mt-1 tabular-nums text-amber-700">
            {{ summary.orphanCount }} 张 · {{ fmtBytes(summary.orphanBytes) }}
          </div>
        </div>
      </template>
    </div>

    <!-- Filter -->
    <div class="shadcn-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg w-fit">
        <button
          v-for="tab in usageTabs"
          :key="tab.value"
          type="button"
          class="px-3 py-1 rounded-md text-xs font-medium transition-colors tabular-nums"
          :class="usageFilter === tab.value ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'"
          @click="usageFilter = tab.value; visibleLimit = 24; closeLightbox()"
        >
          {{ tab.label }} ({{ tab.count }})
        </button>
      </div>
      <select v-model="selectedUserId" class="shadcn-input sm:w-64" @change="loadFiles">
        <option value="">全部账号</option>
        <option v-for="u in usersCache.users" :key="u.id" :value="u.id">
          {{ u.studioName }} (@{{ u.username }})
        </option>
      </select>
    </div>

    <!-- Image Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      <template v-if="loading && files.length === 0">
        <div v-for="i in 8" :key="i" class="shadcn-card overflow-hidden flex flex-col">
          <div class="aspect-[4/3] shadcn-skeleton rounded-none" />
          <div class="p-3 space-y-2">
            <div class="shadcn-skeleton h-3.5 w-3/4" />
            <div class="flex justify-between">
              <div class="shadcn-skeleton h-3 w-20" />
              <div class="shadcn-skeleton h-3 w-12" />
            </div>
          </div>
        </div>
      </template>
      <div v-for="(f, idx) in visibleFiles" v-else :key="f.id" class="shadcn-card shadcn-card-interactive overflow-hidden flex flex-col admin-fade-in">
        <button
          type="button"
          class="aspect-[4/3] bg-zinc-100 overflow-hidden relative block w-full text-left group cursor-zoom-in"
          @click="openLightbox(idx)"
        >
          <img :src="safeUploadUrl(f.url)" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200" loading="lazy" decoding="async" />
          <span
            class="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-medium border backdrop-blur-sm"
            :class="
              f.inUse
                ? 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
                : 'bg-amber-50/95 text-amber-700 border-amber-200'
            "
          >
            {{ f.inUse ? '使用中' : '孤儿文件' }}
          </span>
        </button>
        <div class="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
          <div>
            <div class="font-mono text-zinc-700 truncate" :title="f.filename">{{ f.filename }}</div>
            <div class="text-zinc-500 mt-1 flex items-center justify-between">
              <span class="truncate pr-2">{{ f.owner ? `${f.owner.studioName} (@${f.owner.username})` : '未归属历史图' }}</span>
              <span class="tabular-nums shrink-0">{{ fmtBytes(f.size) }}</span>
            </div>
          </div>
          <div class="pt-2 border-t border-zinc-100 flex items-center justify-between">
            <span class="text-zinc-400 tabular-nums">{{ fmtTime(f.createdAt) }}</span>
            <button class="text-red-600 hover:underline font-medium" @click="deleteFile(f)">删除</button>
          </div>
        </div>
      </div>

      <div v-if="!loading && filteredFiles.length === 0" class="col-span-full shadcn-card py-14 text-center text-sm text-zinc-400">
        <div>{{ usageFilter === 'orphan' ? '太棒了，当前没有可清理的孤儿图片' : '当前没有符合条件的图片文件' }}</div>
        <button
          v-if="usageFilter !== 'all' || selectedUserId"
          type="button"
          class="shadcn-btn-outline h-8 px-3 text-xs mt-3"
          @click="usageFilter = 'all'; selectedUserId = ''; loadFiles()"
        >
          查看全部图片
        </button>
      </div>
    </div>

    <!-- Load More Pagination -->
    <div v-if="filteredFiles.length > visibleLimit" class="flex justify-center pt-1">
      <button type="button" class="shadcn-btn-outline px-6 text-xs" @click="visibleLimit += 24">
        加载更多（已显示 {{ visibleFiles.length }} / {{ filteredFiles.length }} 张）
      </button>
    </div>

    <!-- In-App Image Lightbox Modal -->
    <transition name="admin-modal">
    <div
      v-if="lightboxFile"
      class="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div class="fixed inset-0 bg-black/80 backdrop-blur-sm" @click="closeLightbox" />
      <div class="admin-modal-panel relative z-10 w-full max-w-4xl flex flex-col items-center gap-3">
        <!-- Top Info Bar -->
        <div class="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-white text-xs">
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0"
              :class="lightboxFile.inUse ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'"
            >
              {{ lightboxFile.inUse ? '使用中' : '孤儿文件' }}
            </span>
            <span class="font-mono truncate">{{ lightboxFile.filename }}</span>
            <span class="text-zinc-400 shrink-0 tabular-nums">({{ lightboxIndex + 1 }} / {{ filteredFiles.length }})</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <a
              :href="safeUploadUrl(lightboxFile.url)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
            >
              <ExternalLink class="w-3.5 h-3.5" />
              <span>原图</span>
            </a>
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/20 text-red-300 hover:bg-red-500/35 transition-colors"
              @click="deleteFile(lightboxFile)"
            >
              <Trash2 class="w-3.5 h-3.5" />
              <span>删除</span>
            </button>
            <button
              type="button"
              class="p-1 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
              aria-label="关闭预览"
              @click="closeLightbox"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Stage with Prev/Next -->
        <div class="relative w-full flex items-center justify-center">
          <button
            v-if="filteredFiles.length > 1"
            type="button"
            class="absolute left-2 sm:left-3 z-20 p-2 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition-colors"
            aria-label="上一张"
            @click="stepLightbox(-1)"
          >
            <ChevronLeft class="w-5 h-5" />
          </button>

          <img
            :src="safeUploadUrl(lightboxFile.url)"
            :alt="lightboxFile.filename"
            class="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl bg-black/40"
          />

          <button
            v-if="filteredFiles.length > 1"
            type="button"
            class="absolute right-2 sm:right-3 z-20 p-2 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 transition-colors"
            aria-label="下一张"
            @click="stepLightbox(1)"
          >
            <ChevronRight class="w-5 h-5" />
          </button>
        </div>

        <!-- Meta Footer -->
        <div class="px-4 py-1.5 rounded-full bg-zinc-900/85 border border-white/10 text-[11.5px] text-zinc-300 flex items-center gap-4 tabular-nums">
          <span>归属：{{ lightboxFile.owner ? `${lightboxFile.owner.studioName} (@${lightboxFile.owner.username})` : '未归属历史图' }}</span>
          <span>大小：{{ fmtBytes(lightboxFile.size) }}</span>
          <span>上传：{{ fmtTime(lightboxFile.createdAt) }}</span>
        </div>
      </div>
    </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight, ExternalLink, RefreshCw, Trash2, X } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { useAdminUsersCacheStore } from '@/stores/adminUsersCache';
import { adminConfirm, adminDialogState, adminToast } from '@/composables/useAdminDialog';
import { useAdminShortcuts } from '@/composables/useAdminShortcuts';
import { extractAdminApiError } from '@/utils/apiError';
import { safeUploadUrl } from '@/utils/safeUrl';

const usersCache = useAdminUsersCacheStore();
const loading = ref(true);
const initialized = ref(false);
const cleaning = ref(false);
const files = ref<any[]>([]);
const selectedUserId = ref('');
const usageFilter = ref<'all' | 'inUse' | 'orphan'>('all');
const visibleLimit = ref(24);
const summary = reactive({ totalCount: 0, totalBytes: 0, orphanCount: 0, orphanBytes: 0 });
const lightboxIndex = ref(-1);
let reqSeq = 0;
let abortCtrl: AbortController | null = null;

useAdminShortcuts({ onRefresh: () => void loadFiles() });

const selectedUser = computed(() => usersCache.users.find((u) => u.id === selectedUserId.value) || null);
const usageTabs = computed(() => {
  const inUseCount = files.value.filter((f) => f.inUse).length;
  const orphanCount = files.value.length - inUseCount;
  return [
    { value: 'all' as const, label: '全部', count: files.value.length },
    { value: 'inUse' as const, label: '使用中', count: inUseCount },
    { value: 'orphan' as const, label: '孤儿文件', count: orphanCount },
  ];
});
const filteredFiles = computed(() => {
  if (usageFilter.value === 'inUse') return files.value.filter((f) => f.inUse);
  if (usageFilter.value === 'orphan') return files.value.filter((f) => !f.inUse);
  return files.value;
});
const visibleFiles = computed(() => filteredFiles.value.slice(0, visibleLimit.value));
const lightboxFile = computed(() => (lightboxIndex.value >= 0 ? filteredFiles.value[lightboxIndex.value] || null : null));

function openLightbox(idx: number) {
  lightboxIndex.value = idx;
}

function closeLightbox() {
  lightboxIndex.value = -1;
}

function stepLightbox(delta: number) {
  const len = filteredFiles.value.length;
  if (len <= 1 || lightboxIndex.value < 0) return;
  lightboxIndex.value = (lightboxIndex.value + delta + len) % len;
}

function fmtBytes(bytes?: number) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}
function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm');
}

async function loadFiles() {
  const seq = ++reqSeq;
  abortCtrl?.abort();
  abortCtrl = new AbortController();
  loading.value = true;
  try {
    const { data } = await adminHttp.get('/uploads', {
      params: { userId: selectedUserId.value || undefined },
      signal: abortCtrl.signal,
    });
    if (seq !== reqSeq) return;
    files.value = data.files || [];
    visibleLimit.value = 24;
    Object.assign(summary, data.summary || { totalCount: 0, totalBytes: 0, orphanCount: 0, orphanBytes: 0 });
    if (lightboxIndex.value >= filteredFiles.value.length) {
      lightboxIndex.value = filteredFiles.value.length > 0 ? filteredFiles.value.length - 1 : -1;
    }
  } catch (err: any) {
    if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
    if (seq === reqSeq) adminToast(extractAdminApiError(err, '加载图片存储列表失败'), 'error');
  } finally {
    if (seq === reqSeq) {
      initialized.value = true;
      loading.value = false;
    }
  }
}

async function deleteFile(f: any) {
  const ok = await adminConfirm({
    title: '永久删除图片',
    description: f.inUse
      ? '注意：该图片当前正在被订单或用户头像引用，删除后对应页面将无法显示该图，确定仍要删除吗？'
      : '确定永久删除该图片文件吗？此操作无法撤销。',
    confirmText: '永久删除',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/uploads/${f.id}`);
    adminToast('图片已删除');
    await loadFiles();
  } catch (err) {
    adminToast(extractAdminApiError(err, '删除图片失败'), 'error');
  }
}

async function cleanOrphans() {
  const scoped = selectedUser.value;
  const ok = await adminConfirm({
    title: scoped ? `清理 @${scoped.username} 孤儿图片` : '一键清理孤儿图片',
    description: scoped
      ? `确定清理 ${scoped.studioName} (@${scoped.username}) 名下 ${summary.orphanCount} 张未被任何订单或头像引用的孤儿图片吗？将释放 ${fmtBytes(summary.orphanBytes)} 存储空间。`
      : `确定清理全部 ${summary.orphanCount} 张未被任何订单或头像引用的孤儿图片吗？将释放 ${fmtBytes(summary.orphanBytes)} 数据库空间。`,
    confirmText: '立即清理',
    destructive: true,
  });
  if (!ok) return;
  cleaning.value = true;
  try {
    const { data } = await adminHttp.post('/uploads/clean-orphans', scoped ? { userId: scoped.id } : {});
    const count = Number(data?.deletedCount ?? summary.orphanCount);
    const bytes = Number(data?.freedBytes ?? summary.orphanBytes);
    adminToast(`已清理 ${count} 张孤儿图片，释放 ${fmtBytes(bytes)} 空间`);
    await loadFiles();
  } catch (err) {
    adminToast(extractAdminApiError(err, '清理孤儿图片失败'), 'error');
  } finally {
    cleaning.value = false;
  }
}

function onKeydown(e: KeyboardEvent) {
  if (lightboxIndex.value < 0 || adminDialogState.open) return;
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
  else if (e.key === 'ArrowRight') stepLightbox(1);
}

onMounted(() => {
  void usersCache.ensureLoaded();
  void loadFiles();
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  abortCtrl?.abort();
  window.removeEventListener('keydown', onKeydown);
});
</script>
