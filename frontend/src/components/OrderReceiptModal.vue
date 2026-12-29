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
      <div class="sheet-header">
        <div class="min-w-0">
          <h3 class="sheet-title">新娘档期电子确认单</h3>
          <p class="sheet-subtitle">原生 3x 超清精绘 · 长按图片或点击按钮一键保存发微信</p>
        </div>
        <button type="button" class="icon-btn-white shrink-0" @click="emit('update:show', false)">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Scrollable HD PNG Preview Area (Pixel-identical to saved file, zero truncation!) -->
      <div class="overflow-y-auto no-scrollbar flex-1 py-1">
        <div v-if="posterDataUrl && !rendering" class="flex flex-col items-center space-y-2.5">
          <img
            :src="posterDataUrl"
            :alt="`${order?.clientName || '新娘'}-档期电子确认单`"
            class="saveable-poster-img w-full max-w-[356px] rounded-[24px] shadow-[0_14px_34px_-12px_rgba(15,18,32,0.22)] cursor-zoom-in"
            @click="showLightbox = true"
          />
          <p class="text-center text-[11px] text-ink-muted">
            直接<strong class="text-ink-secondary">长按上方确认单</strong>或轻触放大保存 · 文字清晰完整不截断
          </p>
        </div>

        <div v-else class="flex flex-col items-center py-2">
          <div class="skeleton-box w-full max-w-[356px] h-[440px] rounded-[24px]" />
          <p class="text-[12px] text-ink-muted mt-3 flex items-center gap-1.5">
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
            <span>正在精绘 3x 超清电子确认单...</span>
          </p>
        </div>
      </div>

      <!-- Single-Row Non-Wrapping Action Buttons -->
      <div class="pt-3.5 flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          class="btn-unified btn-glass shrink-0 whitespace-nowrap px-4"
          @click="copyReceiptText"
        >
          <Copy class="w-3.5 h-3.5 shrink-0" />
          <span>复制文案</span>
        </button>

        <button
          type="button"
          class="btn-unified btn-rose text-white flex-1 whitespace-nowrap disabled:opacity-60"
          :disabled="rendering || saving || !posterDataUrl"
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
    :title="`${order?.clientName || '新娘'}-档期电子确认单`"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import { Copy, Download, Loader2, X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { statusMeta } from '@/utils/format';
import { renderBridalReceiptCanvas } from '@/utils/renderBridalReceiptCanvas';
import { detectImageSaveEnv, saveDataUrlImage } from '@/utils/saveImage';
import SaveImageLightbox from '@/components/SaveImageLightbox.vue';

const props = defineProps<{
  show: boolean;
  order: any;
  studioName?: string;
  studioPhone?: string | null;
  noticeTemplate?: string;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();

const ui = useUiStore();
const rendering = ref(false);
const saving = ref(false);
const posterDataUrl = ref('');
const showLightbox = ref(false);
let renderSeq = 0;

const env = detectImageSaveEnv();

const saveBtnLabel = computed(() => {
  if (env.isWeChat) return '放大长按保存高清图';
  if (env.isIOS) return '保存 / 分享高清图';
  return '下载高清确认单';
});

const receiptStatus = computed(() =>
  statusMeta(props.order?.status || 'RESERVED', Number(props.order?.balanceDue || 0))
);

async function renderReceipt() {
  if (!props.order) return;
  const seq = ++renderSeq;
  rendering.value = true;
  try {
    const url = await renderBridalReceiptCanvas({
      order: props.order,
      studioName: props.studioName,
      studioPhone: props.studioPhone,
      noticeTemplate: props.noticeTemplate,
      themeId: ui.activeTheme,
      variant: 'receipt',
    });
    if (seq === renderSeq) {
      posterDataUrl.value = url;
    }
  } catch (err) {
    console.error('Bridal receipt render failed:', err);
    if (seq === renderSeq) {
      showToast('确认单绘制失败，请重试');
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
    () => props.order?.updatedAt,
    () => ui.activeTheme,
  ],
  ([visible]) => {
    if (visible && props.order) {
      void renderReceipt();
    }
  },
  { immediate: true }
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

async function handleSaveImage() {
  if (!posterDataUrl.value || !props.order) return;
  saving.value = true;
  try {
    const filename = `${props.order.clientName || '新娘'}-档期电子确认单-${props.order.serviceDate || ''}.png`;
    const res = await saveDataUrlImage({
      dataUrl: posterDataUrl.value,
      filename,
      title: `${props.order.clientName || '新娘'} 档期电子确认单`,
    });
    if (res.method === 'shared') {
      showToast('已调起系统分享 / 存储图像');
    } else if (res.method === 'downloaded') {
      showToast('高清确认单已开始下载');
    } else if (res.method === 'longpress') {
      showLightbox.value = true;
    }
  } finally {
    saving.value = false;
  }
}
</script>
