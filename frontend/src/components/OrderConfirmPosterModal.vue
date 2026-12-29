<template>
  <van-popup
    :show="show"
    teleport="body"
    position="bottom"
    round
    :style="{
      maxHeight: '92vh',
      backgroundColor: ui.themeConfig.popupBg,
    }"
    @update:show="emit('update:show', $event)"
  >
    <div v-if="order" class="p-5 pb-safe-sheet flex flex-col max-h-[90vh]">
      <div class="sheet-grabber" />
      <div class="sheet-header">
        <div class="min-w-0">
          <h3 class="sheet-title">新娘档期锁定确认函</h3>
          <p class="sheet-subtitle">原生 3x 超清精绘 · 长按图片或一键保存发送给新娘</p>
        </div>
        <button
          type="button"
          class="icon-btn-white shrink-0"
          @click="emit('update:show', false)"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="overflow-y-auto no-scrollbar flex-1 py-1">
        <div v-if="posterDataUrl && !rendering" class="flex flex-col items-center space-y-2.5">
          <img
            :src="posterDataUrl"
            :alt="`${order.clientName}-档期锁定确认函`"
            class="saveable-poster-img w-full max-w-[356px] rounded-[24px] shadow-[0_14px_34px_-12px_rgba(15,18,32,0.22)] cursor-zoom-in"
            @click="showLightbox = true"
          />
          <p class="text-center text-[11px] text-ink-muted">
            直接<strong class="text-ink-secondary">长按上方确认函</strong>或轻触放大保存 · 文字完整不截断
          </p>
        </div>

        <div v-else class="flex flex-col items-center py-2">
          <div class="skeleton-box w-full max-w-[356px] h-[440px] rounded-[24px]" />
          <p class="text-[12px] text-ink-muted mt-3 flex items-center gap-1.5">
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
            <span>正在精绘 3x 超清预约确认函...</span>
          </p>
        </div>
      </div>

      <div class="pt-3.5 flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          class="btn-unified btn-glass shrink-0 whitespace-nowrap px-4"
          @click="copyConfirmText"
        >
          <Copy class="w-3.5 h-3.5 shrink-0" />
          <span>复制文案</span>
        </button>
        <button
          type="button"
          :disabled="rendering || saving || !posterDataUrl"
          class="btn-unified btn-rose text-white flex-1 whitespace-nowrap disabled:opacity-60"
          @click="handleSaveImage"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin shrink-0" />
          <Download v-else class="w-4 h-4 shrink-0" />
          <span>{{ saving ? '正在调起保存...' : saveBtnLabel }}</span>
        </button>
      </div>
    </div>
  </van-popup>

  <SaveImageLightbox
    v-model:show="showLightbox"
    :image-url="posterDataUrl"
    :title="`${order?.clientName || '新娘'}-档期锁定确认函`"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import { Copy, Download, Loader2, X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { renderBridalReceiptCanvas } from '@/utils/renderBridalReceiptCanvas';
import { detectImageSaveEnv, saveDataUrlImage } from '@/utils/saveImage';
import SaveImageLightbox from '@/components/SaveImageLightbox.vue';
import type { Order } from '@/types';

const ui = useUiStore();

const props = defineProps<{
  show: boolean;
  order: Order | null;
  studioName: string;
  noticeTemplate: string;
}>();

const emit = defineEmits<{ (e: 'update:show', val: boolean): void }>();
const rendering = ref(false);
const saving = ref(false);
const posterDataUrl = ref('');
const showLightbox = ref(false);
let renderSeq = 0;

const env = detectImageSaveEnv();
const saveBtnLabel = computed(() => {
  if (env.isWeChat) return '放大长按保存高清图';
  if (env.isIOS) return '保存 / 分享高清图';
  return '下载高清确认函';
});

async function renderLetter() {
  if (!props.order) return;
  const seq = ++renderSeq;
  rendering.value = true;
  try {
    const url = await renderBridalReceiptCanvas({
      order: props.order,
      studioName: props.studioName,
      noticeTemplate: props.noticeTemplate,
      themeId: ui.activeTheme,
      variant: 'letter',
    });
    if (seq === renderSeq) {
      posterDataUrl.value = url;
    }
  } catch (err) {
    console.error('Bridal letter render failed:', err);
    if (seq === renderSeq) {
      showToast('确认函绘制失败，请重试');
    }
  } finally {
    if (seq === renderSeq) {
      rendering.value = false;
    }
  }
}

watch(
  [
    () => props.show,
    () => props.order?.id,
    () => props.order?.status,
    () => props.order?.balanceDue,
    () => ui.activeTheme,
  ],
  ([visible]) => {
    if (visible && props.order) {
      void renderLetter();
    }
  },
  { immediate: true }
);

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
  await copyToClipboard(lines.join('\n'), '已复制确认函文案，可直接粘贴发给新娘');
}

async function handleSaveImage() {
  if (!posterDataUrl.value || !props.order) return;
  saving.value = true;
  try {
    const filename = `预约确认函-${props.order.clientName}-${props.order.serviceDate}.png`;
    const res = await saveDataUrlImage({
      dataUrl: posterDataUrl.value,
      filename,
      title: `${props.order.clientName} 预约确认函`,
    });
    if (res.method === 'shared') {
      showToast('已调起系统分享 / 存储图像');
    } else if (res.method === 'downloaded') {
      showToast('高清确认函已开始下载');
    } else if (res.method === 'longpress') {
      showLightbox.value = true;
    }
  } finally {
    saving.value = false;
  }
}
</script>
