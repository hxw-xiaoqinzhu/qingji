<template>
  <div class="h-full flex flex-col overflow-hidden">
    <!-- Minimalist Fixed Top Header: Search + Filter Tabs (No crowded top quote row) -->
    <header
      class="nav-adaptive px-4 pb-2.5 space-y-3"
      :style="headerStyle"
    >
      <!-- Refined Search Pill Input -->
      <div class="relative">
        <Search class="w-[15px] h-[15px] text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model.trim="searchQuery"
          type="search"
          placeholder="搜索新娘姓名、电话或酒店..."
          class="w-full input-search-pill pl-9 pr-9 h-[40px]"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center"
          @click="searchQuery = ''"
        >
          <X class="w-3 h-3" />
        </button>
      </div>

      <!-- Shadowless Flat Status Filter Tabs -->
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        <button
          v-for="pill in statusPills"
          :key="pill.value"
          type="button"
          class="pressable shrink-0 whitespace-nowrap px-3.5 h-8 rounded-full text-[13px] font-medium transition-colors duration-200 flex items-center gap-1.5 shadow-none"
          :class="
            activeStatus === pill.value
              ? ui.isCny
                ? 'bg-[#F5CE7A] text-[#7A1210]'
                : 'bg-brand text-white'
              : ui.isCny
                ? 'bg-[#FFF6E6] text-[#7A1614]'
                : 'bg-white/85 text-ink-secondary'
          "
          @click="activeStatus = pill.value"
        >
          <span>{{ pill.label }}</span>
          <span
            v-if="pill.value === 'PENDING_BALANCE' && pendingBalanceCount > 0"
            class="px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums"
            :class="
              activeStatus === 'PENDING_BALANCE'
                ? ui.isCny
                  ? 'bg-[#7A1210]/15 text-[#7A1210]'
                  : 'bg-white/25 text-white'
                : 'bg-status-danger-bg text-status-danger-text'
            "
          >
            {{ pendingBalanceCount }}
          </span>
        </button>

        <button
          v-if="pendingInquiriesCount > 0"
          type="button"
          class="pressable shrink-0 whitespace-nowrap px-3.5 h-8 rounded-full text-[13px] font-semibold flex items-center gap-1.5"
          style="background: var(--t-warn-chip-bg); color: var(--t-warn-title); border: 1px solid var(--t-warn-chip-border);"
          @click="openInquiriesSheet"
        >
          <span>新预约意向</span>
          <span
            class="px-1.5 py-0.2 rounded-full text-[10px] font-bold text-white tabular-nums"
            style="background: var(--t-warn-rail);"
          >
            {{ pendingInquiriesCount }}
          </span>
        </button>
      </div>
    </header>

    <!-- Independently Scrollable Card Region -->
    <div
      ref="scrollPaneRef"
      class="scroll-pane no-scrollbar px-4 pt-2 pb-6"
      @scroll.passive="handlePaneScroll"
    >
      <!-- In-Flow 1:1 Height-Reserved Skeleton (Hides cleanly when loaded) -->
      <div v-if="loading">
        <div class="skeleton-box h-3.5 w-20 rounded-full mb-3.5 ml-1" />
        <div class="space-y-5">
          <div v-for="g in 2" :key="'og-' + g">
            <div class="flex items-center justify-between px-1 mb-2.5 h-[20px]">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-[#EFE0E5]" />
                <div class="skeleton-box h-3.5 w-24 rounded-full" />
                <div class="skeleton-box h-4 w-14 rounded-full" />
              </div>
              <div class="skeleton-box h-3 w-8 rounded-full" />
            </div>
            <div class="space-y-2.5 pl-3 border-l border-brand/15 ml-1">
              <div v-for="i in 2" :key="'oc-' + g + '-' + i" class="card-soft p-4 pl-5 h-[112px] flex flex-col justify-between">
                <div class="flex items-center justify-between">
                  <div class="skeleton-box h-5 w-28 rounded-full" />
                  <div class="skeleton-box h-5 w-14 rounded-full" />
                </div>
                <div class="flex items-center gap-3">
                  <div class="skeleton-box w-10 h-10 rounded-2xl shrink-0" />
                  <div class="flex-1 space-y-1.5">
                    <div class="skeleton-box h-4 w-36 rounded-lg" />
                    <div class="skeleton-box h-3 w-28 rounded-full" />
                  </div>
                  <div class="skeleton-box h-6 w-16 rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <template v-else>
        <!-- Smart Reminders Strip: Tomorrow's bookings + Overdue unpaid balances -->
        <div
          v-if="(tomorrowOrders.length > 0 || overdueBalanceOrders.length > 0) && !searchQuery && activeStatus === 'ALL'"
          class="mb-3.5 space-y-2"
        >
          <div
            v-if="tomorrowOrders.length > 0"
            class="card-soft px-3.5 py-2.5 flex items-center justify-between gap-2 relative overflow-hidden"
            :style="ui.themeConfig.highlightCardStyle"
          >
            <template v-if="ui.isChristmas">
              <img
                src="/themes/christmas/card-soft-scene.jpg"
                alt=""
                class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
              />
            </template>
            <template v-else-if="ui.isSakura">
              <img
                src="/themes/sakura/card-soft-scene.jpg"
                alt=""
                class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
              />
            </template>
            <template v-else-if="ui.isStarlight">
              <img
                src="/themes/starlight/card-soft-scene.jpg?v=2"
                alt=""
                class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
              />
            </template>
            <template v-else-if="ui.isCny">
              <img
                src="/themes/cny/card-almanac.jpg"
                alt=""
                class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
              />
            </template>
            <div class="relative z-10 min-w-0">
              <div class="text-[12px] font-semibold text-brand-deep">
                ✨ 明天有 {{ tomorrowOrders.length }} 场跟妆（{{ tomorrowOrders[0].clientName }} {{ tomorrowOrders[0].startTime }}）
              </div>
              <div class="text-[11px] text-ink-muted truncate">记得提前发送妆前注意事项给新娘哦</div>
            </div>
            <button
              type="button"
              class="relative z-10 shrink-0 px-2.5 h-7 rounded-full bg-brand-soft text-brand-deep text-[11px] font-semibold pressable"
              @click="copyTomorrowNotice"
            >
              复制须知
            </button>
          </div>

          <div
            v-if="overdueBalanceOrders.length > 0"
            class="schedule-alert-card flex items-center justify-between gap-2.5"
          >
            <div class="min-w-0">
              <div class="text-[12.5px] font-semibold schedule-alert-title leading-snug">
                {{ overdueBalanceOrders.length }} 笔已到期尾款待收（共 {{ ui.formatMoney(overdueBalanceTotal) }}）
              </div>
              <div class="text-[11.5px] schedule-alert-text truncate mt-0.5">
                {{ overdueBalanceOrders[0].clientName }} · 待收 {{ ui.formatMoney(overdueBalanceOrders[0].balanceDue) }}
              </div>
            </div>
            <button
              type="button"
              class="schedule-alert-chip shrink-0 whitespace-nowrap px-3 h-7 rounded-full text-[11px] font-semibold pressable"
              @click="copyBalanceReminder(overdueBalanceOrders[0])"
            >
              复制话术
            </button>
          </div>
        </div>

        <!-- Clean Background-Free Count Below Tabs (Hidden when 0 orders) -->
        <div
          v-if="orders.length > 0"
          class="px-1 mb-3.5 flex items-center justify-between gap-2 text-[12.5px] font-semibold tabular-nums leading-none"
          :class="ui.isCny ? 'cny-on-red-sub' : 'text-[#66555C]'"
        >
          <span>共 {{ totalOrders }} 场预约</span>
          <span
            v-if="totalOrders > orders.length"
            class="text-[11px] font-medium opacity-75"
          >
            已加载 {{ orders.length }} / {{ totalOrders }}
          </span>
        </div>

        <div v-if="groupedOrders.length > 0" class="space-y-5">
        <section
          v-for="(group, gIdx) in groupedOrders"
          :key="group.date"
          class="stagger-item"
          :style="{ '--stagger': Math.min(gIdx, 6) }"
        >
          <div class="flex items-center justify-between px-1 mb-2.5">
            <div class="flex items-center gap-2">
              <span
                class="w-2 h-2 rounded-full ring-4"
                :class="ui.isCny ? 'bg-[#F5CE7A] ring-[#F5CE7A]/30' : 'bg-brand ring-brand/15'"
              />
              <h2
                class="text-[13px] font-semibold tabular-nums"
                :class="ui.isCny ? 'cny-on-red-title' : 'text-ink'"
              >
                {{ group.label }}
              </h2>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-medium"
                :class="ui.isCny ? 'bg-[#FFF5E2] text-[#B8161A] border border-[#EAB552]/70' : 'bg-brand-soft text-brand-deep'"
              >
                {{ getRelativeDayLabel(group.date) }}
              </span>
            </div>
            <span
              class="text-[11px] tabular-nums"
              :class="ui.isCny ? 'cny-on-red-sub' : 'text-ink-muted'"
            >
              {{ group.items.length }} 场
            </span>
          </div>

          <div
            class="space-y-2.5 pl-3 border-l ml-1"
            :class="ui.isCny ? 'border-[#F5CE7A]/45' : 'border-brand/15'"
          >
            <van-swipe-cell
              v-for="(order, oIdx) in group.items"
              :key="order.id"
              class="rounded-[22px] overflow-hidden"
            >
              <article
                class="card-soft p-4 pl-5 relative overflow-hidden pressable cursor-pointer"
                @click="router.push(`/orders/${order.id}`)"
              >
                <template v-if="ui.isChristmas">
                  <img
                    src="/themes/christmas/card-soft-scene.jpg"
                    alt=""
                    class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-65"
                  />
                  <div
                    class="pointer-events-none absolute inset-0"
                    style="background: linear-gradient(94deg, rgba(24, 29, 43, 0.72) 0%, rgba(24, 29, 43, 0.28) 54%, rgba(24, 29, 43, 0.56) 100%);"
                  />
                </template>
                <template v-else-if="ui.isSakura">
                  <img
                    src="/themes/sakura/card-soft-scene.jpg"
                    alt=""
                    class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-88"
                  />
                </template>
                <template v-else-if="ui.isStarlight">
                  <img
                    src="/themes/starlight/card-soft-scene.jpg?v=2"
                    alt=""
                    class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
                  />
                </template>
                <template v-else-if="ui.isCny">
                  <img
                    src="/themes/cny/card-almanac.jpg"
                    alt=""
                    class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-90"
                  />
                  <img
                    v-if="(gIdx + oIdx) % 2 === 0"
                    src="/themes/cny/chibi-nian-sticker.png"
                    alt=""
                    class="pointer-events-none absolute -bottom-1 right-[92px] w-[62px] opacity-30"
                  />
                </template>
                <span
                  class="absolute left-0 top-3 bottom-3 w-1 rounded-r-full z-10"
                  :class="statusMeta(order.status, order.balanceDue).ribbonClass"
                />

                <div class="relative z-10 flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[12px] font-semibold tabular-nums whitespace-nowrap">
                    {{ order.startTime }} - {{ order.endTime }}
                  </span>
                  <span
                    class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                    :class="[statusMeta(order.status, order.balanceDue).bgClass, statusMeta(order.status, order.balanceDue).textClass]"
                  >
                    {{ statusMeta(order.status, order.balanceDue).label }}
                  </span>
                </div>

                <div class="relative z-10 flex items-center justify-between mt-3">
                  <div class="flex items-center gap-3 min-w-0 pr-3">
                    <div
                      class="w-10 h-10 rounded-2xl bg-gradient-to-br flex items-center justify-center text-[15px] font-semibold shrink-0"
                      :class="serviceCategoryVisual(order.serviceType).avatarBg"
                    >
                      {{ order.clientName.slice(0, 1) }}
                    </div>
                    <div class="min-w-0">
                      <h3 class="text-[15px] font-semibold text-ink truncate">
                        {{ order.clientName }}
                        <span class="text-[13px] font-normal text-ink-secondary">· {{ order.serviceType }}</span>
                      </h3>
                      <p class="text-[12px] text-ink-muted mt-0.5 truncate flex items-center gap-1">
                        <IconPearlPin :size="13" class="text-brand shrink-0" />
                        <span class="truncate">{{ order.location || '地点待确认' }}</span>
                      </p>
                    </div>
                  </div>

                  <div class="text-right shrink-0 tabular-nums">
                    <div class="text-[16px] font-semibold text-ink">
                      <span class="text-[11px] font-normal mr-0.5">¥</span>{{ ui.formatMoney(order.totalAmount, '') }}
                    </div>
                    <div v-if="order.balanceDue > 0" class="text-[11px] text-status-danger-text">
                      尾款 {{ ui.formatMoney(order.balanceDue) }}
                    </div>
                  </div>
                </div>
              </article>

              <template #right>
                <div class="flex h-full pl-2 gap-1.5">
                  <button
                    v-if="order.balanceDue > 0"
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#3E9B76] text-[13px] font-medium"
                    @click.stop="quickSettle(order)"
                  >
                    结清尾款
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#5B9BD5] text-[13px] font-medium"
                    @click.stop="router.push(`/orders/${order.id}/edit`)"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    class="h-full px-4 rounded-[18px] bg-white text-[#E5484D] text-[13px] font-semibold"
                    @click.stop="softDelete(order)"
                  >
                    删除
                  </button>
                </div>
              </template>
            </van-swipe-cell>
          </div>
        </section>

        <!-- Silky Bottom Infinite-Scroll Sentinel & Pagination Status Footer -->
        <div ref="loadMoreSentinelRef" class="pt-1 pb-3">
          <!-- Loading Next Page: Soft Shimmer + Spinner Pill -->
          <div v-if="loadingMore" class="space-y-3">
            <div class="card-soft p-4 pl-5 h-[96px] flex flex-col justify-between opacity-75">
              <div class="flex items-center justify-between">
                <div class="skeleton-box h-4 w-24 rounded-full" />
                <div class="skeleton-box h-4 w-12 rounded-full" />
              </div>
              <div class="flex items-center gap-3">
                <div class="skeleton-box w-9 h-9 rounded-2xl shrink-0" />
                <div class="flex-1 space-y-1.5">
                  <div class="skeleton-box h-3.5 w-32 rounded-lg" />
                  <div class="skeleton-box h-3 w-24 rounded-full" />
                </div>
              </div>
            </div>
            <div class="flex items-center justify-center gap-2 text-[12px] text-ink-muted py-1">
              <Loader2 class="w-3.5 h-3.5 animate-spin text-brand" />
              <span>正在加载更多行程...</span>
            </div>
          </div>

          <!-- Load-More Error with Inline Retry (Preserves Loaded Items) -->
          <div v-else-if="loadMoreError" class="flex justify-center py-2">
            <button
              type="button"
              class="pressable px-4 h-8 rounded-full bg-status-danger-bg text-status-danger-text text-[12px] font-medium"
              @click="loadMoreOrders"
            >
              加载失败，轻触重试
            </button>
          </div>

          <!-- More Available (Click Fallback or Keep Scrolling) -->
          <div v-else-if="hasMore" class="flex justify-center py-2">
            <button
              type="button"
              class="pressable px-4 h-8 rounded-full text-[12px] font-medium tabular-nums transition-colors"
              :class="ui.isCny ? 'cny-cream-pill text-[#7A1614]' : 'bg-white/80 text-ink-secondary border border-brand/12'"
              @click="loadMoreOrders"
            >
              上划加载更多 · 已展示 {{ orders.length }} / {{ totalOrders }}
            </button>
          </div>

          <!-- Refined Editorial End-of-List Cap -->
          <div
            v-else
            class="flex items-center justify-center gap-2.5 py-2.5 text-[11px] tabular-nums"
            :class="ui.isCny ? 'cny-on-red-sub opacity-85' : 'text-ink-muted/80'"
          >
            <span class="w-6 h-px bg-current opacity-30" />
            <span>共 {{ totalOrders }} 场行程 · 已全部展示</span>
            <span class="w-6 h-px bg-current opacity-30" />
          </div>
        </div>
      </div>

        <div v-else class="card-soft mt-2 relative overflow-hidden">
          <img
            v-if="ui.isChristmas"
            src="/themes/christmas/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
          <img
            v-else-if="ui.isSakura"
            src="/themes/sakura/card-soft-scene.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-92"
          />
          <img
            v-else-if="ui.isStarlight"
            src="/themes/starlight/card-soft-scene.jpg?v=2"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-95"
          />
          <img
            v-else-if="ui.isCny"
            src="/themes/cny/card-almanac.jpg"
            alt=""
            class="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-90"
          />
          <div class="relative z-10">
            <CuteEmptyState
              variant="orders"
              title="暂无匹配的妆造行程"
              description="可切换筛选状态，或轻点底部中央按钮新建行程"
            />
          </div>
        </div>
      </template>
    </div>
    <!-- Pending Client Inquiries Bottom Sheet -->
    <van-popup
      v-model:show="inquiriesSheetOpen"
      position="bottom"
      round
      teleport="body"
      :style="{ maxHeight: '78vh', backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet flex flex-col max-h-[76vh]">
        <div class="sheet-grabber" />
        <div class="sheet-header">
          <div class="min-w-0">
            <h3 class="sheet-title">公开档期页 · 客户预约意向</h3>
            <p class="sheet-subtitle">客户通过您的分享链接提交的档期咨询</p>
          </div>
          <button type="button" class="icon-btn-white shrink-0" @click="inquiriesSheetOpen = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <div class="overflow-y-auto no-scrollbar space-y-2.5 flex-1">
          <div v-for="inq in inquiries" :key="inq.id" class="sheet-card p-3.5 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="text-[14px] font-semibold text-ink">{{ inq.clientName }} · {{ inq.serviceType }}</div>
                <div class="text-[12px] text-brand-deep font-medium tabular-nums mt-0.5">意向日期：{{ inq.serviceDate }}</div>
              </div>
              <span
                class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold"
                :class="inq.status === 'PENDING' ? 'schedule-alert-chip' : inq.status === 'CONVERTED' ? 'bg-brand-soft text-brand-deep' : 'bg-status-rest-bg text-status-rest-text'"
              >
                {{ inq.status === 'PENDING' ? '待处理' : inq.status === 'CONVERTED' ? '已转单' : '已忽略' }}
              </span>
            </div>
            <div class="text-[12px] text-ink-secondary space-y-0.5">
              <div v-if="inq.clientWechat">微信：{{ inq.clientWechat }}</div>
              <div v-if="inq.clientPhone">手机：{{ inq.clientPhone }}</div>
              <div v-if="inq.notes" class="text-ink-muted">备注：{{ inq.notes }}</div>
            </div>
            <div v-if="inq.status === 'PENDING'" class="flex gap-2 pt-1">
              <button
                type="button"
                class="flex-1 h-8 rounded-full bg-brand text-white text-[12px] font-semibold pressable"
                @click="convertInquiry(inq)"
              >
                一键转为正式订单
              </button>
              <button
                type="button"
                class="px-3.5 h-8 rounded-full bg-brand-soft/75 border border-brand/15 text-ink-secondary text-[12px] pressable"
                @click="dismissInquiry(inq)"
              >
                忽略
              </button>
            </div>
          </div>
          <div v-if="inquiries.length === 0" class="py-8 text-center text-[13px] text-ink-muted">暂无预约意向</div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { watchDebounced } from '@vueuse/core';
import dayjs from 'dayjs';
import { showConfirmDialog, showToast } from 'vant';
import { Loader2, Search, X } from 'lucide-vue-next';
import http from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useDataSyncStore } from '@/stores/dataSync';
import { triggerMicroCelebration } from '@/utils/celebration';
import { copyToClipboard } from '@/utils/clipboard';
import { DEFAULT_WECHAT_SCRIPTS, mergeUserScripts, resolveWechatScript } from '@/utils/wechatScripts';
import { hapticSuccess } from '@/utils/haptics';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { getRelativeDayLabel, serviceCategoryVisual, statusMeta } from '@/utils/format';
import { IconPearlPin } from '@/components/icons/BeautyIcons';
import CuteEmptyState from '@/components/CuteEmptyState.vue';
import type { Order } from '@/types';

