<template>
  <div class="space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">全局账务与订单</h1>
        <p class="text-sm text-zinc-500 mt-0.5">跨账号汇总查看全平台所有订单档期与开支明细，支持按账号筛选和导出 CSV</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadActive">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
        <button class="shadcn-btn-primary" :disabled="exporting" @click="exportCsv">
          <Download class="w-4 h-4 shrink-0" />
          <span>{{ exporting ? '导出中...' : '导出当前 CSV' }}</span>
        </button>
      </div>
    </div>

    <!-- Mode Switch + Filters -->
    <div class="shadcn-card p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
      <div class="flex items-center gap-1 bg-zinc-100 p-1 rounded-lg shrink-0">
        <button
          class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors"
          :class="activeTab === 'orders' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'"
          @click="activeTab = 'orders'; loadActive()"
        >
          全局订单 ({{ orderSummary.count }})
        </button>
        <button
          class="px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors"
          :class="activeTab === 'expenses' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'"
          @click="activeTab = 'expenses'; loadActive()"
        >
          全局开支 ({{ expenseSummary.count }})
        </button>
      </div>

      <div class="relative flex-1">
        <Search class="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref="searchInputRef"
          v-model="q"
          type="text"
          :placeholder="activeTab === 'orders' ? '按 / 搜索客户、标题、地点、账号...' : '按 / 搜索分类、备注、账号...'"
          class="shadcn-input shadcn-input-search w-full"
          @input="debouncedLoad"
        />
      </div>

      <select v-model="selectedUserId" class="shadcn-input lg:w-52" @change="loadActive">
        <option value="">全部账号</option>
        <option v-for="u in usersCache.users" :key="u.id" :value="u.id">
          {{ u.studioName }} (@{{ u.username }})
        </option>
      </select>

      <select v-if="activeTab === 'orders'" v-model="orderStatus" class="shadcn-input lg:w-36" @change="loadActive">
        <option value="ALL">全部状态</option>
        <option value="RESERVED">已预约</option>
        <option value="LOCKED">已锁档</option>
        <option value="COMPLETED">已完成</option>
        <option value="SETTLED">已结清</option>
        <option value="CANCELLED">已取消</option>
      </select>
    </div>

    <!-- Summary Strip -->
    <div v-if="activeTab === 'orders'" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <template v-if="loading && !initialized">
        <div v-for="i in 4" :key="i" class="shadcn-card p-4 space-y-2">
          <div class="shadcn-skeleton h-3 w-16" />
          <div class="shadcn-skeleton h-6 w-24" />
        </div>
      </template>
      <template v-else>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">筛选订单数</div>
          <div class="text-lg font-bold mt-1 tabular-nums">{{ orderSummary.count }}</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">总金额</div>
          <div class="text-lg font-bold mt-1 tabular-nums">¥{{ fmtMoney(orderSummary.totalAmount) }}</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">已实收</div>
          <div class="text-lg font-bold mt-1 tabular-nums text-emerald-700">¥{{ fmtMoney(orderSummary.depositPaid) }}</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">待收尾款</div>
          <div class="text-lg font-bold mt-1 tabular-nums text-amber-700">¥{{ fmtMoney(orderSummary.balanceDue) }}</div>
        </div>
      </template>
    </div>

    <div v-else class="grid grid-cols-2 gap-3">
      <template v-if="loading && !initialized">
        <div v-for="i in 2" :key="i" class="shadcn-card p-4 space-y-2">
          <div class="shadcn-skeleton h-3 w-20" />
          <div class="shadcn-skeleton h-6 w-24" />
        </div>
      </template>
      <template v-else>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">筛选开支笔数</div>
          <div class="text-lg font-bold mt-1 tabular-nums">{{ expenseSummary.count }}</div>
        </div>
        <div class="shadcn-card p-4 admin-fade-in">
          <div class="text-xs text-zinc-500">开支总额</div>
          <div class="text-lg font-bold mt-1 tabular-nums text-red-600">¥{{ fmtMoney(expenseSummary.totalAmount) }}</div>
        </div>
      </template>
    </div>

    <!-- Truncation Notice -->
    <div
      v-if="activeTab === 'orders' ? orderSummary.truncated : expenseSummary.truncated"
      class="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 flex items-center justify-between gap-2"
    >
      <span>
        当前仅展示最新 {{ activeTab === 'orders' ? orderSummary.count : expenseSummary.count }} 条记录（共匹配
        {{ activeTab === 'orders' ? orderSummary.totalMatched : expenseSummary.totalMatched }} 条），点击「导出当前 CSV」可获取全量筛选明细。
      </span>
    </div>

    <!-- Orders Table -->
    <div v-if="activeTab === 'orders'" class="shadcn-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">所属账号</th>
              <th class="py-3 px-4">档期日期</th>
              <th class="py-3 px-4">客户 / 服务</th>
              <th class="py-3 px-4">状态</th>
              <th class="py-3 px-4 text-right">总价</th>
              <th class="py-3 px-4 text-right">已付</th>
              <th class="py-3 px-4 text-right">待收</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <template v-if="loading && orders.length === 0">
              <tr v-for="i in 6" :key="i">
                <td class="py-3 px-4 space-y-1.5"><div class="shadcn-skeleton h-4 w-24" /><div class="shadcn-skeleton h-3 w-16" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-20" /></td>
                <td class="py-3 px-4 space-y-1.5"><div class="shadcn-skeleton h-4 w-36" /><div class="shadcn-skeleton h-3 w-24" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-5 w-14 rounded-full" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
              </tr>
            </template>
            <tr v-for="o in orders" v-else :key="o.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-3 px-4">
                <router-link :to="{ path: `/users/${o.user.id}`, query: { tab: 'orders' } }" class="group block">
                  <div class="font-medium text-zinc-900 group-hover:underline">{{ o.user.studioName }}</div>
                  <div class="text-xs font-mono text-zinc-500">@{{ o.user.username }}</div>
                </router-link>
              </td>
              <td class="py-3 px-4 tabular-nums whitespace-nowrap">
                <div>{{ o.serviceDate }}</div>
                <div class="text-xs text-zinc-400">{{ o.startTime }}-{{ o.endTime }}</div>
              </td>
              <td class="py-3 px-4">
                <div class="font-medium text-zinc-950">{{ o.clientName }} · {{ o.title }}</div>
                <div class="text-xs text-zinc-500">{{ o.location || '未填地点' }}</div>
              </td>
              <td class="py-3 px-4">
                <span class="px-2 py-0.5 rounded-full text-xs border border-zinc-200 bg-zinc-50 text-zinc-700">
                  {{ statusLabel(o.status) }}
                </span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums">¥{{ fmtMoney(o.totalAmount) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-emerald-700 font-medium">¥{{ fmtMoney(o.depositPaid) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-amber-700">¥{{ fmtMoney(o.balanceDue) }}</td>
            </tr>
            <tr v-if="!loading && orders.length === 0">
              <td colspan="7" class="py-12 text-center text-zinc-400">
                <div>暂无符合条件的订单</div>
                <button
                  v-if="q || selectedUserId || orderStatus !== 'ALL'"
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

    <!-- Expenses Table -->
    <div v-else class="shadcn-card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">所属账号</th>
              <th class="py-3 px-4">时间</th>
              <th class="py-3 px-4">分类</th>
              <th class="py-3 px-4 text-right">金额</th>
              <th class="py-3 px-4">备注</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100">
            <template v-if="loading && expenses.length === 0">
              <tr v-for="i in 6" :key="i">
                <td class="py-3 px-4 space-y-1.5"><div class="shadcn-skeleton h-4 w-24" /><div class="shadcn-skeleton h-3 w-16" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-28" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-5 w-16" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-16 ml-auto" /></td>
                <td class="py-3 px-4"><div class="shadcn-skeleton h-4 w-40" /></td>
              </tr>
            </template>
            <tr v-for="e in expenses" v-else :key="e.id" class="hover:bg-zinc-50/70 admin-fade-in">
              <td class="py-3 px-4">
                <router-link :to="{ path: `/users/${e.user.id}`, query: { tab: 'expenses' } }" class="group block">
                  <div class="font-medium text-zinc-900 group-hover:underline">{{ e.user.studioName }}</div>
                  <div class="text-xs font-mono text-zinc-500">@{{ e.user.username }}</div>
                </router-link>
              </td>
              <td class="py-3 px-4 text-xs tabular-nums text-zinc-600">{{ fmtTime(e.incurredAt) }}</td>
              <td class="py-3 px-4">
                <span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-xs">{{ e.category }}</span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums font-medium text-red-600">-¥{{ fmtMoney(e.amount) }}</td>
              <td class="py-3 px-4 text-xs text-zinc-600">{{ e.note || '-' }}</td>
            </tr>
            <tr v-if="!loading && expenses.length === 0">
              <td colspan="5" class="py-12 text-center text-zinc-400">
                <div>暂无符合条件的开支记录</div>
                <button
                  v-if="q || selectedUserId"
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
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import dayjs from 'dayjs';
import { Download, RefreshCw, Search } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { useAdminUsersCacheStore } from '@/stores/adminUsersCache';
import { adminToast } from '@/composables/useAdminDialog';
import { useAdminShortcuts } from '@/composables/useAdminShortcuts';
import { extractAdminApiError } from '@/utils/apiError';

const usersCache = useAdminUsersCacheStore();
const searchInputRef = ref<HTMLInputElement | null>(null);
const loading = ref(true);
const initialized = ref(false);
const exporting = ref(false);
const activeTab = ref<'orders' | 'expenses'>('orders');
const selectedUserId = ref('');
const orderStatus = ref('ALL');
const q = ref('');
let reqSeq = 0;
let abortCtrl: AbortController | null = null;

useAdminShortcuts({ searchRef: searchInputRef, onRefresh: () => void loadActive() });

const orders = ref<any[]>([]);
const orderSummary = reactive({ count: 0, totalMatched: 0, truncated: false, totalAmount: 0, depositPaid: 0, balanceDue: 0 });
const expenses = ref<any[]>([]);
const expenseSummary = reactive({ count: 0, totalMatched: 0, truncated: false, totalAmount: 0 });

let timer: ReturnType<typeof setTimeout> | null = null;
function debouncedLoad() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => loadActive(), 250);
}

