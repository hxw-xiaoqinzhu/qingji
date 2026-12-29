<template>
  <van-popup
    :show="show"
    position="bottom"
    teleport="body"
    round
    :style="{ height: '90vh', maxWidth: '480px', left: '0', right: '0', margin: '0 auto' }"
    class="overflow-hidden flex flex-col"
    @update:show="emit('update:show', $event)"
  >
    <div class="flex flex-col h-full bg-surface text-ink">
      <div class="w-9 h-1 rounded-full bg-ink/15 mx-auto mt-2.5 mb-1 shrink-0" />
      <div class="px-5 py-2.5 flex items-center justify-between border-b border-brand/10 shrink-0">
        <div>
          <h3 class="text-[16px] font-semibold text-ink">✨ 妆前 / 完妆滑动对比卡</h3>
          <p class="text-[11px] text-ink-muted mt-0.5">左右丝滑拉帘对比 · 一键生成小红书晒单海报</p>
        </div>
        <button
          type="button"
          class="w-7 h-7 rounded-full bg-brand-soft/75 text-ink-secondary flex items-center justify-center pressable"
          aria-label="关闭"
          @click="emit('update:show', false)"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-4">
        <!-- Poster Exportable Frame -->
        <div
          ref="posterRef"
          class="rounded-[24px] p-3.5 relative overflow-hidden"
          :style="posterCardStyle"
        >
          <!-- Interactive Before / After Curtain Viewport -->
          <div
            class="ba-stage relative w-full aspect-[4/5] rounded-[18px] overflow-hidden select-none bg-brand-soft/50"
            :style="{ '--ba-pos': `${sliderPos}%` }"
          >
            <!-- AFTER (Full Background Layer) -->
            <img
              v-if="afterSrc"
              :src="afterSrc"
              alt="完妆效果"
              class="absolute inset-0 w-full h-full object-cover"
              crossorigin="anonymous"
            />
            <div v-else class="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-brand-soft to-surface text-ink-muted">
              <Sparkles class="w-8 h-8 text-brand mb-2 opacity-70" />
              <span class="text-[12.5px] font-medium">请上传「完妆高定」照片</span>
            </div>

            <!-- BEFORE (Clipped Left Layer via GPU clip-path) -->
            <div class="ba-before-layer absolute inset-0 overflow-hidden">
              <img
                v-if="beforeSrc"
                :src="beforeSrc"
                alt="妆前/试妆"
                class="w-full h-full object-cover"
                crossorigin="anonymous"
              />
              <div v-else class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-ink/10 to-brand-soft/70 text-ink-muted">
                <Camera class="w-8 h-8 text-ink-muted mb-2 opacity-65" />
                <span class="text-[12.5px] font-medium">请上传「素颜 / 妆前」照片</span>
              </div>
            </div>

            <!-- Corner Pills -->
            <span class="ba-tag left-3">{{ beforeLabel }}</span>
            <span class="ba-tag right-3">{{ afterLabel }}</span>

            <!-- Divider Line + Glass Handle -->
            <div class="ba-divider pointer-events-none" aria-hidden="true">
              <div class="ba-handle">
                <span>‹</span>
                <span>›</span>
              </div>
            </div>

            <!-- Native Accessible Range Input (Modern Web Guidance Best Practice) -->
            <input
              v-model.number="sliderPos"
              type="range"
              min="4"
              max="96"
              step="1"
              aria-label="拖动对比妆前与完妆效果"
              :aria-valuetext="`妆前展示 ${sliderPos}%`"
              class="ba-range-input"
            />
          </div>

          <!-- Studio Signature Footer inside Poster -->
          <div class="mt-3 px-1 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <StudioAvatar :src="auth.user?.avatarUrl" :size="34" rounded-class="rounded-full" />
              <div class="min-w-0">
                <div class="text-[13px] font-bold truncate" :style="{ color: posterTextColor }">
                  {{ lookTitle || `${auth.user?.studioName || '晴记'} · 新娘高定妆造` }}
                </div>
                <div class="text-[10.5px] truncate opacity-75" :style="{ color: posterTextColor }">
                  {{ auth.user?.studioName || '晴记新娘妆造工作室' }} · {{ ui.themeConfig.badge }}
                </div>
              </div>
            </div>
            <span
              class="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] font-semibold"
              :style="posterPillStyle"
            >
              Before ⇄ After
            </span>
          </div>
        </div>

        <!-- Upload / Pick Controls -->
        <div class="grid grid-cols-2 gap-2.5">
          <label class="btn-unified bg-brand-soft/80 text-brand-deep border border-brand/15 text-[12.5px] !h-[40px] cursor-pointer">
            <Upload class="w-3.5 h-3.5 shrink-0" />
            <span>{{ beforeSrc ? '更换妆前图' : '选妆前 / 素颜图' }}</span>
            <input type="file" accept="image/*" class="hidden" @change="onFilePick('before', $event)" />
          </label>
          <label class="btn-unified bg-brand-soft/80 text-brand-deep border border-brand/15 text-[12.5px] !h-[40px] cursor-pointer">
            <Upload class="w-3.5 h-3.5 shrink-0" />
            <span>{{ afterSrc ? '更换完妆图' : '选完妆高定图' }}</span>
            <input type="file" accept="image/*" class="hidden" @change="onFilePick('after', $event)" />
          </label>
        </div>

        <!-- Quick Pick from Order's Existing Reference Photos (if any) -->
        <div v-if="orderPhotos.length > 0" class="space-y-1.5">
          <div class="text-[11px] font-medium text-ink-muted">也可点选当前订单相册里的图片：</div>
          <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              v-for="(url, idx) in orderPhotos"
              :key="url + idx"
              type="button"
              class="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 pressable"
              :class="beforeSrc === url || afterSrc === url ? 'border-brand' : 'border-transparent'"
              @click="assignOrderPhoto(url)"
            >
              <img :src="url" alt="" class="w-full h-full object-cover" />
              <span
                v-if="beforeSrc === url"
                class="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[9px] text-center py-0.5"
              >
                妆前
              </span>
              <span
                v-else-if="afterSrc === url"
                class="absolute bottom-0 inset-x-0 bg-brand text-white text-[9px] text-center py-0.5"
              >
                完妆
              </span>
            </button>
          </div>
        </div>

        <!-- Custom Title Input -->
        <div class="space-y-1.5">
          <label class="text-[11.5px] font-medium text-ink-secondary">海报妆造标题（可自定义）</label>
          <input
            v-model="lookTitle"
            type="text"
            maxlength="28"
            placeholder="例如：清透千金主纱妆 · 骨相提亮"
            class="w-full h-10 px-3.5 rounded-xl text-[13px] bg-brand-soft/45 border border-brand/15 text-ink outline-none focus:border-brand"
          />
        </div>

        <!-- Export HD Poster CTA -->
        <button
          type="button"
          class="w-full btn-unified btn-rose text-[14px] !h-[44px]"
          :disabled="exporting"
          @click="exportPoster"
        >
          <Download class="w-4 h-4" />
          <span>{{ exporting ? '正在生成高清对比海报…' : '保存高清对比晒单图' }}</span>
        </button>

        <!-- Saved Preview Modal for iOS Long-Press Save -->
        <div v-if="exportedDataUrl" class="rounded-2xl p-3 bg-brand-soft/45 border border-brand/18 space-y-2 text-center">
          <div class="text-[11.5px] font-medium text-brand-deep">
            ✨ 海报已生成！iPhone 可直接长按下方图片保存到相册
          </div>
          <img :src="exportedDataUrl" alt="妆前妆后对比海报" class="w-full rounded-xl shadow-md" />
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import { Camera, Download, Sparkles, Upload, X } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { triggerMicroCelebration } from '@/utils/celebration';
import StudioAvatar from '@/components/StudioAvatar.vue';

