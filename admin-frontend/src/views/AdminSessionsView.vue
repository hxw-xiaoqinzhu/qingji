<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">设备与会话管控</h1>
        <p class="text-sm text-zinc-500 mt-0.5">实时监控全平台所有账号的在线设备，支持单设备踢出与全站紧急下线</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadSessions">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button
          class="shadcn-btn-destructive"
          :disabled="sessions.length === 0"
          @click="revokeAllSessions"
        >
          <ShieldAlert class="w-4 h-4 shrink-0" />
          <span>{{ selectedUserId ? `下线该账号全部 (${sessions.length})` : `全站紧急下线 (${sessions.length})` }}</span>
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="shadcn-card p-4 flex flex-col sm:flex-row gap-3">
      <div class="relative flex-1">
        <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="q"
          type="text"
          placeholder="搜索账号、设备型号或 IP 地址..."
          class="shadcn-input shadcn-input-search w-full"
          @input="debouncedLoad"
        />
      </div>
      <select v-model="selectedUserId" class="shadcn-input sm:w-56" @change="loadSessions">
        <option value="">全部账号</option>
        <option v-for="u in users" :key="u.id" :value="u.id">
          {{ u.studioName }} (@{{ u.username }})
        </option>
      </select>
    </div>

    <!-- Sessions Table -->
    <div class="shadcn-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">所属账号</th>
              <th class="py-3 px-4">设备信息 / 设备 ID</th>
              <th class="py-3 px-4">IP / 归属地</th>
              <th class="py-3 px-4">登录时间</th>
              <th class="py-3 px-4">最近活跃</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 text-sm">
            <template v-if="loading && sessions.length === 0">
              <tr v-for="i in 5" :key="i">
                <td class="py-3.5 px-4 space-y-1.5">
                  <div class="shadcn-skeleton h-4 w-28" />
                  <div class="shadcn-skeleton h-3 w-20" />
                </td>
                <td class="py-3.5 px-4 space-y-1.5">
                  <div class="shadcn-skeleton h-4 w-36" />
                  <div class="shadcn-skeleton h-3 w-24" />
                </td>
                <td class="py-3.5 px-4 space-y-1.5">
                  <div class="shadcn-skeleton h-3.5 w-24" />
                  <div class="shadcn-skeleton h-3 w-28" />
                </td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-3.5 w-28" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-3.5 w-28" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-8 w-36 ml-auto rounded-lg" /></td>
              </tr>
            </template>
            <tr v-for="s in sessions" v-else :key="s.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-3.5 px-4">
                <router-link :to="`/users/${s.user.id}`" class="group block">
                  <div class="font-medium text-zinc-950 group-hover:underline">{{ s.user.studioName }}</div>
                  <div class="text-xs font-mono text-zinc-500">@{{ s.user.username }}</div>
                </router-link>
              </td>
              <td class="py-3.5 px-4">
                <div class="inline-flex items-center gap-2 text-zinc-900 font-medium">
                  <MonitorSmartphone class="w-4 h-4 text-zinc-400 shrink-0" />
                  <span>{{ s.deviceLabel || s.deviceInfo }}</span>
                  <span v-if="s.deviceLabel" class="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 text-[11px] font-normal">
                    {{ s.deviceInfo }}
                  </span>
                </div>
                <div v-if="s.deviceId" class="text-[11px] font-mono text-zinc-400 mt-0.5 pl-6">
                  ID: {{ s.deviceId.slice(0, 10) }}
                </div>
              </td>
              <td class="py-3.5 px-4">
                <div class="font-mono text-xs text-zinc-700">{{ s.ip }}</div>
                <div v-if="s.ipLocation" class="text-[11px] text-zinc-500 mt-0.5">{{ s.ipLocation }}</div>
              </td>
              <td class="py-3.5 px-4 text-xs text-zinc-500 tabular-nums">{{ fmtTime(s.createdAt) }}</td>
              <td class="py-3.5 px-4 text-xs text-zinc-700 tabular-nums">{{ fmtTime(s.lastActiveAt) }}</td>
              <td class="py-3.5 px-4 text-right">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    class="shadcn-btn-outline h-8 px-2.5 text-xs"
                    @click="openLabelModal(s)"
                  >
                    备注
                  </button>
                  <button
                    class="shadcn-btn-outline h-8 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                    @click="kickSession(s)"
                  >
                    <LogOut class="w-4 h-4 shrink-0" />
                    <span>踢下线</span>
                  </button>
                  <button
                    class="shadcn-btn-outline h-8 px-2.5 text-xs"
                    title="踢出该用户的全部设备"
                    @click="kickUserAll(s.user)"
                  >
                    踢该账号全部
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && sessions.length === 0">
              <td colspan="6" class="py-12 text-center text-sm text-zinc-400">当前没有活跃的在线设备</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Device Label Modal -->
    <div v-if="labelModal.open" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/40" @click="labelModal.open = false" />
      <div class="relative z-10 w-full max-w-sm shadcn-card p-6 bg-white">
        <h3 class="text-base font-semibold text-zinc-950">设置设备备注</h3>
        <p class="text-xs text-zinc-500 mt-1">给常用设备打个标签（例如：老板的 iPhone 15、工作室 iPad），留空可清除。</p>
        <form class="space-y-4 mt-4" @submit.prevent="saveDeviceLabel">
          <input v-model="labelModal.label" type="text" maxlength="32" class="shadcn-input w-full" placeholder="输入设备备注名..." />
          <div class="flex justify-end gap-2">
            <button type="button" class="shadcn-btn-outline" @click="labelModal.open = false">取消</button>
            <button type="submit" class="shadcn-btn-primary">保存备注</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { LogOut, MonitorSmartphone, RefreshCw, Search, ShieldAlert } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { adminConfirm, adminToast } from '@/composables/useAdminDialog';
