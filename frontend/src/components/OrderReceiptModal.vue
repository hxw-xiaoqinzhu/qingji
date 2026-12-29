<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{
      maxHeight: '92vh',
      backgroundColor: ui.themeConfig.popupBg,
    }"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-5 pb-safe-sheet flex flex-col max-h-[90vh]">
      <div class="sheet-grabber" />
      <div class="flex items-center justify-between gap-3 mb-3.5">
        <div class="min-w-0">
          <h3 class="text-[16.5px] font-semibold text-ink">新娘档期电子确认单</h3>
          <p class="text-[11.5px] text-ink-muted mt-0.5">适配当前主题风格 · 一键生成高清凭证发给新娘</p>
        </div>
        <button type="button" class="ios27-icon-btn shrink-0" @click="emit('update:show', false)">
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="overflow-y-auto no-scrollbar flex-1 py-1">
        <!-- Rendered PNG Image if already captured, otherwise live DOM card -->
        <div v-if="generatedUrl" class="space-y-3">
          <img
            :src="generatedUrl"
            alt="档期确认单"
            class="w-full rounded-[24px] shadow-md border border-brand/15"
          />
          <p class="text-center text-[11.5px] text-ink-muted">长按上方高清图片即可保存至相册或转发微信</p>
        </div>

        <div
          v-else
          ref="cardEl"
          class="relative overflow-hidden rounded-[24px] text-ink"
          :style="ui.themeConfig.posterCardStyle"
        >
          <!-- Top Theme Artwork Band for Festive Editions (Zero collision with studio header) -->
          <div v-if="ui.hasFestiveArt" class="relative h-[94px] w-full overflow-hidden">
            <img
              :src="festiveBannerSrc"
              alt=""
              class="w-full h-full object-cover object-center"
            />
            <div
              class="pointer-events-none absolute inset-0"
              :style="festiveFadeScrim"
            />
            <div class="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
              <span
                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wider shrink-0 whitespace-nowrap"
                :style="festiveTagStyle"
              >
                {{ ui.themeConfig.badge }} · 电子确认单
              </span>
              <span
                class="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-medium tabular-nums"
                :style="festiveTagStyle"
              >
                NO.{{ shortReceiptNo }}
              </span>
            </div>
          </div>

          <!-- Daily Themes: Crisp Top Gradient Accent Ribbon -->
          <div
            v-else
            class="h-[4px] w-full"
            :style="{ background: ui.themeConfig.progressGrad }"
          />

          <!-- Main Receipt Body -->
          <div class="relative z-10 px-5 pb-5" :class="ui.hasFestiveArt ? 'pt-2.5' : 'pt-5'">
            <!-- Daily Theme Editorial Top Row -->
            <div v-if="!ui.hasFestiveArt" class="flex items-center justify-between gap-2 mb-3">
              <span
                class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] tracking-[0.14em] uppercase font-semibold shrink-0 whitespace-nowrap"
                :style="ui.themeConfig.recapPillStyle"
              >
                {{ ui.themeConfig.emoji }} BOOKING CONFIRMATION
              </span>
              <span class="text-[10.5px] text-ink-muted tabular-nums shrink-0 whitespace-nowrap">
                NO.{{ shortReceiptNo }}
              </span>
            </div>

            <!-- Studio Name + Guaranteed Single-Line Non-Wrapping Status Pill -->
            <div
              class="flex items-center justify-between gap-3 pb-4"
              :style="{ borderBottom: ui.themeConfig.dashedBorder }"
            >
              <div class="min-w-0 flex-1">
                <div class="text-[18.5px] font-bold text-ink leading-snug truncate">
                  {{ studioName || '晴记化妆室' }}
                </div>
                <div class="text-[11.5px] text-ink-muted mt-0.5">
                  档期确认与收款凭证
                </div>
              </div>
              <span
                class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border border-current/15"
                :class="[receiptStatus.bgClass, receiptStatus.textClass]"
              >
                <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="receiptStatus.dotClass" />
                <span>{{ receiptStatus.label }}</span>
              </span>
            </div>

            <!-- Booking Schedule Details Panel -->
            <div
              class="mt-4 rounded-2xl px-4 py-1 text-[13px]"
              :style="ui.themeConfig.recapInnerCardStyle"
            >
              <div
                class="py-2.5 flex items-center justify-between gap-3 border-b"
                :class="rowDividerClass"
              >
                <span class="text-ink-muted shrink-0">客户姓名</span>
                <span class="font-semibold text-ink text-right truncate">{{ order.clientName }}</span>
              </div>
              <div
                class="py-2.5 flex items-center justify-between gap-3 border-b"
                :class="rowDividerClass"
              >
                <span class="text-ink-muted shrink-0">服务项目</span>
                <span class="font-semibold text-brand-deep text-right break-words">{{ order.serviceType || order.title }}</span>
              </div>
              <div
                class="py-2.5 flex items-center justify-between gap-3 border-b"
                :class="rowDividerClass"
              >
                <span class="text-ink-muted shrink-0">服务日期</span>
                <span class="font-semibold text-ink tabular-nums text-right whitespace-nowrap">
                  {{ order.serviceDate }}{{ order.endDate && order.endDate !== order.serviceDate ? ` 至 ${order.endDate}` : '' }}
                </span>
              </div>
              <div
                class="py-2.5 flex items-center justify-between gap-3"
                :class="order.location ? ['border-b', rowDividerClass] : ''"
              >
                <span class="text-ink-muted shrink-0">服务时段</span>
                <span class="font-medium text-ink tabular-nums text-right whitespace-nowrap">
                  {{ order.startTime }} - {{ order.endTime }}
                </span>
              </div>
              <div v-if="order.location" class="py-2.5 flex items-start justify-between gap-3">
                <span class="text-ink-muted shrink-0">服务地点</span>
                <span class="font-medium text-ink text-right leading-snug">{{ order.location }}</span>
              </div>
            </div>

            <!-- Extra Items Breakdown (when present) -->
            <div
              v-if="order.extraItems && order.extraItems.length > 0"
              class="mt-3 rounded-2xl px-4 py-3 space-y-2 text-[12.5px]"
              :style="ui.themeConfig.recapInnerCardStyle"
            >
              <div class="text-[11px] font-semibold text-ink-muted flex items-center justify-between">
                <span>加项服务明细</span>
                <span class="tabular-nums">共 {{ order.extraItems.length }} 项</span>
              </div>
              <div
                v-for="item in order.extraItems"
                :key="item.id || item.name"
                class="flex items-center justify-between gap-2"
              >
                <span class="text-ink-secondary truncate">{{ item.name }} × {{ item.quantity }}</span>
                <span class="font-semibold text-ink tabular-nums shrink-0 whitespace-nowrap">¥{{ Number(item.subtotal || 0).toFixed(0) }}</span>
              </div>
            </div>

            <!-- Theme-Matched Financial Summary Strip -->
            <div
              class="mt-3.5 rounded-2xl py-3.5 px-2 grid grid-cols-3 text-center divide-x"
              :class="colDividerClass"
              :style="ui.themeConfig.summaryStripStyle"
            >
              <div class="px-1 min-w-0">
                <div class="text-[10.5px] text-ink-muted whitespace-nowrap">合同总价</div>
                <div class="text-[16px] font-bold text-ink tabular-nums mt-1 truncate">
                  ¥{{ Number(order.totalAmount || 0).toFixed(0) }}
                </div>
              </div>
              <div class="px-1 min-w-0">
                <div class="text-[10.5px] text-ink-muted whitespace-nowrap">已付金额</div>
                <div class="text-[16px] font-bold tabular-nums text-status-locked-text mt-1 truncate">
                  ¥{{ Number(order.depositPaid || 0).toFixed(0) }}
                </div>
              </div>
              <div class="px-1 min-w-0">
                <div class="text-[10.5px] text-ink-muted whitespace-nowrap">待付尾款</div>
                <div
                  class="text-[16px] font-bold tabular-nums mt-1 truncate"
                  :class="Number(order.balanceDue || 0) > 0 ? 'text-status-danger-text' : 'text-status-locked-text'"
                >
                  ¥{{ Number(order.balanceDue || 0).toFixed(0) }}
                </div>
              </div>
            </div>

            <!-- Bridal Pre-Makeup Notice -->
            <div
              v-if="noticeTemplate"
              class="mt-3.5 rounded-2xl px-4 py-3 text-[11.5px] text-ink-secondary leading-relaxed whitespace-pre-line"
              :style="ui.themeConfig.recapInnerCardStyle"
            >
              <div class="text-[11.5px] font-semibold text-brand-deep mb-1 flex items-center gap-1.5">
                <Sparkles class="w-3.5 h-3.5 shrink-0" />
                <span>妆前温馨提示</span>
              </div>
              {{ noticeTemplate }}
            </div>

            <!-- Elegant Stamp Footer -->
            <div
              class="mt-4 pt-3 text-center text-[10.5px] text-ink-muted tracking-wide"
              :style="{ borderTop: ui.themeConfig.dashedBorder }"
            >
              由「晴记」出具 · 期待为您呈现最美时刻
            </div>
          </div>
        </div>
      </div>

      <!-- Single-Row Non-Wrapping Action Buttons -->
      <div class="pt-3.5 flex items-center gap-2.5 shrink-0">
        <button
          v-if="!generatedUrl"
          type="button"
          class="btn-unified btn-glass shrink-0 whitespace-nowrap px-4"
          @click="copyReceiptText"
        >
          <Copy class="w-3.5 h-3.5 shrink-0" />
          <span>复制文案</span>
        </button>
        <button
          v-else
          type="button"
          class="btn-unified btn-glass flex-1 whitespace-nowrap"
          @click="generatedUrl = ''"
        >
          返回预览
        </button>

        <button
          v-if="!generatedUrl"
          type="button"
          class="btn-unified btn-rose flex-1 whitespace-nowrap disabled:opacity-65"
          :disabled="generating"
          @click="generateImage"
        >
          <Loader2 v-if="generating" class="w-4 h-4 animate-spin shrink-0" />
          <span>{{ generating ? '正在生成高清图...' : '生成高清确认单' }}</span>
        </button>
        <a
          v-else
          :href="generatedUrl"
          :download="`${order.clientName}-档期确认单.png`"
          class="btn-unified btn-rose flex-1 whitespace-nowrap"
        >
          下载图片
        </a>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { showToast } from 'vant';
