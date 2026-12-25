<template>
  <van-popup
    :show="show"
    teleport="body"
    position="bottom"
    round
    :style="{
      maxHeight: 'calc(var(--app-height, 100vh) * 0.92)',
      backgroundColor: ui.themeConfig.popupBg,
    }"
    @update:show="emit('update:show', $event)"
  >
    <div v-if="order" class="p-5 pb-safe-sheet">
      <div class="sheet-grabber" />
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-[17px] font-semibold text-ink">新娘档期锁定确认函</h3>
          <p class="text-[12px] text-ink-muted">仪式感满满的电子预约函，可一键保存发给新娘</p>
        </div>
        <button
          type="button"
          class="icon-btn-white"
          @click="emit('update:show', false)"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="flex justify-center">
        <div
          ref="cardRef"
          class="w-full max-w-[344px] rounded-[26px] p-6 relative overflow-hidden"
          :style="ui.themeConfig.posterCardStyle"
        >
          <template v-if="ui.isChristmas">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[102px] overflow-hidden">
              <img
                src="/themes/christmas/night-village-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-center opacity-82"
              />
              <div
                class="absolute inset-0"
                style="background: linear-gradient(180deg, rgba(21,25,35,0.14) 0%, rgba(23,28,40,0.72) 66%, #171C28 100%);"
              />
            </div>
            <img
              src="/themes/christmas/night-lantern.png"
              alt=""
              class="pointer-events-none absolute top-1 right-2.5 w-[42px] opacity-90"
            />
          </template>
          <template v-else-if="ui.isPersimmon">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[112px] overflow-hidden">
              <img
                src="/themes/persimmon/persimmon-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-90"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isCny">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[118px] overflow-hidden">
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
              class="pointer-events-none absolute top-0 right-1.5 w-[58px] opacity-90"
            />
          </template>

          <div
            class="text-center pb-4 relative z-10"
            :class="ui.hasFestiveArt ? 'pt-10' : ''"
            :style="{ borderBottom: ui.themeConfig.dashedBorder }"
          >
            <p
              class="text-[10px] uppercase tracking-[0.26em] font-semibold"
              :class="ui.isDarkSurface ? 'text-brand-deep' : 'text-brand'"
            >
              {{
                ui.isCny
                  ? '🧧 NEW YEAR BRIDAL RESERVATION'
                  : ui.isChristmas
                    ? '🎄 CHRISTMAS BRIDAL RESERVATION'
                    : 'BRIDAL RESERVATION'
              }}
            </p>
            <h2 class="text-[20px] font-semibold text-ink mt-1.5">{{ studioName }}</h2>
            <p class="text-[11px] text-ink-secondary mt-1">♥ 您的重要时刻 · 专属妆造档期已锁定 ♥</p>
          </div>

          <div class="mt-4 space-y-2.5 text-[13px] relative z-10">
            <div class="flex justify-between">
              <span class="text-ink-muted">预约新娘</span>
              <span class="font-semibold text-ink">{{ order.clientName }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-muted">服务日期</span>
              <span class="font-medium text-ink tabular-nums">
                {{ order.serviceDate }}{{ order.endDate ? ` 至 ${order.endDate}` : '' }}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-muted">服务时间</span>
              <span class="font-medium text-ink tabular-nums">{{ order.startTime }} - {{ order.endTime }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-muted">定制套餐</span>
              <span class="font-medium text-brand-deep">{{ order.serviceType }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-muted">出妆地点</span>
              <span class="font-medium text-ink text-right max-w-[185px]">{{ order.location || '待确认' }}</span>
            </div>
          </div>

          <div
            class="mt-4 rounded-2xl p-3.5 space-y-2 text-[13px] tabular-nums relative z-10 bg-brand-soft border border-brand/15"
          >
            <div class="flex justify-between">
              <span class="text-ink-secondary">套餐总额</span>
              <span class="font-semibold text-ink">¥{{ order.totalAmount }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-secondary">已收定金</span>
              <span class="font-semibold text-status-locked-text">¥{{ order.depositPaid }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-ink-secondary">待付尾款</span>
              <span class="font-semibold text-brand-deep">¥{{ order.balanceDue }}</span>
            </div>
          </div>

          <div
            v-if="noticeTemplate"
            class="mt-4 p-3.5 rounded-2xl bg-white border border-brand/10 text-[11px] text-ink-secondary leading-relaxed whitespace-pre-line"
          >
            <div class="font-semibold text-brand-deep mb-1">妆前护肤与准备贴士</div>
            {{ noticeTemplate }}
          </div>
        </div>
      </div>

      <div v-if="generatedUrl" class="mt-4 text-center">
        <p class="text-[12px] text-brand-deep mb-2">长按图片可直接保存发送给新娘</p>
        <img :src="generatedUrl" alt="确认函" class="w-44 mx-auto rounded-2xl shadow-card" />
      </div>

      <div class="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          class="btn-unified btn-glass"
          @click="copyConfirmText"
        >
          复制文案
        </button>
        <button
          type="button"
          :disabled="rendering"
          class="btn-unified btn-rose text-white disabled:opacity-60"
          @click="generateImage"
        >
          {{ rendering ? '绘制中...' : '保存图片' }}
        </button>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import html2canvas from 'html2canvas';
import { showToast } from 'vant';
import { X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import type { Order } from '@/types';

const ui = useUiStore();

const props = defineProps<{
  show: boolean;
  order: Order | null;
  studioName: string;
  noticeTemplate: string;
}>();

const emit = defineEmits<{ (e: 'update:show', val: boolean): void }>();
const cardRef = ref<HTMLElement | null>(null);
const rendering = ref(false);
const generatedUrl = ref('');

async function copyConfirmText() {
  if (!props.order) return;
  const o = props.order;
  const lines = [
    `✨ 【${props.studioName} · 新娘档期锁定确认函】`,
    '',
    `亲爱的 ${o.clientName}，您的妆造档期已为您专属锁定：`,
    `· 服务日期：${o.serviceDate}${o.endDate && o.endDate !== o.serviceDate ? ` 至 ${o.endDate}` : ''}`,
    `· 服务时间：${o.startTime} - ${o.endTime}`,
    `· 妆造项目：${o.serviceType}`,
    `· 服务地点：${o.location || '待进一步确认'}`,
    `· 订单总额：¥${o.totalAmount}（已付定金 ¥${o.depositPaid}，待付尾款 ¥${o.balanceDue}）`,
  ];
  if (props.noticeTemplate?.trim()) {
    lines.push('', '🌷 妆前护肤与准备贴士：', props.noticeTemplate.trim());
  }
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('已复制确认函文案，可直接粘贴发给新娘');
  } catch {
    showToast('复制失败，请手动复制');
  }
}

async function generateImage() {
  if (!cardRef.value || !props.order) return;
  rendering.value = true;
  try {
    const canvas = await html2canvas(cardRef.value, {
      scale: 3,
      useCORS: true,
      backgroundColor: ui.themeConfig.pageBg,
    });
    const url = canvas.toDataURL('image/png');
    generatedUrl.value = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = `预约确认函-${props.order.clientName}-${props.order.serviceDate}.png`;
    a.click();
    showToast('高清确认函已生成');
  } catch {
    showToast('生成失败');
  } finally {
    rendering.value = false;
  }
}
</script>
