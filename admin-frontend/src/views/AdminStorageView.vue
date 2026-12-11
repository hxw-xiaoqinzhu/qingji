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
          <span>清理孤儿图片 ({{ summary.orphanCount }})</span>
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
    <div class="shadcn-card p-4 flex items-center gap-3">
      <select v-model="selectedUserId" class="shadcn-input w-64" @change="loadFiles">
        <option value="">全部账号</option>
        <option v-for="u in users" :key="u.id" :value="u.id">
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
      <div v-for="f in files" v-else :key="f.id" class="shadcn-card overflow-hidden flex flex-col admin-fade-in">
        <a :href="f.url" target="_blank" class="aspect-[4/3] bg-zinc-100 overflow-hidden relative block">
          <img :src="f.url" class="w-full h-full object-cover" loading="lazy" />
          <span
            class="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-medium border"
            :class="
              f.inUse
                ? 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
                : 'bg-amber-50/95 text-amber-700 border-amber-200'
            "
          >
            {{ f.inUse ? '使用中' : '孤儿文件' }}
          </span>
        </a>
        <div class="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
          <div>
            <div class="font-mono text-zinc-700 truncate" :title="f.filename">{{ f.filename }}</div>
            <div class="text-zinc-500 mt-1 flex items-center justify-between">
              <span>{{ f.owner ? `${f.owner.studioName} (@${f.owner.username})` : '未归属历史图' }}</span>
              <span class="tabular-nums">{{ fmtBytes(f.size) }}</span>
            </div>
          </div>
          <div class="pt-2 border-t border-zinc-100 flex items-center justify-between">
            <span class="text-zinc-400 tabular-nums">{{ fmtTime(f.createdAt) }}</span>
            <button class="text-red-600 hover:underline font-medium" @click="deleteFile(f)">删除</button>
          </div>
        </div>
      </div>

      <div v-if="!loading && files.length === 0" class="col-span-full shadcn-card py-14 text-center text-sm text-zinc-400">
        当前没有上传的图片文件
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { RefreshCw, Trash2 } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { adminConfirm, adminToast } from '@/composables/useAdminDialog';

const loading = ref(true);
const initialized = ref(false);
const cleaning = ref(false);
const files = ref<any[]>([]);
const users = ref<any[]>([]);
const selectedUserId = ref('');
const summary = reactive({ totalCount: 0, totalBytes: 0, orphanCount: 0, orphanBytes: 0 });

function fmtBytes(bytes?: number) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}
function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm');
}

async function loadUsers() {
  const { data } = await adminHttp.get('/users');
  users.value = data.users || [];
}

async function loadFiles() {
  loading.value = true;
  try {
    const { data } = await adminHttp.get('/uploads', {
      params: { userId: selectedUserId.value || undefined },
    });
    files.value = data.files || [];
    Object.assign(summary, data.summary || { totalCount: 0, totalBytes: 0, orphanCount: 0, orphanBytes: 0 });
  } finally {
    initialized.value = true;
    loading.value = false;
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
  await adminHttp.delete(`/uploads/${f.id}`);
  adminToast('图片已删除');
  loadFiles();
}

async function cleanOrphans() {
  const ok = await adminConfirm({
    title: '一键清理孤儿图片',
    description: `确定清理全部 ${summary.orphanCount} 张未被任何订单或头像引用的孤儿图片吗？将释放 ${fmtBytes(summary.orphanBytes)} 数据库空间。`,
    confirmText: '立即清理',
    destructive: true,
  });
  if (!ok) return;
  cleaning.value = true;
  try {
    await adminHttp.post('/uploads/clean-orphans');
    adminToast('孤儿图片清理完成');
    await loadFiles();
  } finally {
    cleaning.value = false;
  }
}

onMounted(() => {
  loadUsers();
  loadFiles();
});
</script>
