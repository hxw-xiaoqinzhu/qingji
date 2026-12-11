<template>
  <div class="space-y-6">
    <!-- Header Row -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight text-zinc-950">全局工作台</h1>
        <p class="text-sm text-zinc-500 mt-0.5">实时汇总所有账号的营收、订单、在线设备与系统运行状态</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="shadcn-btn-outline" :disabled="loading" @click="loadData">
          <RefreshCw class="w-4 h-4 shrink-0" :class="{ 'animate-spin': loading }" />
          <span>刷新数据</span>
        </button>
        <router-link to="/users" class="shadcn-btn-primary">
          <Users class="w-4 h-4 shrink-0" />
          <span>查看全部账号数据</span>
        </router-link>
      </div>
    </div>

    <!-- Skeleton Screen while initial loading -->
    <template v-if="loading && !data">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="i in 4" :key="i" class="shadcn-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <div class="shadcn-skeleton h-3.5 w-24" />
            <div class="shadcn-skeleton h-4 w-4 rounded-full" />
          </div>
          <div class="shadcn-skeleton h-8 w-28" />
          <div class="shadcn-skeleton h-3 w-40" />
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="shadcn-card p-5 lg:col-span-2 space-y-4">
          <div class="shadcn-skeleton h-4 w-36" />
          <div class="shadcn-skeleton h-60 w-full rounded-lg" />
        </div>
        <div class="shadcn-card p-5 space-y-3.5">
          <div class="shadcn-skeleton h-4 w-28" />
          <div v-for="i in 5" :key="i" class="flex justify-between py-2 border-b border-zinc-100">
            <div class="shadcn-skeleton h-3.5 w-24" />
            <div class="shadcn-skeleton h-3.5 w-16" />
          </div>
        </div>
      </div>

      <div class="shadcn-card p-5 space-y-3">
        <div class="shadcn-skeleton h-4 w-32" />
        <div v-for="i in 4" :key="i" class="flex items-center justify-between py-2.5 border-b border-zinc-100">
          <div class="shadcn-skeleton h-4 w-36" />
          <div class="shadcn-skeleton h-4 w-20" />
          <div class="shadcn-skeleton h-4 w-24" />
          <div class="shadcn-skeleton h-7 w-16 rounded-md" />
        </div>
      </div>
    </template>

    <div v-else class="space-y-6 admin-fade-in">

    <!-- Top KPI Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="shadcn-card p-5">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>注册账号 / 在线设备</span>
          <Users class="w-4 h-4 text-zinc-400" />
        </div>
        <div class="mt-2.5 flex items-baseline gap-2 tabular-nums">
          <span class="text-2xl font-bold text-zinc-950">{{ data?.kpis.totalUsers ?? '-' }}</span>
          <span class="text-xs text-zinc-500">个账号</span>
          <span class="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            {{ data?.kpis.activeSessions ?? 0 }} 在线
          </span>
        </div>
        <p class="text-xs text-zinc-500 mt-2">
          正常 {{ data?.kpis.activeUsers ?? 0 }} · 已禁用 {{ data?.kpis.disabledUsers ?? 0 }}
        </p>
      </div>

      <div class="shadcn-card p-5">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>全平台总营收 / 实收</span>
          <Wallet class="w-4 h-4 text-zinc-400" />
        </div>
        <div class="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
          ¥{{ fmtMoney(data?.kpis.totalRevenue) }}
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          已实收 <span class="font-medium text-emerald-700">¥{{ fmtMoney(data?.kpis.totalReceived) }}</span> · 待收
          <span class="font-medium text-amber-700">¥{{ fmtMoney(data?.kpis.totalBalanceDue) }}</span>
        </p>
      </div>

      <div class="shadcn-card p-5">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>全平台开支 / 净收益</span>
          <TrendingUp class="w-4 h-4 text-zinc-400" />
        </div>
        <div class="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
          ¥{{ fmtMoney(data?.kpis.netProfit) }}
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          累计开支 ¥{{ fmtMoney(data?.kpis.totalExpenses) }} · 共 {{ data?.kpis.totalOrders ?? 0 }} 笔有效订单
        </p>
      </div>

      <div class="shadcn-card p-5">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>数据资产与系统健康</span>
          <Activity class="w-4 h-4 text-zinc-400" />
        </div>
        <div class="mt-2.5 flex items-baseline gap-2 tabular-nums">
          <span class="text-2xl font-bold text-zinc-950">{{ fmtBytes(data?.kpis.uploadsBytes) }}</span>
          <span class="text-xs text-zinc-500">({{ data?.kpis.uploadsCount ?? 0 }} 图)</span>
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          DB 延迟 {{ data?.system.dbLatencyMs ?? '-' }}ms · 内存 {{ data?.system.memoryRssMb ?? '-' }}MB · 运行 {{ fmtUptime(data?.system.uptimeSeconds) }}
        </p>
      </div>
    </div>

    <!-- Chart + System Overview -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="shadcn-card p-5 lg:col-span-2">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-zinc-950">近 30 天全平台收支趋势</h2>
            <p class="text-xs text-zinc-500 mt-0.5">按天统计全平台收款流水与日常开支</p>
          </div>
          <div class="flex items-center gap-3 text-xs text-zinc-500">
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-zinc-900" />实收</span>
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-zinc-300" />开支</span>
          </div>
        </div>
        <div ref="chartEl" class="w-full h-64" />
      </div>

      <div class="shadcn-card p-5 flex flex-col">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h2 class="text-sm font-semibold text-zinc-950">全库实体统计</h2>
            <p class="text-xs text-zinc-500 mt-0.5">当前共享数据库表数据规模</p>
          </div>
          <Database class="w-4 h-4 text-zinc-400" />
        </div>
        <div class="space-y-2.5 flex-1">
          <div class="flex items-center justify-between py-1.5 border-b border-zinc-100 text-sm">
            <span class="text-zinc-600">有效订单 / 回收站</span>
            <span class="font-semibold tabular-nums">{{ data?.kpis.totalOrders ?? 0 }} / {{ data?.kpis.deletedOrders ?? 0 }}</span>
          </div>
          <div class="flex items-center justify-between py-1.5 border-b border-zinc-100 text-sm">
            <span class="text-zinc-600">客户档案总数</span>
            <span class="font-semibold tabular-nums">{{ data?.kpis.totalClients ?? 0 }}</span>
          </div>
          <div class="flex items-center justify-between py-1.5 border-b border-zinc-100 text-sm">
            <span class="text-zinc-600">服务套餐模板</span>
            <span class="font-semibold tabular-nums">{{ data?.kpis.totalPackages ?? 0 }}</span>
          </div>
          <div class="flex items-center justify-between py-1.5 border-b border-zinc-100 text-sm">
            <span class="text-zinc-600">日程提醒总数</span>
            <span class="font-semibold tabular-nums">{{ data?.kpis.totalReminders ?? 0 }}</span>
          </div>
          <div class="flex items-center justify-between py-1.5 text-sm">
            <span class="text-zinc-600">运行环境</span>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
              {{ data?.system.nodeVersion }} · {{ data?.system.env }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- All Accounts Data Breakdown Table -->
    <div class="shadcn-card overflow-hidden">
      <div class="p-5 border-b border-zinc-200 flex items-center justify-between">
        <div>
          <h2 class="text-sm font-semibold text-zinc-950">各账号数据总览</h2>
          <p class="text-xs text-zinc-500 mt-0.5">点击任意账号可直接穿透查看该账号下的全部订单、收支、客户与设备数据</p>
        </div>
        <router-link to="/users" class="text-xs font-medium text-zinc-700 hover:text-zinc-950">
          账号管理 →
        </router-link>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-zinc-200 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              <th class="py-3 px-4">账号 / 工作室</th>
              <th class="py-3 px-4">状态</th>
              <th class="py-3 px-4 text-right">订单数</th>
              <th class="py-3 px-4 text-right">总营收</th>
              <th class="py-3 px-4 text-right">已实收</th>
              <th class="py-3 px-4 text-right">待收尾款</th>
              <th class="py-3 px-4 text-right">开支</th>
              <th class="py-3 px-4 text-right">在线设备</th>
              <th class="py-3 px-4 text-right">图片占用</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-100 text-sm">
            <tr
              v-for="u in data?.userBreakdown || []"
              :key="u.id"
              class="hover:bg-zinc-50/70 transition-colors"
            >
              <td class="py-3 px-4">
                <div class="font-medium text-zinc-950">{{ u.studioName }}</div>
                <div class="text-xs text-zinc-500 font-mono">@{{ u.username }}</div>
              </td>
              <td class="py-3 px-4">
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
              <td class="py-3 px-4 text-right tabular-nums font-medium">{{ u.ordersCount }}</td>
              <td class="py-3 px-4 text-right tabular-nums">¥{{ fmtMoney(u.revenue) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-emerald-700 font-medium">¥{{ fmtMoney(u.received) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-amber-700">¥{{ fmtMoney(u.balanceDue) }}</td>
              <td class="py-3 px-4 text-right tabular-nums text-zinc-600">¥{{ fmtMoney(u.expenses) }}</td>
              <td class="py-3 px-4 text-right tabular-nums">
                <span
                  class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium"
                  :class="u.activeSessions > 0 ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-500'"
                >
                  {{ u.activeSessions }}
                </span>
              </td>
              <td class="py-3 px-4 text-right tabular-nums text-xs text-zinc-500">
                {{ fmtBytes(u.uploadsBytes) }} ({{ u.uploadsCount }})
              </td>
              <td class="py-3 px-4 text-right">
                <router-link
                  :to="`/users/${u.id}`"
                  class="shadcn-btn-outline h-7 px-2.5 text-xs"
                >
                  查看数据
                </router-link>
              </td>
            </tr>
            <tr v-if="!loading && (!data?.userBreakdown || data.userBreakdown.length === 0)">
              <td colspan="10" class="py-10 text-center text-sm text-zinc-400">暂无账号数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Recent Audit Logs -->
    <div class="shadcn-card overflow-hidden">
      <div class="p-5 border-b border-zinc-200 flex items-center justify-between">
        <div>
          <h2 class="text-sm font-semibold text-zinc-950">最近超管审计日志</h2>
          <p class="text-xs text-zinc-500 mt-0.5">所有敏感管理操作均已自动记录</p>
        </div>
        <router-link to="/settings" class="text-xs font-medium text-zinc-700 hover:text-zinc-950">
          查看全部 →
        </router-link>
      </div>
      <div class="divide-y divide-zinc-100">
        <div
          v-for="log in data?.recentAuditLogs || []"
          :key="log.id"
          class="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-mono text-[11px] shrink-0">
              {{ log.action }}
            </span>
            <span class="text-zinc-800 truncate">{{ log.summary }}</span>
          </div>
          <div class="text-xs text-zinc-400 tabular-nums shrink-0">
            {{ log.ip }} · {{ fmtTime(log.createdAt) }}
          </div>
        </div>
        <div v-if="!loading && (!data?.recentAuditLogs || data.recentAuditLogs.length === 0)" class="py-8 text-center text-sm text-zinc-400">
          暂无操作记录
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts';
import dayjs from 'dayjs';
import { Activity, Database, RefreshCw, TrendingUp, Users, Wallet } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';

const loading = ref(true);
const data = ref<any>(null);
const chartEl = ref<HTMLElement | null>(null);
let chartInstance: echarts.ECharts | null = null;

function fmtMoney(v?: number) {
  return Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function fmtBytes(bytes?: number) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

function fmtUptime(sec?: number) {
  if (!sec) return '-';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function fmtTime(t: string) {
  return dayjs(t).format('MM-DD HH:mm:ss');
}

function renderChart() {
  if (!chartEl.value || !data.value?.trend) return;
  if (!chartInstance) {
    chartInstance = echarts.init(chartEl.value);
  }
  const trend = data.value.trend as Array<{ date: string; income: number; expense: number; orders: number }>;
  chartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#18181B',
      borderColor: '#27272A',
      textStyle: { color: '#FAFAFA', fontSize: 12 },
    },
    grid: { left: 46, right: 16, top: 14, bottom: 26 },
    xAxis: {
      type: 'category',
      data: trend.map((t) => t.date.slice(5)),
      axisLine: { lineStyle: { color: '#E4E4E7' } },
      axisLabel: { color: '#71717A', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#F4F4F5' } },
      axisLabel: { color: '#71717A', fontSize: 11 },
    },
    series: [
      {
        name: '实收 (¥)',
        type: 'bar',
        barMaxWidth: 12,
        itemStyle: { color: '#18181B', borderRadius: [3, 3, 0, 0] },
        data: trend.map((t) => t.income),
      },
      {
        name: '开支 (¥)',
        type: 'bar',
        barMaxWidth: 12,
        itemStyle: { color: '#D4D4D8', borderRadius: [3, 3, 0, 0] },
        data: trend.map((t) => t.expense),
      },
    ],
  });
}

function handleResize() {
  chartInstance?.resize();
}

async function loadData() {
  loading.value = true;
  try {
    const res = await adminHttp.get('/dashboard');
    data.value = res.data;
    await nextTick();
    renderChart();
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadData();
  window.addEventListener('resize', handleResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
  chartInstance = null;
});
</script>