const props = withDefaults(
  defineProps<{
    show: boolean;
    initialTitle?: string;
    orderPhotos?: string[];
  }>(),
  {
    initialTitle: '',
    orderPhotos: () => [],
  }
);

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();

const auth = useAuthStore();
const ui = useUiStore();

const sliderPos = ref(50);
const beforeSrc = ref('');
const afterSrc = ref('');
const beforeLabel = ref('Before · 妆前');
const afterLabel = ref('After · 完妆');
const lookTitle = ref('');
const exporting = ref(false);
const exportedDataUrl = ref('');
const posterRef = ref<HTMLElement | null>(null);

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      lookTitle.value = props.initialTitle || '';
      exportedDataUrl.value = '';
      if (!beforeSrc.value && props.orderPhotos.length >= 2) {
        beforeSrc.value = props.orderPhotos[0];
        afterSrc.value = props.orderPhotos[1];
      } else if (!afterSrc.value && props.orderPhotos.length === 1) {
        afterSrc.value = props.orderPhotos[0];
      }
    }
  }
);

function onFilePick(slot: 'before' | 'after', e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || '');
    if (slot === 'before') beforeSrc.value = dataUrl;
    else afterSrc.value = dataUrl;
    exportedDataUrl.value = '';
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function assignOrderPhoto(url: string) {
  if (!beforeSrc.value || (beforeSrc.value && afterSrc.value && beforeSrc.value !== url)) {
    beforeSrc.value = url;
  } else {
    afterSrc.value = url;
  }
  exportedDataUrl.value = '';
}