defineOptions({ name: 'OrdersView' });

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const dataSync = useDataSyncStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

const PAGE_SIZE = 10;

let seenOrdersVer = dataSync.ordersVer;
let ordersReqSeq = 0;
let sentinelObserver: IntersectionObserver | null = null;

const scrollPaneRef = ref<HTMLElement | null>(null);
const loadMoreSentinelRef = ref<HTMLElement | null>(null);
const searchQuery = ref('');
const activeStatus = ref<string>((route.query.status as string) || 'ALL');
const orders = ref<Order[]>([]);
const totalOrders = ref(0);
const currentPage = ref(1);
const hasMore = ref(false);
const pendingBalanceCount = ref(0);
const loading = ref(true);
const loadingMore = ref(false);
const loadMoreError = ref(false);
const tomorrowOrders = ref<any[]>([]);
const overdueBalanceOrders = ref<any[]>([]);
const inquiries = ref<any[]>([]);
const pendingInquiriesCount = ref(0);
const inquiriesSheetOpen = ref(false);

const overdueBalanceTotal = computed(() =>
  Number(overdueBalanceOrders.value.reduce((s, o) => s + Number(o.balanceDue || 0), 0).toFixed(0))
);

const statusPills = [
  { label: '全部', value: 'ALL' },
  { label: '待服务', value: 'PENDING_SERVICE' },
  { label: '待收尾款', value: 'PENDING_BALANCE' },
  { label: '已完成', value: 'COMPLETED' },
];

