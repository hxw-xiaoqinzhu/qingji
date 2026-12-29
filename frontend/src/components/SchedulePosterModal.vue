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
    <div class="p-5 pb-safe-sheet">
      <div class="sheet-grabber" />
      <div class="sheet-header">
        <div class="min-w-0">
          <h3 class="sheet-title">月度档期分享海报</h3>
          <p class="sheet-subtitle">已自动隐私脱敏 · 适合发朋友圈与小红书</p>
        </div>
        <button
          type="button"
          class="icon-btn-white shrink-0"
          @click="emit('update:show', false)"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Magazine Poster Canvas -->
      <div class="flex justify-center">
        <div
          ref="posterRef"
          class="w-full max-w-[344px] rounded-[26px] p-6 relative overflow-hidden"
          :style="ui.themeConfig.posterCardStyle"
        >
          <template v-if="ui.isChristmas">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[112px] overflow-hidden">
              <img
                src="/themes/christmas/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-92"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 56%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isSakura">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[112px] overflow-hidden">
              <img
                src="/themes/sakura/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-92"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.55) 56%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isStarlight">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[114px] overflow-hidden">
              <img
                src="/themes/starlight/theme-banner.jpg?v=2"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 56%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isCny">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[116px] overflow-hidden">
              <img
                src="/themes/cny/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 56%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 56%, transparent 100%);"
              />
            </div>
          </template>

          <div class="flex items-start justify-between mb-5 relative z-10" :class="ui.hasFestiveArt ? 'pt-9' : ''">
            <div>
              <p
                class="text-[10px] uppercase tracking-[0.22em] font-semibold"
                :class="ui.isDarkSurface ? 'text-brand-deep' : 'text-brand'"
              >
                {{
                  ui.isCny
                    ? '🧧 NEW YEAR SCHEDULE'
                    : ui.isChristmas
                      ? '🎄 CHRISTMAS SCHEDULE'
                      : ui.isSakura
                        ? '🌸 SAKURA SCHEDULE'
                        : ui.isStarlight
                          ? '🌌 STARLIGHT SCHEDULE'
                          : 'MAKEUP SCHEDULE'
                }}
              </p>
              <h2 class="text-[22px] font-semibold text-ink tabular-nums mt-1">
                {{ year }}年{{ month }}月档期表
              </h2>
              <p class="text-[12px] text-ink-secondary mt-1 font-medium">{{ studioName }}</p>
            </div>
            <div class="px-3 py-1.5 rounded-full bg-brand-soft text-brand-deep text-[11px] font-semibold tabular-nums">
              余 {{ availableCount }} 天可约
            </div>
          </div>

          <div class="grid grid-cols-7 text-center text-[11px] text-ink-muted mb-2 font-medium relative z-10">
            <span v-for="w in ['一', '二', '三', '四', '五', '六', '日']" :key="w">{{ w }}</span>
          </div>

          <div class="grid grid-cols-7 gap-1.5 relative z-10">
            <div v-for="n in leadingBlanks" :key="'b-' + n" class="h-10" />
            <div
              v-for="cell in posterDays"
              :key="cell.date"
              class="h-10 rounded-[12px] flex flex-col items-center justify-center tabular-nums"
              :class="
                cell.status === 'BUSY'
                  ? 'btn-rose !shadow-none text-white'
                  : cell.status === 'REST'
                    ? 'bg-status-rest-bg text-status-rest-text border border-brand/10'
                    : 'bg-white text-ink border border-brand/15'
              "
            >
              <span class="text-[13px] font-semibold leading-none">{{ cell.day }}</span>
              <span class="text-[9px] mt-1 leading-none">
                {{ cell.status === 'BUSY' ? '已定' : cell.status === 'REST' ? '休息' : '可约' }}
              </span>
            </div>
          </div>

          <div
            class="mt-5 pt-4 flex items-center justify-between text-[11px] text-ink-secondary relative z-10"
            :style="{ borderTop: ui.themeConfig.dashedBorder }"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex items-center gap-1">
                <i class="w-2 h-2 rounded-full border border-brand bg-white inline-block" />可约
              </span>
              <span class="flex items-center gap-1">
                <i class="w-2 h-2 rounded-full bg-brand inline-block" />已定
              </span>
              <span class="flex items-center gap-1">
                <i class="w-2 h-2 rounded-full bg-status-rest-text/45 inline-block" />休息
              </span>
            </div>
            <span class="text-brand-deep font-medium">私信试妆 · 定金锁档</span>
          </div>
        </div>
      </div>

      <div v-if="generatedUrl" class="mt-4 text-center">
        <p class="text-[12px] text-brand-deep mb-2">长按下方海报即可保存至手机相册</p>
        <img
          :src="generatedUrl"
          alt="档期海报"
          class="saveable-poster-img w-44 mx-auto rounded-2xl shadow-card cursor-zoom-in"
          @click="showLightbox = true"
        />
      </div>

      <div class="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          class="btn-unified btn-glass"
          @click="copyShareLink"
        >
          复制只读档期链接
        </button>
        <button
          type="button"
          :disabled="rendering"
          class="btn-unified btn-rose text-white disabled:opacity-60"
          @click="generatePoster"
        >
          {{ rendering ? '绘制海报中...' : '保存高清海报' }}
        </button>
      </div>
    </div>
  </van-popup>
  <SaveImageLightbox
    v-model:show="showLightbox"
    :image-url="generatedUrl"
    :title="`${studioName}-${year}年${month}月档期`"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { showToast } from 'vant';