const posterCardStyle = computed(() => ui.themeConfig.posterCardStyle);
const posterTextColor = computed(() => (ui.isDarkSurface ? '#F2F4FC' : '#1F1B24'));
const posterPillStyle = computed(() => {
  if (ui.isStarlight) return { background: 'rgba(124, 140, 255, 0.24)', color: '#F2D696' };
  if (ui.isDarkSurface) return { background: 'rgba(255, 255, 255, 0.12)', color: '#F5E6CE' };
  return { background: 'rgb(var(--c-brand-soft))', color: 'rgb(var(--c-brand-deep))' };
});

async function exportPoster() {
  if (!beforeSrc.value || !afterSrc.value) {
    showToast('请先选择「妆前」和「完妆」两张照片');
    return;
  }
  if (!posterRef.value) return;
  exporting.value = true;
  try {
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(posterRef.value, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
      logging: false,
    });
    const url = canvas.toDataURL('image/png');
    exportedDataUrl.value = url;
    triggerMicroCelebration({ theme: ui.activeTheme, count: 26 });

    // Also trigger direct download on desktop/Android
    const a = document.createElement('a');
    a.href = url;
    a.download = `晴记对比图-${Date.now()}.png`;
    a.click();
    showToast('对比晒单海报已生成 ✨');
  } catch {
    showToast('生成海报失败，请重新选择本地相册照片重试');
  } finally {
    exporting.value = false;
  }
}
</script>

<style scoped>
.ba-before-layer {
  clip-path: inset(0 calc(100% - var(--ba-pos, 50%)) 0 0);
  will-change: clip-path;
}

.ba-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--ba-pos, 50%);
  width: 2px;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 0 12px rgba(0, 0, 0, 0.35);
}

.ba-handle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(10px);
  color: #18181b;
  font-size: 16px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28), inset 0 1px 0 #ffffff;
}

.ba-tag {
  position: absolute;
  top: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  color: #ffffff;
  background: rgba(12, 16, 30, 0.56);
  backdrop-filter: blur(8px);
  pointer-events: none;
  z-index: 3;
}

.ba-range-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
  z-index: 5;
  touch-action: pan-y;
}

.ba-range-input:focus-visible + .ba-divider,
.ba-range-input:focus-visible {
  outline: 2px solid rgb(var(--c-brand));
  outline-offset: -2px;
}
</style>
