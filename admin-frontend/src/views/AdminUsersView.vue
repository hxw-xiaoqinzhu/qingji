<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">用户与全账号数据</h1>
        <p class="text-sm text-zinc-500 mt-0.5">查看并管理所有注册账号，点击「查看数据」进入独立页面进行完整增删改查</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadUsers">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button class="shadcn-btn-primary" @click="openCreateModal">
          <UserPlus class="w-4 h-4 shrink-0" />
          <span>创建账号</span>
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="shadcn-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <div class="relative flex-1">
        <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          placeholder="按 / 搜索用户名、工作室名称或手机号..."
          class="shadcn-input shadcn-input-search w-full"
          @input="debouncedLoad"
        />
      </div>
      <div class="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg shrink-0">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          class="px-3 py-1 rounded-md text-xs font-medium transition-colors"
          :class="statusFilter === opt.value ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'"
          @click="statusFilter = opt.value; loadUsers()"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Users Table -->
    <div class="shadcn-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">账号 / 工作室</th>
              <th class="py-3 px-4">状态</th>
              <th class="py-3 px-4 text-right">订单 / 客户</th>
              <th class="py-3 px-4 text-right">营收 / 实收</th>
              <th class="py-3 px-4 text-right">开支</th>
              <th class="py-3 px-4 text-right">在线设备</th>
              <th class="py-3 px-4">注册时间</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 text-sm">
            <template v-if="loading && users.length === 0">
              <tr v-for="i in 5" :key="i">
                <td class="py-3.5 px-4 space-y-1.5">
                  <div class="shadcn-skeleton h-4 w-28" />
                  <div class="shadcn-skeleton h-3 w-20" />
                </td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-5 w-12 rounded-full" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-4 w-20 ml-auto" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-5 w-12 ml-auto" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-3.5 w-20" /></td>
                <td class="py-3.5 px-4"><div class="shadcn-skeleton h-8 w-40 ml-auto rounded-lg" /></td>
              </tr>
            </template>
            <tr v-for="u in users" v-else :key="u.id" class="hover:bg-zinc-50/70 transition-colors admin-fade-in">
              <td class="py-3.5 px-4">
                <router-link :to="`/users/${u.id}`" class="font-medium text-zinc-950 hover:underline inline-block">
                  {{ u.studioName }}
                </router-link>
                <div class="text-xs text-zinc-500 flex items-center gap-2 mt-0.5">
                  <button
                    type="button"
                    class="font-mono hover:text-zinc-900 transition-colors"
                    title="点击复制用户名"
                    @click="copyQuick(u.username, '用户名')"
                  >
                    @{{ u.username }}
                  </button>
                  <button
                    v-if="u.phone"
                    type="button"
                    class="hover:text-zinc-900 transition-colors tabular-nums"
                    title="点击复制手机号"
                    @click="copyQuick(u.phone, '手机号')"
                  >
                    {{ u.phone }}
                  </button>
                </div>
              </td>
              <td class="py-3.5 px-4">
                <span
                  v-if="!u.disabled"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                >
                  正常
                </span>
                <span
                  v-else
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200"
                >
                  已禁用
                </span>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <div class="font-medium text-zinc-950">{{ u.stats.ordersCount }} 单</div>
                <div class="text-xs text-zinc-500">{{ u.stats.clientsCount }} 位客户</div>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <div class="font-medium text-zinc-950">¥{{ fmtMoney(u.stats.revenue) }}</div>
                <div class="text-xs text-emerald-700">实收 ¥{{ fmtMoney(u.stats.received) }}</div>
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums text-zinc-600">
                ¥{{ fmtMoney(u.stats.expenses) }}
              </td>
              <td class="py-3.5 px-4 text-right tabular-nums">
                <router-link
                  v-if="u.stats.activeSessionsCount > 0"
                  :to="{ path: `/users/${u.id}`, query: { tab: 'sessions' } }"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:opacity-85 transition-opacity"
                  title="点击进入在线设备管理"
                >
                  <MonitorSmartphone class="w-3 h-3" />
                  {{ u.stats.activeSessionsCount }} 台
                </router-link>
                <span v-else class="text-xs text-zinc-400">离线</span>
              </td>
              <td class="py-3.5 px-4 text-xs text-zinc-500 tabular-nums">
                {{ fmtDate(u.createdAt) }}
              </td>
              <td class="py-3.5 px-4 text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <router-link :to="`/users/${u.id}`" class="shadcn-btn-primary h-8 px-3 text-xs">
                    <Eye class="w-4 h-4 shrink-0" />
                    <span>查看数据</span>
                  </router-link>
                  <button
                    class="shadcn-icon-btn w-8 h-8"
                    title="重置密码"
                    @click="openResetPwd(u)"
                  >
                    <KeyRound class="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    class="shadcn-icon-btn w-8 h-8"
                    :class="u.disabled ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50' : 'text-amber-700 border-amber-200 hover:bg-amber-50'"
                    :title="u.disabled ? '启用账号' : '禁用并踢下线'"
                    @click="toggleStatus(u)"
                  >
                    <Ban v-if="!u.disabled" class="w-4 h-4 shrink-0" />
                    <CheckCircle2 v-else class="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    class="shadcn-icon-btn w-8 h-8 text-red-600 hover:bg-red-50 hover:border-red-200"
                    title="删除账号"
                    @click="openDeleteUser(u)"
                  >
                    <Trash2 class="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && users.length === 0">
              <td colspan="8" class="py-12 text-center text-sm text-zinc-400">
                <div>没有找到匹配的账号</div>
                <button
                  v-if="searchQuery || statusFilter !== 'all'"
                  type="button"
                  class="shadcn-btn-outline h-8 px-3 text-xs mt-3"
                  @click="clearFilters"
                >
                  清空筛选条件
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create User Modal -->
    <AdminModal
      v-model:open="createModalOpen"
      title="手动创建新账号"
      subtitle="即使关闭了公开注册，超管仍可在此为新化妆师开通账号"
      :busy="modalSubmitting"
    >
      <form class="space-y-3.5" @submit.prevent="submitCreateUser">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">登录用户名 *</label>
          <input v-model="createForm.username" type="text" autocomplete="off" required minlength="2" class="shadcn-input w-full" placeholder="例如: studio_anna" />
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">初始密码 *</label>
          <div class="relative">
            <input
              v-model="createForm.password"
              :type="showCreatePwd ? 'text' : 'password'"
              autocomplete="new-password"
              required
              minlength="6"
              class="shadcn-input w-full pr-9"
              placeholder="至少 6 位"
            />
            <button
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              :aria-label="showCreatePwd ? '隐藏密码' : '显示密码'"
              @click="showCreatePwd = !showCreatePwd"
            >
              <EyeOff v-if="showCreatePwd" class="w-4 h-4" />
              <Eye v-else class="w-4 h-4" />
            </button>
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">工作室名称</label>
          <input v-model="createForm.studioName" type="text" class="shadcn-input w-full" placeholder="晴记工作室" />
        </div>
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">手机号（可选）</label>
          <input v-model="createForm.phone" type="text" class="shadcn-input w-full" placeholder="选填" />
        </div>
        <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" :disabled="modalSubmitting" class="shadcn-btn-outline" @click="createModalOpen = false">取消</button>
          <button type="submit" :disabled="modalSubmitting" class="shadcn-btn-primary">
            {{ modalSubmitting ? '创建中...' : '确认创建' }}
          </button>
        </div>
      </form>
    </AdminModal>

    <!-- Reset Password Modal -->
    <AdminModal
      :open="Boolean(resetPwdTarget)"
      title="重置账号密码"
      :subtitle="resetPwdTarget ? `重置 @${resetPwdTarget.username} 密码后其全部在线设备将强制下线` : ''"
      :busy="modalSubmitting"
      @update:open="(v) => !v && (resetPwdTarget = null)"
    >
      <form v-if="resetPwdTarget" class="space-y-4" @submit.prevent="submitResetPwd">
        <div>
          <label class="block text-xs font-medium text-zinc-700 mb-1">新密码 *</label>
          <div class="relative">
            <input
              v-model="newPwdValue"
              :type="showResetPwd ? 'text' : 'password'"
              autocomplete="new-password"
              required
              minlength="6"
              class="shadcn-input w-full pr-9"
              placeholder="输入 6 位以上新密码"
            />
            <button
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
              :aria-label="showResetPwd ? '隐藏密码' : '显示密码'"
              @click="showResetPwd = !showResetPwd"
            >
              <EyeOff v-if="showResetPwd" class="w-4 h-4" />
              <Eye v-else class="w-4 h-4" />
            </button>
          </div>
        </div>
        <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
        <div class="flex justify-end gap-2">
          <button type="button" :disabled="modalSubmitting" class="shadcn-btn-outline" @click="resetPwdTarget = null">取消</button>
          <button type="submit" :disabled="modalSubmitting" class="shadcn-btn-primary">
            {{ modalSubmitting ? '重置中...' : '确认重置' }}
          </button>
        </div>
      </form>
    </AdminModal>

    <!-- Permanent Delete User Modal -->
    <AdminModal
      :open="Boolean(deleteTarget)"
      title="危险操作 · 永久删除账号"
      :busy="modalSubmitting"
      @update:open="(v) => !v && (deleteTarget = null)"
    >
      <template v-if="deleteTarget">
        <p class="text-xs text-zinc-600 leading-relaxed">
          将永久删除 <span class="font-mono font-semibold text-zinc-950">{{ deleteTarget.username }}</span> 及其名下所有订单、收支、客户、提醒与上传图片，无法恢复！
        </p>
        <form class="space-y-4 mt-4" @submit.prevent="submitDeleteUser">
          <div>
            <label class="block text-xs font-medium text-zinc-700 mb-1">
              请输入用户名 <span class="font-mono font-semibold">{{ deleteTarget.username }}</span> 以确认删除
            </label>
            <input v-model="deleteConfirmInput" type="text" required class="shadcn-input w-full" :placeholder="deleteTarget.username" />
          </div>
          <div v-if="modalError" class="text-xs text-red-600">{{ modalError }}</div>
          <div class="flex justify-end gap-2">
            <button type="button" :disabled="modalSubmitting" class="shadcn-btn-outline" @click="deleteTarget = null">取消</button>
            <button
              type="submit"
              :disabled="modalSubmitting || deleteConfirmInput !== deleteTarget.username"
              class="shadcn-btn-destructive"
            >
              {{ modalSubmitting ? '删除中...' : '永久删除' }}
            </button>
          </div>
        </form>
      </template>
    </AdminModal>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MonitorSmartphone,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import AdminModal from '@/components/AdminModal.vue';