function setupLoadMoreObserver() {
  sentinelObserver?.disconnect();
  sentinelObserver = null;
  if (typeof IntersectionObserver === 'undefined' || !loadMoreSentinelRef.value) return;
  sentinelObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void loadMoreOrders();
      }
    },
    {
      root: scrollPaneRef.value || null,
      rootMargin: '200px 0px',
      threshold: 0.01,
    }
  );
  sentinelObserver.observe(loadMoreSentinelRef.value);
}

function handlePaneScroll(e: Event) {
  onPaneScroll(e);
  if (!hasMore.value || loading.value || loadingMore.value || loadMoreError.value) return;
  const el = e.target as HTMLElement | null;
  if (!el) return;
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 180) {
    void loadMoreOrders();
  }
}

async function fetchOrders(resetScroll = true) {
  const seq = ++ordersReqSeq;
  loading.value = true;
  loadingMore.value = false;
  loadMoreError.value = false;
  currentPage.value = 1;
  hasMore.value = false;
  if (resetScroll && scrollPaneRef.value) {
    scrollPaneRef.value.scrollTop = 0;
  }
  try {
    const { data } = await http.get('/orders', {
      params: {
        status: activeStatus.value,
        search: searchQuery.value || undefined,
        page: 1,
        limit: PAGE_SIZE,
      },
    });
    if (seq !== ordersReqSeq) return;
    const list: Order[] = data.orders || [];
    orders.value = list;
    totalOrders.value = typeof data.total === 'number' ? data.total : list.length;
    hasMore.value = typeof data.hasMore === 'boolean' ? data.hasMore : list.length < totalOrders.value;
    pendingBalanceCount.value = data.pendingBalanceCount || 0;
  } catch {
    if (seq === ordersReqSeq) showToast('加载行程失败');
  } finally {
    if (seq === ordersReqSeq) {
      loading.value = false;
      await nextTick();
      setupLoadMoreObserver();
    }
  }
}