import { Copy, Loader2, Sparkles, X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { statusMeta } from '@/utils/format';

const props = defineProps<{
  show: boolean;
  order: any;
  studioName?: string;
  noticeTemplate?: string;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();

const ui = useUiStore();
const cardEl = ref<HTMLElement | null>(null);
const generating = ref(false);
const generatedUrl = ref('');

const receiptStatus = computed(() =>
  statusMeta(props.order?.status || 'RESERVED', Number(props.order?.balanceDue || 0))
);

const shortReceiptNo = computed(() => {
  const id = String(props.order?.id || '').replace(/[^a-zA-Z0-9]/g, '');
  if (id.length >= 6) return id.slice(-6).toUpperCase();
  const datePart = String(props.order?.serviceDate || '').replace(/-/g, '').slice(2);
  return datePart || '000001';
});

const festiveBannerSrc = computed(() => {
  if (ui.isChristmas) return '/themes/christmas/theme-banner.jpg';
  if (ui.isSakura) return '/themes/sakura/theme-banner.jpg';
  if (ui.isStarlight) return '/themes/starlight/theme-banner.jpg?v=2';
  if (ui.isCny) return '/themes/cny/theme-banner.jpg';
  return '';
});

const festiveFadeScrim = computed(() => {
  if (ui.isChristmas) {
    return 'background: linear-gradient(180deg, rgba(18, 22, 34, 0.34) 0%, rgba(23, 28, 40, 0.14) 46%, rgba(23, 28, 40, 0.96) 100%);';
  }
  if (ui.isStarlight) {
    return 'background: linear-gradient(180deg, rgba(13, 18, 36, 0.30) 0%, rgba(19, 27, 52, 0.16) 46%, rgba(19, 27, 52, 0.96) 100%);';
  }
  if (ui.isCny) {
    return 'background: linear-gradient(180deg, rgba(132, 12, 16, 0.28) 0%, rgba(255, 250, 238, 0.08) 46%, rgba(255, 250, 238, 0.96) 100%);';
  }
  return 'background: linear-gradient(180deg, rgba(168, 62, 90, 0.10) 0%, rgba(255, 251, 253, 0.10) 48%, rgba(255, 249, 251, 0.96) 100%);';
});

const festiveTagStyle = computed(() => {
  if (ui.isChristmas) {
    return 'background: rgba(21, 25, 36, 0.72); color: #F7D89E; border: 1px solid rgba(235, 191, 124, 0.42); backdrop-filter: blur(8px);';
  }
  if (ui.isStarlight) {
    return 'background: rgba(15, 22, 46, 0.74); color: #F4DAA0; border: 1px solid rgba(232, 202, 140, 0.44); backdrop-filter: blur(8px);';
  }
  if (ui.isCny) {
    return 'background: rgba(138, 14, 18, 0.76); color: #FFF2D2; border: 1px solid rgba(246, 206, 122, 0.56); backdrop-filter: blur(8px);';
  }
  return 'background: rgba(255, 250, 252, 0.88); color: #A83E5A; border: 1px solid rgba(224, 108, 136, 0.34); backdrop-filter: blur(8px);';
});

const rowDividerClass = computed(() =>
  ui.isDarkSurface ? 'border-white/[0.08]' : 'border-black/[0.06]'
);

const colDividerClass = computed(() =>
  ui.isDarkSurface ? 'divide-white/[0.10]' : 'divide-black/[0.07]'
);

watch(
  [() => props.show, () => props.order?.id, () => ui.activeTheme],
  () => {
    generatedUrl.value = '';
  }
);

async function copyReceiptText() {
  if (!props.order) return;
  const o = props.order;
  const lines = [
    `✨ 【${props.studioName || '晴记化妆室'} · 档期电子确认单】`,
    `状态：${receiptStatus.value.label}`,
    `客户姓名：${o.clientName}`,
    `服务项目：${o.serviceType || o.title}`,
    `服务日期：${o.serviceDate}${o.endDate && o.endDate !== o.serviceDate ? ` 至 ${o.endDate}` : ''}`,
    `服务时段：${o.startTime} - ${o.endTime}`,
  ];
  if (o.location) lines.push(`服务地点：${o.location}`);
  lines.push(
    `费用明细：合同总价 ¥${Number(o.totalAmount || 0).toFixed(0)} ｜ 已付 ¥${Number(o.depositPaid || 0).toFixed(0)} ｜ 待付尾款 ¥${Number(o.balanceDue || 0).toFixed(0)}`
  );
  if (props.noticeTemplate?.trim()) {
    lines.push('', '✨ 妆前温馨提示：', props.noticeTemplate.trim());
  }
  await copyToClipboard(lines.join('\n'), '已复制电子确认单文案，可直接发微信');
}

async function generateImage() {
  generating.value = true;
  try {
    await nextTick();
    if (!cardEl.value) return;
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(cardEl.value, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: ui.themeConfig.popupBg,
    });
    generatedUrl.value = canvas.toDataURL('image/png');
    showToast('高清确认单已生成，长按图片可保存或转发');
  } catch {
    showToast('生成图片失败，请重试');
  } finally {
    generating.value = false;
  }
}
</script>