import { useAdminUsersCacheStore } from '@/stores/adminUsersCache';
import { adminConfirm, adminToast } from '@/composables/useAdminDialog';
import { useAdminShortcuts } from '@/composables/useAdminShortcuts';
import { extractAdminApiError } from '@/utils/apiError';
import { copyAdminText } from '@/utils/safeUrl';

const usersCache = useAdminUsersCacheStore();
const searchInputRef = ref<HTMLInputElement | null>(null);
const loading = ref(true);
const users = ref<any[]>([]);
const searchQuery = ref('');
const statusFilter = ref<'all' | 'active' | 'disabled'>('all');
let reqSeq = 0;
let abortCtrl: AbortController | null = null;

useAdminShortcuts({ searchRef: searchInputRef, onRefresh: () => void loadUsers() });

const statusOptions: Array<{ value: 'all' | 'active' | 'disabled'; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '正常' },
  { value: 'disabled', label: '已禁用' },
];

const createModalOpen = ref(false);
const showCreatePwd = ref(false);
const createForm = reactive({ username: '', password: '', studioName: '', phone: '' });
const resetPwdTarget = ref<any>(null);
const showResetPwd = ref(false);
const newPwdValue = ref('');
const deleteTarget = ref<any>(null);
const deleteConfirmInput = ref('');
const modalSubmitting = ref(false);
const modalError = ref('');

