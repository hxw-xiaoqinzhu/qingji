<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{ maxHeight: '92vh' }"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-5 pb-safe-sheet flex flex-col max-h-[90vh]">
      <div class="sheet-grabber" />
      <div class="flex items-center justify-between mb-3">
        <div>
          <h3 class="text-[16px] font-semibold text-ink">新娘档期电子确认单</h3>
          <p class="text-[11.5px] text-ink-muted mt-0.5">生成高清长图直接发送微信给新娘确认</p>
        </div>
        <button type="button" class="ios27-icon-btn" @click="emit('update:show', false)">
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="overflow-y-auto no-scrollbar flex-1 py-1">
        <!-- Rendered PNG Image if already captured, otherwise live DOM card -->
        <div v-if="generatedUrl" class="space-y-3">
          <img :src="generatedUrl" alt="档期确认单" class="w-full rounded-[22px] shadow-md border border-brand/15" />
          <p class="text-center text-[11.5px] text-ink-muted">长按上方图片即可保存到相册或转发给微信好友</p>
        </div>

        <div
          v-else
          ref="cardEl"
          class="relative overflow-hidden rounded-[22px] p-5 text-ink"
          :style="ui.themeConfig.posterCardStyle"
        >
          <template v-if="ui.isChristmas">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[106px] overflow-hidden">
              <img
                src="/themes/christmas/night-village-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-center opacity-85"
              />
              <div
                class="absolute inset-0"
                style="background: linear-gradient(180deg, rgba(21,25,35,0.12) 0%, rgba(23,28,40,0.68) 65%, #171C28 100%);"
              />
            </div>
            <img
              src="/themes/christmas/night-lantern.png"
              alt=""
              class="pointer-events-none absolute top-1 right-2.5 w-[44px] opacity-90"
            />
          </template>
          <template v-else-if="ui.isPersimmon">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[116px] overflow-hidden">
              <img
                src="/themes/persimmon/persimmon-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-90"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isCny">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[120px] overflow-hidden">
              <img
                src="/themes/cny/fireworks-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-top opacity-85"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%);"
              />
            </div>
            <img
              src="/themes/cny/red-lanterns.png"
              alt=""
              class="pointer-events-none absolute top-0 right-1.5 w-[60px] opacity-90"
            />
          </template>
          <div
            class="relative z-10 flex items-start justify-between pb-4"
            :class="ui.hasFestiveArt ? 'pt-12' : ''"
            :style="{ borderBottom: ui.themeConfig.dashedBorder }"
          >
            <div>
              <div
                class="text-[10px] tracking-[0.22em] uppercase font-semibold"
                :class="ui.isDarkSurface ? 'text-brand-deep' : 'text-brand'"
              >
                {{
                  ui.isCny
                    ? '🧧 NEW YEAR EDITION · CONFIRMATION'
                    : ui.isChristmas
                      ? '🎄 CHRISTMAS EDITION · CONFIRMATION'
                      : 'BOOKING CONFIRMATION'
                }}
              </div>
              <div class="text-[18px] font-semibold text-ink mt-1">{{ studioName || '晴记化妆室' }}</div>
              <div class="text-[11px] text-ink-muted mt-0.5">档期确认与收款凭证</div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand-soft text-brand-deep">
              {{ order.balanceDue <= 0 ? '已结清' : order.depositPaid > 0 ? '已锁档' : '已预约' }}
            </span>
          </div>

          <div
            class="py-4 space-y-2.5 text-[13px]"
            :style="{ borderBottom: ui.themeConfig.dashedBorder }"
          >
            <div class="flex justify-between gap-2">
              <span class="text-ink-muted shrink-0">客户姓名</span>
              <span class="font-semibold text-right">{{ order.clientName }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-ink-muted shrink-0">服务项目</span>
              <span class="font-medium text-right">{{ order.serviceType || order.title }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-ink-muted shrink-0">服务日期</span>
              <span class="font-semibold tabular-nums text-right">
                {{ order.serviceDate }}{{ order.endDate ? ` 至 ${order.endDate}` : '' }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-ink-muted shrink-0">服务时段</span>
              <span class="tabular-nums text-right">{{ order.startTime }} - {{ order.endTime }}</span>
            </div>
            <div v-if="order.location" class="flex justify-between gap-2">
              <span class="text-ink-muted shrink-0">服务地点</span>
              <span class="text-right">{{ order.location }}</span>
            </div>
          </div>

          <!-- Extra Items if any -->
          <div
            v-if="order.extraItems && order.extraItems.length > 0"
            class="py-3.5 space-y-1.5 text-[12.5px]"
            :style="{ borderBottom: ui.themeConfig.dashedBorder }"
          >
            <div class="text-[11px] font-semibold text-ink-muted mb-1">加项明细</div>
            <div v-for="item in order.extraItems" :key="item.id || item.name" class="flex justify-between">
              <span class="text-ink-secondary">{{ item.name }} × {{ item.quantity }}</span>
              <span class="tabular-nums">¥{{ item.subtotal }}</span>
            </div>
          </div>

          <!-- Financial Summary -->
          <div class="py-4 grid grid-cols-3 gap-2 text-center rounded-2xl bg-brand-soft mt-3.5 px-2">
            <div>
              <div class="text-[10.5px] text-ink-muted">合同总价</div>
              <div class="text-[15px] font-bold tabular-nums mt-0.5">¥{{ Number(order.totalAmount || 0).toFixed(0) }}</div>
            </div>
            <div>
              <div class="text-[10.5px] text-ink-muted">已付金额</div>
              <div class="text-[15px] font-bold tabular-nums text-brand-deep mt-0.5">¥{{ Number(order.depositPaid || 0).toFixed(0) }}</div>
            </div>
            <div>
              <div class="text-[10.5px] text-ink-muted">待付尾款</div>
              <div class="text-[15px] font-bold tabular-nums text-champagne mt-0.5">¥{{ Number(order.balanceDue || 0).toFixed(0) }}</div>
            </div>
          </div>

          <div
            v-if="noticeTemplate"
            class="mt-4 pt-3.5 text-[11.5px] text-ink-secondary leading-relaxed whitespace-pre-line"
            :style="{ borderTop: ui.themeConfig.dashedBorder }"
          >
            <div class="text-[11px] font-semibold text-brand-deep mb-1">✨ 妆前温馨提示</div>
            {{ noticeTemplate }}
          </div>

          <div class="mt-4 pt-3 text-center text-[10.5px] text-ink-muted">
            由「晴记」生成 · 期待为您呈现最美时刻
          </div>
        </div>
      </div>

      <div class="pt-3 flex gap-2.5 shrink-0">
        <button v-if="generatedUrl" type="button" class="btn-unified btn-glass flex-1" @click="generatedUrl = ''">
          重新编辑预览
        </button>
        <button
          v-if="!generatedUrl"
          type="button"
          class="btn-unified btn-rose flex-1"
          :disabled="generating"
          @click="generateImage"
        >
          {{ generating ? '正在生成高清图...' : '生成高清确认单图片' }}
        </button>
        <a
          v-else
          :href="generatedUrl"
          :download="`${order.clientName}-档期确认单.png`"
          class="btn-unified btn-rose flex-1"
        >
          下载图片
        </a>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import html2canvas from 'html2canvas';
import { showToast } from 'vant';
import { useUiStore } from '@/stores/ui';
import { X } from 'lucide-vue-next';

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

watch(
  () => props.show,
  (open) => {
    if (!open) generatedUrl.value = '';
  }
);

async function generateImage() {
  generating.value = true;
  try {
    await nextTick();
    if (!cardEl.value) return;
    const canvas = await html2canvas(cardEl.value, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: ui.themeConfig.pageBg,
    });
    generatedUrl.value = canvas.toDataURL('image/png');
    showToast('确认单已生成，长按图片可保存或转发');
  } catch {
    showToast('生成图片失败，请重试');
  } finally {
    generating.value = false;
  }
}
</script>
