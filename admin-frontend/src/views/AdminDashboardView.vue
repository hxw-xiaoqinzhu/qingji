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

      <!-- Error Banner (Shown if dashboard API fails) -->
      <div
        v-if="loadError && !loading"
        class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center justify-between gap-3"
      >
        <span>{{ loadError }}</span>
        <button type="button" class="shadcn-btn-outline h-7 px-2.5 text-xs shrink-0" @click="loadData">
          重新加载
        </button>
      </div>

      <!-- Panoramic Executive Midnight Christmas Hero Banner (Shown in Christmas theme) -->
    <section
      v-if="adminTheme.isChristmas"
      class="relative overflow-hidden rounded-2xl border border-[#EBBF7C]/30 p-5 sm:p-6 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)]"
      style="background: #171C28;"
    >
      <img
        :src="adminAsset('themes/christmas/night-village-banner.jpg')"
        alt=""
        class="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-75"
      />
      <div
        class="pointer-events-none absolute inset-0"
        style="background: linear-gradient(96deg, rgba(19, 23, 34, 0.96) 0%, rgba(19, 23, 34, 0.82) 52%, rgba(19, 23, 34, 0.28) 100%);"
      />
      <img
        :src="adminAsset('themes/christmas/night-lantern.png')"
        alt=""
        class="pointer-events-none absolute -top-1 right-4 w-[66px] opacity-90 drop-shadow-[0_6px_16px_rgba(240,190,108,0.45)]"
      />

      <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="min-w-0 max-w-xl">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DA586E]/25 border border-[#EBBF7C]/35 text-[11px] font-semibold tracking-wider text-[#F4CE90]">
            <span>🎄 MERRY CHRISTMAS · ATELIER CONSOLE</span>
          </div>
          <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-[#FAF4EC] mt-2.5">
            圣诞星夜快乐 · 晴记超管全局工作台
          </h2>
          <p class="text-xs sm:text-sm text-[#C9CEDD] mt-1.5 leading-relaxed">
            已为您点亮鎏金星夜圣诞限定皮肤与飘雪星光。实时洞察全平台
            <span class="text-[#F4CE90] font-semibold tabular-nums">{{ data?.kpis.totalUsers ?? '-' }}</span> 位化妆师工作室、
            <span class="text-[#F4CE90] font-semibold tabular-nums">{{ data?.kpis.totalOrders ?? '-' }}</span> 笔有效档期与资金流水。
          </p>
        </div>

        <!-- Twin Couture Midnight Art Preview Frames -->
        <div class="hidden sm:flex items-center gap-3 shrink-0 pr-10">
          <div class="w-[96px] h-[96px] rounded-2xl overflow-hidden border border-[#EBBF7C]/40 shadow-xl rotate-[-2deg]">
            <img
              :src="adminAsset('themes/christmas/night-vanity-square.jpg')"
              alt="圣诞烛光化妆台"
              class="w-full h-full object-cover"
            />
          </div>
          <div class="w-[96px] h-[96px] rounded-2xl overflow-hidden border border-[#EBBF7C]/40 shadow-xl rotate-[2deg]">
            <img
              :src="adminAsset('themes/christmas/night-gifts-square.jpg')"
              alt="圣诞红丝绒礼盒"
              class="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>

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

    <!-- Top KPI Grid (Clickable Deep Links + Count-Up) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <router-link to="/users" class="shadcn-card shadcn-card-interactive p-5 block group">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>注册账号 / 在线设备</span>
          <Users class="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 transition-colors" />
        </div>
        <div class="mt-2.5 flex items-baseline gap-2 tabular-nums">
          <span class="text-2xl font-bold text-zinc-950">{{ data ? animatedUsers : '-' }}</span>
          <span class="text-xs text-zinc-500">个账号</span>
          <span class="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            {{ data?.kpis.activeSessions ?? 0 }} 在线
          </span>
        </div>
        <p class="text-xs text-zinc-500 mt-2">
          正常 {{ data?.kpis.activeUsers ?? 0 }} · 已禁用 {{ data?.kpis.disabledUsers ?? 0 }}
        </p>
      </router-link>

      <router-link to="/ledger" class="shadcn-card shadcn-card-interactive p-5 block group">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>全平台总营收 / 实收</span>
          <Wallet class="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 transition-colors" />
        </div>
        <div class="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
          ¥{{ fmtMoney(animatedRevenue) }}
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          已实收 <span class="font-medium text-emerald-700">¥{{ fmtMoney(data?.kpis.totalReceived) }}</span> · 待收
          <span class="font-medium text-amber-700">¥{{ fmtMoney(data?.kpis.totalBalanceDue) }}</span>
        </p>
      </router-link>

      <router-link to="/ledger" class="shadcn-card shadcn-card-interactive p-5 block group">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>全平台开支 / 净收益</span>
          <TrendingUp class="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 transition-colors" />
        </div>
        <div class="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
          ¥{{ fmtMoney(animatedNetProfit) }}
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          累计开支 ¥{{ fmtMoney(data?.kpis.totalExpenses) }} · 共 {{ data?.kpis.totalOrders ?? 0 }} 笔有效订单
        </p>
      </router-link>

      <router-link to="/storage" class="shadcn-card shadcn-card-interactive p-5 block group">
        <div class="flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>数据资产与系统健康</span>
          <Activity class="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 transition-colors" />
        </div>
        <div class="mt-2.5 flex items-baseline gap-2 tabular-nums">
          <span class="text-2xl font-bold text-zinc-950">{{ fmtBytes(data?.kpis.uploadsBytes) }}</span>
          <span class="text-xs text-zinc-500">({{ data?.kpis.uploadsCount ?? 0 }} 图)</span>
        </div>
        <p class="text-xs text-zinc-500 mt-2 tabular-nums">
          DB 延迟 {{ data?.system.dbLatencyMs ?? '-' }}ms · 内存 {{ data?.system.memoryRssMb ?? '-' }}MB · 运行 {{ fmtUptime(data?.system.uptimeSeconds) }}
        </p>
      </router-link>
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
            <span class="flex items-center gap-1.5">
              <span
                class="w-2.5 h-2.5 rounded-sm"
                :style="{ backgroundColor: adminTheme.isChristmas ? '#DA586E' : adminTheme.isDark ? '#FAFAFA' : '#18181B' }"
              />实收
            </span>
            <span class="flex items-center gap-1.5">
              <span
                class="w-2.5 h-2.5 rounded-sm"
                :style="{ backgroundColor: adminTheme.isChristmas ? '#EBBF7C' : adminTheme.isDark ? '#52525B' : '#D4D4D8' }"
              />开支
            </span>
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
                <router-link :to="`/users/${u.id}`" class="group block">
                  <div class="font-medium text-zinc-950 group-hover:underline">{{ u.studioName }}</div>
                  <div class="text-xs text-zinc-500 font-mono">@{{ u.username }}</div>
                </router-link>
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
                <router-link
                  v-if="u.activeSessions > 0"
                  :to="{ path: `/users/${u.id}`, query: { tab: 'sessions' } }"
                  class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:opacity-85 transition-opacity"
                  title="查看该账号在线设备"
                >
                  {{ u.activeSessions }}
                </router-link>
                <span v-else class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-100 text-zinc-500">
                  0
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import dayjs from 'dayjs';
import { Activity, Database, RefreshCw, TrendingUp, Users, Wallet } from 'lucide-vue-next';
import adminHttp from '@/api/adminHttp';
import { useAdminThemeStore } from '@/stores/adminTheme';
import { adminToast } from '@/composables/useAdminDialog';
import { useCountUp } from '@/composables/useCountUp';
import { useAdminShortcuts } from '@/composables/useAdminShortcuts';
import { extractAdminApiError } from '@/utils/apiError';
import { adminAsset, escapeHtml } from '@/utils/safeUrl';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

const adminTheme = useAdminThemeStore();
const loading = ref(true);
const loadError = ref('');
const data = ref<any>(null);
const chartEl = ref<HTMLElement | null>(null);
let chartInstance: echarts.ECharts | null = null;
let chartResizeObserver: ResizeObserver | null = null;

const animatedUsers = useCountUp(computed(() => Number(data.value?.kpis?.totalUsers || 0)));
const animatedRevenue = useCountUp(computed(() => Number(data.value?.kpis?.totalRevenue || 0)));
const animatedNetProfit = useCountUp(computed(() => Number(data.value?.kpis?.netProfit || 0)));

useAdminShortcuts({ onRefresh: () => void loadData() });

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
  if (chartInstance && chartInstance.getDom() !== chartEl.value) {
    chartInstance.dispose();
    chartInstance = null;
  }
  if (!chartInstance) {
    chartInstance = echarts.init(chartEl.value);
    chartResizeObserver?.disconnect();
    if (typeof ResizeObserver !== 'undefined') {
      chartResizeObserver = new ResizeObserver(() => {
        chartInstance?.resize();
      });
      chartResizeObserver.observe(chartEl.value);
    }
  }
  const trend = data.value.trend as Array<{ date: string; income: number; expense: number; orders: number }>;
  const mode = adminTheme.theme;
  const isXmas = mode === 'christmas';
  const isDark = mode === 'dark';

  chartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: isXmas ? 'rgba(20, 25, 38, 0.96)' : '#18181B',
      borderColor: isXmas ? 'rgba(235, 191, 124, 0.35)' : '#27272A',
      borderWidth: 1,
      textStyle: { color: '#FAFAFA', fontSize: 12 },
      formatter: (params: any) => {
        const list = Array.isArray(params) ? params : [params];
        const idx = list[0]?.dataIndex ?? 0;
        const row = trend[idx];
        if (!row) return '';
        const net = Number(row.income || 0) - Number(row.expense || 0);
        const netSign = net >= 0 ? '+' : '-';
        const netColor = net >= 0 ? '#34D399' : '#F87171';
        return [
          `<div style="font-weight:600;margin-bottom:4px;">${escapeHtml(row.date)}</div>`,
          `<div>实收：<span style="font-weight:600;">¥${fmtMoney(row.income)}</span></div>`,
          `<div>开支：<span style="font-weight:600;">¥${fmtMoney(row.expense)}</span></div>`,
          `<div>净流：<span style="font-weight:600;color:${netColor};">${netSign}¥${fmtMoney(Math.abs(net))}</span></div>`,
          `<div style="margin-top:3px;padding-top:3px;border-top:1px solid rgba(255,255,255,0.12);color:#A1A1AA;">当日档期：${Number(row.orders) || 0} 单</div>`,
        ].join('');
      },
    },
    grid: { left: 16, right: 16, top: 14, bottom: 26, containLabel: true },
    xAxis: {
      type: 'category',
      data: trend.map((t) => t.date.slice(5)),
      axisLine: { lineStyle: { color: isXmas ? 'rgba(235,191,124,0.2)' : isDark ? '#27272A' : '#E4E4E7' } },
      axisLabel: { color: isXmas ? '#A8B0C4' : isDark ? '#A1A1AA' : '#71717A', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: isXmas ? 'rgba(235,191,124,0.1)' : isDark ? '#222226' : '#F4F4F5' } },
      axisLabel: { color: isXmas ? '#A8B0C4' : isDark ? '#A1A1AA' : '#71717A', fontSize: 11 },
    },
    series: [
      {
        name: '实收 (¥)',
        type: 'bar',
        barMaxWidth: 12,
        itemStyle: {
          color: isXmas
            ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#E8687E' },
                { offset: 1, color: '#BD344C' },
              ])
            : isDark
              ? '#FAFAFA'
              : '#18181B',
          borderRadius: [3, 3, 0, 0],
        },
        data: trend.map((t) => t.income),
      },
      {
        name: '开支 (¥)',
        type: 'bar',
        barMaxWidth: 12,
        itemStyle: {
          color: isXmas ? '#EBBF7C' : isDark ? '#52525B' : '#D4D4D8',
          borderRadius: [3, 3, 0, 0],
        },
        data: trend.map((t) => t.expense),
      },
    ],
  });
}

watch(() => adminTheme.theme, () => {
  renderChart();
});

async function loadData() {
  loading.value = true;
  loadError.value = '';
  try {
    const res = await adminHttp.get('/dashboard');
    data.value = res.data;
    await nextTick();
    renderChart();
  } catch (err) {
    loadError.value = extractAdminApiError(err, '加载工作台数据失败，请点击重试');
    adminToast(loadError.value, 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadData();
});

onBeforeUnmount(() => {
  chartResizeObserver?.disconnect();
  chartResizeObserver = null;
  chartInstance?.dispose();
  chartInstance = null;
});
</script>