async function loadMoreOrders() {
  if (loading.value || loadingMore.value || !hasMore.value) return;
  const seq = ordersReqSeq;
  const nextPage = currentPage.value + 1;
  loadingMore.value = true;
  loadMoreError.value = false;
  try {
    const { data } = await http.get('/orders', {
      params: {
        status: activeStatus.value,
        search: searchQuery.value || undefined,
        page: nextPage,
        limit: PAGE_SIZE,
      },
    });
    if (seq !== ordersReqSeq) return;
    const incoming: Order[] = data.orders || [];
    const seenIds = new Set(orders.value.map((o) => o.id));
    const uniqueIncoming = incoming.filter((o) => !seenIds.has(o.id));
    orders.value = [...orders.value, ...uniqueIncoming];
    currentPage.value = nextPage;
    totalOrders.value = typeof data.total === 'number' ? data.total : orders.value.length;
    hasMore.value =
      typeof data.hasMore === 'boolean'
        ? data.hasMore
        : incoming.length >= PAGE_SIZE && orders.value.length < totalOrders.value;
    if (typeof data.pendingBalanceCount === 'number') {
      pendingBalanceCount.value = data.pendingBalanceCount;
    }
  } catch {
    if (seq === ordersReqSeq) {
      loadMoreError.value = true;
    }
  } finally {
    if (seq === ordersReqSeq) {
      loadingMore.value = false;
      await nextTick();
      setupLoadMoreObserver();
    }
  }
}