import { extractAdminApiError } from '@/utils/apiError';

const loading = ref(true);
const sessions = ref<any[]>([]);
const users = ref<any[]>([]);
const selectedUserId = ref('');
const q = ref('');
const labelModal = reactive({ open: false, sessionId: '', label: '' });

const selectedUser = computed(() => users.value.find((u) => u.id === selectedUserId.value) || null);

function openLabelModal(s: any) {
  labelModal.sessionId = s.id;
  labelModal.label = s.deviceLabel || '';
  labelModal.open = true;
}

async function saveDeviceLabel() {
  try {
    await adminHttp.patch(`/sessions/${labelModal.sessionId}/label`, { label: labelModal.label.trim() });
    labelModal.open = false;
    adminToast('设备备注已更新');
    loadSessions();
  } catch (err) {
    adminToast(extractAdminApiError(err, '更新设备备注失败'), 'error');
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
function debouncedLoad() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => loadSessions(), 250);
}

function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm:ss');
}

async function loadUsers() {
  try {
    const { data } = await adminHttp.get('/users');
    users.value = data.users || [];
  } catch (err) {
    adminToast(extractAdminApiError(err, '加载账号筛选列表失败'), 'error');
  }
}

async function loadSessions() {
  loading.value = true;
  try {
    const { data } = await adminHttp.get('/sessions', {
      params: { userId: selectedUserId.value || undefined, q: q.value.trim() || undefined },
    });
    sessions.value = data.sessions || [];
  } catch (err) {
    adminToast(extractAdminApiError(err, '加载在线设备列表失败'), 'error');
  } finally {
    loading.value = false;
  }
}

async function kickSession(s: any) {
  const ok = await adminConfirm({
    title: '强制下线设备',
    description: `确定强制下线 @${s.user.username} 的设备（${s.deviceInfo} · ${s.ip}）吗？`,
    confirmText: '踢下线',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/sessions/${s.id}`);
    adminToast('已强制下线该设备');
    loadSessions();
  } catch (err) {
    adminToast(extractAdminApiError(err, '强制下线失败'), 'error');
  }
}

async function kickUserAll(u: any) {
  const ok = await adminConfirm({
    title: `踢出 @${u.username} 全部设备`,
    description: `确定将 @${u.username} 的全部在线设备强制下线吗？`,
    confirmText: '全部踢出',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.delete(`/users/${u.id}/sessions`);
    adminToast(`已踢出 @${u.username} 全部设备`);
    loadSessions();
  } catch (err) {
    adminToast(extractAdminApiError(err, '批量下线失败'), 'error');
  }
}

async function revokeAllSessions() {
  const scoped = selectedUser.value;
  const ok = await adminConfirm({
    title: scoped ? `强制下线 @${scoped.username} 全部设备` : '高危操作 · 全站紧急下线',
    description: scoped
      ? `确定强制退出 ${scoped.studioName} (@${scoped.username}) 的全部在线设备吗？`
      : '确定强制退出全平台所有用户的全部登录设备吗？所有用户都需要重新登录。',
    confirmText: scoped ? '确认全部下线' : '确认全站下线',
    destructive: true,
  });
  if (!ok) return;
  try {
    await adminHttp.post('/sessions/revoke-all', scoped ? { userId: scoped.id } : {});
    adminToast(scoped ? `已下线 @${scoped.username} 全部设备` : '已执行全站紧急下线');
    loadSessions();
  } catch (err) {
    adminToast(extractAdminApiError(err, '执行紧急下线失败'), 'error');
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && labelModal.open) labelModal.open = false;
}

onMounted(() => {
  loadUsers();
  loadSessions();
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
  window.removeEventListener('keydown', onKeydown);
});
</script>