let searchTimer: ReturnType<typeof setTimeout> | null = null;
function debouncedLoad() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadUsers(), 250);
}

function openCreateModal() {
  modalError.value = '';
  showCreatePwd.value = false;
  createModalOpen.value = true;
}

function fmtMoney(v?: number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function fmtDate(t: string) {
  return dayjs(t).format('YYYY-MM-DD');
}

async function copyQuick(val: string, label: string) {
  const ok = await copyAdminText(val);
  adminToast(ok ? `已复制${label}：${val}` : '复制失败', ok ? 'success' : 'error');
}

function clearFilters() {
  searchQuery.value = '';
  statusFilter.value = 'all';
  void loadUsers();
}

async function loadUsers() {
  const seq = ++reqSeq;
  abortCtrl?.abort();
  abortCtrl = new AbortController();
  loading.value = true;
  try {
    const { data } = await adminHttp.get('/users', {
      params: { q: searchQuery.value.trim(), status: statusFilter.value },
      signal: abortCtrl.signal,
    });
    if (seq !== reqSeq) return;
    users.value = data.users || [];
  } catch (err: any) {
    if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
    if (seq === reqSeq) adminToast(extractAdminApiError(err, '加载账号列表失败'), 'error');
  } finally {
    if (seq === reqSeq) loading.value = false;
  }
}

async function toggleStatus(u: any) {
  const nextDisabled = !u.disabled;
  const ok = await adminConfirm({
    title: nextDisabled ? `禁用账号 @${u.username}` : `重新启用账号 @${u.username}`,
    description: nextDisabled
      ? `禁用后将立即强制下线 @${u.username} 的全部在线设备，且该账号将无法继续登录。`
      : `启用后 @${u.username} 将恢复正常登录与使用权限。`,
    confirmText: nextDisabled ? '确认禁用' : '确认启用',
    destructive: nextDisabled,
  });
  if (!ok) return;
  try {
    await adminHttp.patch(`/users/${u.id}/status`, { disabled: nextDisabled });
    usersCache.invalidate();
    adminToast(nextDisabled ? `已禁用账号 @${u.username}` : `已启用账号 @${u.username}`);
    loadUsers();
  } catch (err) {
    adminToast(extractAdminApiError(err, '更新账号状态失败'), 'error');
  }
}

async function submitCreateUser() {
  modalError.value = '';
  modalSubmitting.value = true;
  try {
    const username = createForm.username.trim();
    await adminHttp.post('/users', {
      username,
      password: createForm.password,
      studioName: createForm.studioName.trim() || undefined,
      phone: createForm.phone.trim() || null,
    });
    createModalOpen.value = false;
    createForm.username = '';
    createForm.password = '';
    createForm.studioName = '';
    createForm.phone = '';
    usersCache.invalidate();
    adminToast(`已创建账号 @${username}`);
    loadUsers();
  } catch (err) {
    modalError.value = extractAdminApiError(err, '创建失败');
  } finally {
    modalSubmitting.value = false;
  }
}

function openResetPwd(u: any) {
  resetPwdTarget.value = u;
  newPwdValue.value = '';
  showResetPwd.value = false;
  modalError.value = '';
}

async function submitResetPwd() {
  if (!resetPwdTarget.value) return;
  modalError.value = '';
  modalSubmitting.value = true;
  const targetName = resetPwdTarget.value.username;
  try {
    await adminHttp.post(`/users/${resetPwdTarget.value.id}/reset-password`, { newPassword: newPwdValue.value });
    resetPwdTarget.value = null;
    adminToast(`已重置 @${targetName} 密码并强制下线其设备`);
    loadUsers();
  } catch (err) {
    modalError.value = extractAdminApiError(err, '重置失败');
  } finally {
    modalSubmitting.value = false;
  }
}

function openDeleteUser(u: any) {
  deleteTarget.value = u;
  deleteConfirmInput.value = '';
  modalError.value = '';
}

async function submitDeleteUser() {
  if (!deleteTarget.value) return;
  modalError.value = '';
  modalSubmitting.value = true;
  const targetName = deleteTarget.value.username;
  try {
    await adminHttp.delete(`/users/${deleteTarget.value.id}`, {
      data: { confirmUsername: deleteConfirmInput.value },
    });
    deleteTarget.value = null;
    usersCache.invalidate();
    adminToast(`已永久删除账号 @${targetName}`);
    loadUsers();
  } catch (err) {
    modalError.value = extractAdminApiError(err, '删除失败');
  } finally {
    modalSubmitting.value = false;
  }
}

onMounted(() => {
  loadUsers();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
  abortCtrl?.abort();
});
</script>