async function fetchSmartWidgets() {
  try {
    const [alertRes, inqRes] = await Promise.all([
      http.get('/orders/smart-alerts'),
      http.get('/inquiries', { params: { status: 'ALL' } }),
    ]);
    tomorrowOrders.value = alertRes.data?.tomorrowOrders || [];
    overdueBalanceOrders.value = alertRes.data?.overdueBalanceOrders || [];
    inquiries.value = inqRes.data?.inquiries || [];
    pendingInquiriesCount.value = inqRes.data?.pendingCount || 0;
  } catch {
    // non-fatal
  }
}

async function copyTomorrowNotice() {
  if (!auth.user) {
    await auth.fetchMe();
  }
  const scripts = mergeUserScripts(auth.user?.scriptTemplates);
  const eveScript = scripts.find((s) => s.category === '出妆');
  const firstOrder = tomorrowOrders.value[0];
  const text =
    auth.user?.noticeTemplate?.trim() ||
    (eveScript
      ? resolveWechatScript(eveScript.content, {
          studioName: auth.user?.studioName,
          order: firstOrder,
        })
      : '亲爱的新娘，明天见！今晚记得早点休息敷一片补水面膜哦✨');
  await copyToClipboard(text, '已复制妆前注意事项，可直接粘贴发微信');
}