function clearFilters() {
  q.value = '';
  selectedUserId.value = '';
  orderStatus.value = 'ALL';
  void loadActive();
}

function fmtMoney(v?: number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function fmtTime(t: string) {
  return dayjs(t).format('YYYY-MM-DD HH:mm');
}
function statusLabel(s: string) {
  const map: Record<string, string> = {
    RESERVED: '已预约',
    LOCKED: '已锁档',
    COMPLETED: '已完成',
    SETTLED: '已结清',
    CANCELLED: '已取消',
  };
  return map[s] || s;
}

async function loadOrders(signal?: AbortSignal) {
  const { data } = await adminHttp.get('/orders', {
    params: {
      userId: selectedUserId.value || undefined,
      status: orderStatus.value,
      q: q.value.trim() || undefined,
    },
    signal,
  });
  orders.value = data.orders || [];
  Object.assign(orderSummary, {
    count: 0,
    totalMatched: 0,
    truncated: false,
    totalAmount: 0,
    depositPaid: 0,
    balanceDue: 0,
    ...(data.summary || {}),
  });
}

async function loadExpenses(signal?: AbortSignal) {
  const { data } = await adminHttp.get('/expenses', {
    params: {
      userId: selectedUserId.value || undefined,
      q: q.value.trim() || undefined,
    },
    signal,
  });
  expenses.value = data.expenses || [];
  Object.assign(expenseSummary, {
    count: 0,
    totalMatched: 0,
    truncated: false,
    totalAmount: 0,
    ...(data.summary || {}),
  });
}

async function loadActive() {
  const seq = ++reqSeq;
  abortCtrl?.abort();
  abortCtrl = new AbortController();
  loading.value = true;
  try {
    if (activeTab.value === 'orders') await loadOrders(abortCtrl.signal);
    else await loadExpenses(abortCtrl.signal);
  } catch (err: any) {
    if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
    if (seq === reqSeq) adminToast(extractAdminApiError(err, '加载账务数据失败'), 'error');
  } finally {
    if (seq === reqSeq) {
      initialized.value = true;
      loading.value = false;
    }
  }
}

async function exportCsv() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    const res = await adminHttp.get('/export', {
      params: {
        type: activeTab.value,
        userId: selectedUserId.value || undefined,
        status: activeTab.value === 'orders' ? orderStatus.value : undefined,
        q: q.value.trim() || undefined,
      },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qingji-${activeTab.value}-${dayjs().format('YYYYMMDD')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    adminToast('CSV 明细已开始下载');
  } catch (err) {
    adminToast(extractAdminApiError(err, '导出 CSV 失败'), 'error');
  } finally {
    exporting.value = false;
  }
}

onMounted(() => {
  void usersCache.ensureLoaded();
  void loadActive();
});

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
  abortCtrl?.abort();
});
</script>