import { X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { saveDataUrlImage } from '@/utils/saveImage';
import SaveImageLightbox from '@/components/SaveImageLightbox.vue';
import type { Order } from '@/types';

const ui = useUiStore();

const props = defineProps<{
  show: boolean;
  year: number;
  month: number;
  studioName: string;
  shareToken: string;
  orders: Order[];
  blockedDates?: string[];
}>();

const emit = defineEmits<{ (e: 'update:show', val: boolean): void }>();

const posterRef = ref<HTMLElement | null>(null);
const rendering = ref(false);
const generatedUrl = ref('');
const showLightbox = ref(false);

watch(
  [() => props.show, () => props.year, () => props.month, () => ui.activeTheme],
  () => {
    generatedUrl.value = '';
  }
);

const firstDay = computed(() => dayjs(`${props.year}-${String(props.month).padStart(2, '0')}-01`));
const leadingBlanks = computed(() => {
  const dow = firstDay.value.day();
  return dow === 0 ? 6 : dow - 1;
});

const posterDays = computed(() => {
  const daysInMonth = firstDay.value.daysInMonth();
  const busySet = new Set<string>();
  const restSet = new Set<string>(props.blockedDates || []);

  for (const o of props.orders) {
    if (o.status === 'CANCELLED') continue;
    const start = dayjs(o.serviceDate);
    if (!start.isValid()) continue;
    const rawEnd = o.endDate ? dayjs(o.endDate) : start;
    const end = rawEnd.isValid() && !rawEnd.isBefore(start) ? rawEnd : start;
    let cur = start;
    for (let guard = 0; guard <= 120 && !cur.isAfter(end); guard++) {
      busySet.add(cur.format('YYYY-MM-DD'));
      cur = cur.add(1, 'day');
    }
  }

  const list: Array<{ date: string; day: number; status: 'AVAILABLE' | 'BUSY' | 'REST' }> = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = firstDay.value.date(d).format('YYYY-MM-DD');
    const status = busySet.has(date) ? 'BUSY' : restSet.has(date) ? 'REST' : 'AVAILABLE';
    list.push({ date, day: d, status });
  }
  return list;
});

const availableCount = computed(() => posterDays.value.filter((d) => d.status === 'AVAILABLE').length);

async function generatePoster() {
  if (!posterRef.value) return;
  rendering.value = true;
  try {
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(posterRef.value, {
      scale: 3,
      useCORS: true,
      backgroundColor: ui.themeConfig.pageBg,
    });
    const url = canvas.toDataURL('image/png');
    generatedUrl.value = url;

    const res = await saveDataUrlImage({
      dataUrl: url,
      filename: `${props.studioName}-${props.year}年${props.month}月档期.png`,
      title: `${props.studioName} ${props.year}年${props.month}月档期`,
    });
    if (res.method === 'shared') {
      showToast('已调起系统分享 / 存储图像');
    } else if (res.method === 'downloaded') {
      showToast('高清档期海报已开始下载');
    } else if (res.method === 'longpress') {
      showLightbox.value = true;
    }
  } catch {
    showToast('生成失败，请重试');
  } finally {
    rendering.value = false;
  }
}

async function copyShareLink() {
  const link = `${window.location.origin}/s/${props.shareToken}`;
  await copyToClipboard(link, '已复制脱敏档期链接');
}
</script>