async function copyBalanceReminder(o: any) {
  if (!auth.user) {
    await auth.fetchMe();
  }
  const scripts = mergeUserScripts(auth.user?.scriptTemplates);
  const balanceScript =
    scripts.find((s) => s.category === '尾款') ||
    DEFAULT_WECHAT_SCRIPTS.find((s) => s.category === '尾款') ||
    scripts[0];
  const text = resolveWechatScript(balanceScript.content, {
    studioName: auth.user?.studioName,
    order: o,
  });
  await copyToClipboard(text, `已复制「${balanceScript.title}」，可直接发微信 💬`);
}

function openInquiriesSheet() {
  inquiriesSheetOpen.value = true;
}

const convertingInquiryId = ref<string | null>(null);

async function convertInquiry(inq: any) {
  if (convertingInquiryId.value) return;
  convertingInquiryId.value = inq.id;
  try {
    const { data } = await http.post(`/inquiries/${inq.id}/convert`);
    showToast('已转为正式预约订单 ✨');
    inquiriesSheetOpen.value = false;
    dataSync.bump('orders', 'finance', 'clients');
    seenOrdersVer = dataSync.ordersVer;
    await Promise.all([fetchOrders(), fetchSmartWidgets()]);
    if (data?.order?.id) {
      router.push(`/orders/${data.order.id}/edit`);
    }
  } catch (err: any) {
    showToast(err?.response?.data?.error || '转单失败');
  } finally {
    convertingInquiryId.value = null;
  }
}

async function dismissInquiry(inq: any) {
  try {
    await http.post(`/inquiries/${inq.id}/dismiss`);
    showToast('已忽略该意向');
    fetchSmartWidgets();
  } catch {
    showToast('操作失败，请重试');
  }
}

watch(activeStatus, () => void fetchOrders(true));
watchDebounced(searchQuery, () => void fetchOrders(true), { debounce: 240 });
onMounted(() => {
  seenOrdersVer = dataSync.ordersVer;
  void Promise.all([fetchOrders(true), fetchSmartWidgets()]);
});
onBeforeUnmount(() => {
  sentinelObserver?.disconnect();
  sentinelObserver = null;
});

onActivated(() => {
  const qStatus = typeof route.query.status === 'string' ? route.query.status : '';
  let triggeredByQuery = false;
  if (qStatus && ['ALL', 'PENDING_SERVICE', 'PENDING_BALANCE', 'COMPLETED'].includes(qStatus) && qStatus !== activeStatus.value) {
    activeStatus.value = qStatus;
    triggeredByQuery = true;
  }
  if (dataSync.ordersVer !== seenOrdersVer) {
    seenOrdersVer = dataSync.ordersVer;
    if (!triggeredByQuery) void fetchOrders(false);
    void fetchSmartWidgets();
  }
});

const groupedOrders = computed(() => {
  const map = new Map<string, Order[]>();
  for (const o of orders.value) {
    const arr = map.get(o.serviceDate) || [];
    arr.push(o);
    map.set(o.serviceDate, arr);
  }
  const today = dayjs().format('YYYY-MM-DD');
  const entries = Array.from(map.entries());
  const upcoming = entries.filter(([d]) => d >= today).sort((a, b) => (a[0] > b[0] ? 1 : -1));
  const past = entries.filter(([d]) => d < today).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const sorted = [...upcoming, ...past];

  const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return sorted.map(([date, items]) => {
    const d = dayjs(date);
    return {
      date,
      label: `${d.format('YYYY年M月D日')} ${weekNames[d.day()]}`,
      items,
    };
  });
});

async function quickSettle(order: Order) {
  const backup = { ...order };
  const settleAmt = order.balanceDue;
  order.depositPaid += settleAmt;
  order.balanceDue = 0;
  order.status = 'SETTLED';
  pendingBalanceCount.value = Math.max(0, pendingBalanceCount.value - 1);
  const prevOverdue = [...overdueBalanceOrders.value];
  overdueBalanceOrders.value = overdueBalanceOrders.value.filter((x) => x.id !== order.id);

  try {
    await http.post(`/orders/${order.id}/payments`, {
      amount: settleAmt,
      type: 'BALANCE',
      channel: 'WECHAT',
      note: '左滑一键结清尾款',
    });
    hapticSuccess();
    triggerMicroCelebration(ui.themeConfig.swatches);
    showToast('尾款已结清 ✨');
    dataSync.bump('orders', 'finance');
    seenOrdersVer = dataSync.ordersVer;
  } catch {
    Object.assign(order, backup);
    pendingBalanceCount.value += 1;
    overdueBalanceOrders.value = prevOverdue;
    showToast('结清失败，已回滚');
  }
}

async function softDelete(order: Order) {
  try {
    await showConfirmDialog({
      title: '移入回收站',
      message: `确定将「${order.clientName}」的行程移入 30 天回收站吗？`,
      confirmButtonText: '移入回收站',
      confirmButtonColor: ui.themeConfig.switchActiveColor,
    });
    const hadBalance = Number(order.balanceDue || 0) > 0;
    orders.value = orders.value.filter((o) => o.id !== order.id);
    totalOrders.value = Math.max(orders.value.length, totalOrders.value - 1);
    tomorrowOrders.value = tomorrowOrders.value.filter((o) => o.id !== order.id);
    overdueBalanceOrders.value = overdueBalanceOrders.value.filter((o) => o.id !== order.id);
    if (hadBalance) pendingBalanceCount.value = Math.max(0, pendingBalanceCount.value - 1);
    await http.delete(`/orders/${order.id}`);
    dataSync.bump('orders', 'finance');
    seenOrdersVer = dataSync.ordersVer;
    showToast('已移入回收站');
  } catch {
    // cancelled
  }
}
</script>
