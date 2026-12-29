<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{ maxHeight: '94vh', backgroundColor: ui.themeConfig.popupBg }"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-5 pb-safe-sheet flex flex-col max-h-[92vh]">
      <div class="sheet-grabber" />
      <div class="sheet-header">
        <div class="min-w-0">
          <h3 class="sheet-title">{{ year }} 年度化妆师成就手账</h3>
          <p class="sheet-subtitle">支持切换皮肤与隐藏金额，一键生成高清朋友圈长图</p>
        </div>
        <button type="button" class="icon-btn-white shrink-0" @click="emit('update:show', false)">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Compact Controls: Theme Style + Hide Revenue Toggle -->
      <div class="flex items-center justify-between gap-2 mb-3 shrink-0">
        <div class="inline-flex sheet-card !rounded-full p-0.5 text-[11px] overflow-x-auto no-scrollbar">
          <button
            v-for="tab in quickPosterTabs"
            :key="tab.id"
            type="button"
            class="px-2.5 py-1 rounded-full font-medium transition-colors whitespace-nowrap"
            :class="posterTheme === tab.id ? 'btn-rose text-white' : 'text-ink-secondary'"
            @click="switchPosterTheme(tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>

        <button
          type="button"
          class="px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors shrink-0 pressable"
          :class="hideMoney ? 'bg-brand-soft border border-brand/30 text-brand-deep' : 'sheet-card !rounded-full text-ink-secondary'"
          @click="toggleHideMoney"
        >
          {{ hideMoney ? '🙈 隐藏金额' : '👁 显示金额' }}
        </button>
      </div>

      <!-- Poster Preview / Generated PNG -->
      <div class="overflow-y-auto no-scrollbar flex-1 py-1">
        <div v-if="loading" class="space-y-3 py-2">
          <div class="skeleton-box h-[460px] w-full rounded-[24px]" />
        </div>

        <div v-else-if="generatedUrl" class="space-y-2.5">
          <img
            :src="generatedUrl"
            :alt="`${year}年度化妆师复盘海报`"
            class="saveable-poster-img w-full rounded-[24px] shadow-md border border-brand/15 cursor-zoom-in"
            @click="showLightbox = true"
          />
          <p class="text-center text-[11.5px] text-ink-muted">长按上方图片或点击下方按钮即可保存相册，直接分享朋友圈 ✨</p>
        </div>

        <div
          v-else-if="recap"
          ref="posterEl"
          class="relative overflow-hidden rounded-[26px] p-5"
          :style="activePosterCfg.recapOuterStyle"
        >
          <!-- Christmas Luxury Midnight Scenic Header Banner -->
          <template v-if="posterTheme === 'christmas'">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[132px] overflow-hidden">
              <img
                src="/themes/christmas/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%);"
              />
            </div>
          </template>

          <!-- Sakura Spring Blossom Banner -->
          <template v-else-if="posterTheme === 'sakura'">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[132px] overflow-hidden">
              <img
                src="/themes/sakura/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-92"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 55%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 55%, transparent 100%);"
              />
            </div>
          </template>

          <!-- Starlight Midsummer Milky Way Banner -->
          <template v-else-if="posterTheme === 'starlight'">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[132px] overflow-hidden">
              <img
                src="/themes/starlight/theme-banner.jpg?v=2"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%);"
              />
            </div>
          </template>

          <!-- CNY Festive Crimson-Gold Scenic Header Banner -->
          <template v-else-if="posterTheme === 'cny'">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[132px] overflow-hidden">
              <img
                src="/themes/cny/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.62) 55%, transparent 100%);"
              />
            </div>
          </template>

          <div class="relative z-10" :class="activePosterCfg.hasFestiveArt ? 'pt-14' : 'pt-1'">
            <!-- Header Identity -->
            <div class="flex items-center justify-between gap-2">
              <div>
                <div
                  class="text-[10px] font-bold tracking-[0.28em] uppercase"
                  :style="{ color: activePosterCfg.recapAccentHex }"
                >
                  {{ year }} ANNUAL ATELIER RECAP
                </div>
                <h4 class="text-[21px] font-bold mt-1 tracking-tight">{{ recap.studioName }}</h4>
              </div>
              <span
                class="px-3 py-1 rounded-full text-[11px] font-semibold shrink-0"
                :style="activePosterCfg.recapPillStyle"
              >
                {{
                  posterTheme === 'cny'
                    ? '🧧 春节限定典藏'
                    : posterTheme === 'christmas'
                      ? '🎄 圣诞星夜典藏'
                      : posterTheme === 'sakura'
                        ? '🌸 樱吹雪限定典藏'
                        : posterTheme === 'starlight'
                          ? '✨ 仲夏星河典藏'
                          : `${activePosterCfg.emoji} 年度手账`
                }}
              </span>
            </div>

            <!-- Persona Keyword Badge -->
            <div
              class="mt-4 rounded-[20px] p-4 flex items-center justify-between gap-3"
              :style="activePosterCfg.recapInnerCardStyle"
            >
              <div class="min-w-0 flex-1">
                <div class="text-[11px] opacity-70">{{ year }} 年度化妆师关键词</div>
                <div class="text-[20px] font-bold mt-1" :style="{ color: activePosterCfg.recapAccentHex }">
                  「{{ recap.personaTag }}」
                </div>
                <p class="text-[12px] mt-1 leading-relaxed opacity-80">
                  {{ recap.personaDesc }}
                </p>
              </div>
              <div v-if="posterTheme === 'christmas'" class="relative w-[68px] h-[68px] shrink-0">
                <img
                  src="/themes/christmas/night-gifts-square.jpg"
                  alt=""
                  class="w-full h-full rounded-2xl object-cover border border-[#EBBF7C]/40 shadow-lg"
                />
              </div>
              <div v-else-if="posterTheme === 'cny'" class="relative w-[68px] h-[68px] shrink-0">
                <img
                  src="/themes/cny/chibi-nian-sticker.png"
                  alt=""
                  class="w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(180,30,24,0.22)]"
                />
              </div>
            </div>

            <!-- 4 Core KPI Tiles -->
            <div class="grid grid-cols-2 gap-2.5 mt-3.5 tabular-nums">
              <div class="rounded-[18px] p-3.5" :style="activePosterCfg.recapInnerCardStyle">
                <div class="text-[11px] opacity-70">全年服务妆造</div>
                <div class="text-[24px] font-bold mt-1 leading-none">
                  {{ recap.totalOrders }}
                  <span class="text-[12px] font-medium opacity-70">单</span>
                </div>
                <div class="text-[11px] mt-1.5 opacity-65">
                  陪伴 {{ recap.uniqueClients }} 位新娘 · 出妆 {{ recap.workDays }} 天
                </div>
              </div>

              <div class="rounded-[18px] p-3.5" :style="activePosterCfg.recapInnerCardStyle">
                <div class="text-[11px] opacity-70">年度总营收</div>
                <div
                  class="text-[22px] font-bold mt-1 leading-none truncate"
                  :style="{ color: activePosterCfg.recapAccentHex }"
                >
                  {{ hideMoney ? '¥****' : `¥${Math.round(recap.totalRevenue).toLocaleString('zh-CN')}` }}
                </div>
                <div class="text-[11px] mt-1.5 opacity-65">
                  实收 {{ hideMoney ? '¥****' : `¥${Math.round(recap.receivedAmount).toLocaleString('zh-CN')}` }}
                </div>
              </div>

              <div class="rounded-[18px] p-3.5" :style="activePosterCfg.recapInnerCardStyle">
                <div class="text-[11px] opacity-70">全年最忙高峰月</div>
                <div class="text-[22px] font-bold mt-1 leading-none">
                  {{ recap.busiestMonth ? `${recap.busiestMonth.month}月` : '--' }}
                </div>
                <div class="text-[11px] mt-1.5 opacity-65">
                  {{ recap.busiestMonth ? `单月完成 ${recap.busiestMonth.count} 场妆造` : '蓄力启航中' }}
                </div>
              </div>

              <div class="rounded-[18px] p-3.5" :style="activePosterCfg.recapInnerCardStyle">
                <div class="text-[11px] opacity-70">最早星光出妆</div>
                <div class="text-[22px] font-bold mt-1 leading-none">
                  {{ recap.earliestStartTime || '--:--' }}
                </div>
                <div class="text-[11px] mt-1.5 truncate opacity-65">
                  {{ recap.topServiceType ? `王牌：${recap.topServiceType.name}` : '用心雕琢每场妆容' }}
                </div>
              </div>
            </div>

            <!-- 12-Month Rhythm Mini Spark Bars -->
            <div class="mt-3.5 rounded-[18px] p-3.5" :style="activePosterCfg.recapInnerCardStyle">
              <div class="flex items-center justify-between text-[11px] mb-2.5 opacity-75">
                <span>12 个月出妆足迹</span>
                <span v-if="recap.topLocation" class="truncate max-w-[160px]">最常赴约：{{ recap.topLocation }}</span>
              </div>
              <div class="grid grid-cols-12 gap-1 items-end h-[54px] pt-1">
                <div
                  v-for="m in recap.monthlyBreakdown"
                  :key="m.month"
                  class="flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div
                    class="w-2.5 rounded-full transition-all"
                    :style="{
                      height: `${Math.max(5, Math.round((m.count / maxMonthCount) * 38))}px`,
                      background:
                        m.count > 0
                          ? activePosterCfg.recapBarGrad
                          : activePosterCfg.isDarkSurface
                            ? 'rgba(255, 255, 255, 0.12)'
                            : 'rgba(0, 0, 0, 0.08)',
                    }"
                  />
                  <span class="text-[9px] tabular-nums opacity-65">{{ m.month }}</span>
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div class="mt-4 pt-3 flex items-center justify-between text-[10.5px] opacity-70">
              <span>由「晴记」生成 · 记录每一场双向奔赴</span>
              <span class="font-semibold">{{ year }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Action Buttons -->
      <div class="pt-3 flex gap-2.5 shrink-0">
        <button v-if="generatedUrl" type="button" class="btn-unified btn-glass flex-1" @click="generatedUrl = ''">
          重新调整
        </button>
        <button
          v-if="!generatedUrl"
          type="button"
          :disabled="generating || !recap"
          class="btn-unified btn-rose flex-1 text-white disabled:opacity-60"
          @click="generatePoster"
        >
          {{ generating ? '渲染高清海报中...' : '生成高清分享长图' }}
        </button>
        <button
          v-else
          type="button"
          class="btn-unified btn-rose flex-1 text-white text-center"
          @click="saveRecapPoster"
        >
          保存至相册
        </button>
      </div>
    </div>
  </van-popup>
  <SaveImageLightbox
    v-model:show="showLightbox"
    :image-url="generatedUrl"
    :title="`晴记-${year}年度化妆师复盘`"
  />
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { showToast } from 'vant';
import { X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { THEME_MAP, type AppThemeId } from '@/theme/themes';
import { saveDataUrlImage } from '@/utils/saveImage';
import SaveImageLightbox from '@/components/SaveImageLightbox.vue';

interface AnnualRecapData {
  year: number;
  studioName: string;
  totalOrders: number;
  uniqueClients: number;
  workDays: number;
  totalRevenue: number;
  receivedAmount: number;
  earliestStartTime: string | null;
  topServiceType: { name: string; count: number } | null;
  topLocation: string | null;
  busiestMonth: { month: number; count: number } | null;
  personaTag: string;
  personaDesc: string;
  monthlyBreakdown: Array<{ month: number; count: number; revenue: number }>;
}

const props = defineProps<{
  show: boolean;
  year: number;
}>();

const emit = defineEmits<{
  (e: 'update:show', v: boolean): void;
}>();

const ui = useUiStore();
const loading = ref(false);
const generating = ref(false);
const recap = ref<AnnualRecapData | null>(null);
const generatedUrl = ref('');
const posterEl = ref<HTMLElement | null>(null);
const posterTheme = ref<AppThemeId>('light');
const hideMoney = ref(false);

const activePosterCfg = computed(() => THEME_MAP[posterTheme.value] || THEME_MAP.light);

const quickPosterTabs = computed(() => {
  const base: Array<{ id: AppThemeId; label: string }> = [
    { id: ui.activeTheme, label: `${ui.themeConfig.emoji} 当前` },
    { id: 'cny', label: '🧧 春节' },
    { id: 'christmas', label: '🎄 圣诞' },
    { id: 'oatmeal', label: '☕ 燕麦' },
    { id: 'light', label: '☀️ 极简白' },
  ];
  const seen = new Set<AppThemeId>();
  return base.filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  }).slice(0, 4);
});

const maxMonthCount = computed(() => {
  if (!recap.value?.monthlyBreakdown?.length) return 1;
  return Math.max(1, ...recap.value.monthlyBreakdown.map((m) => m.count));
});

function switchPosterTheme(t: AppThemeId) {
  posterTheme.value = t;
  generatedUrl.value = '';
}

function toggleHideMoney() {
  hideMoney.value = !hideMoney.value;
  generatedUrl.value = '';
}

async function loadRecap() {
  loading.value = true;
  generatedUrl.value = '';
  try {
    const { data } = await http.get('/stats/annual-recap', { params: { year: props.year } });
    recap.value = data;
  } catch {
    showToast('加载年度复盘失败');
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      posterTheme.value = ui.activeTheme;
      hideMoney.value = ui.privacyMode;
      void loadRecap();
    }
  }
);

async function generatePoster() {
  if (!posterEl.value) return;
  generating.value = true;
  try {
    await nextTick();
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(posterEl.value, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
    });
    generatedUrl.value = canvas.toDataURL('image/png');
    showToast('年度复盘图已生成，长按或点击保存 ✨');
  } catch {
    showToast('生成图片失败，请重试');
  } finally {
    generating.value = false;
  }
}

const showLightbox = ref(false);

async function saveRecapPoster() {
  if (!generatedUrl.value) return;
  const res = await saveDataUrlImage({
    dataUrl: generatedUrl.value,
    filename: `晴记-${props.year}年度化妆师复盘.png`,
    title: `晴记 ${props.year}年度化妆师复盘`,
  });
  if (res.method === 'shared') {
    showToast('已调起系统分享 / 存储图像');
  } else if (res.method === 'downloaded') {
    showToast('年度复盘图已开始下载');
  } else if (res.method === 'longpress') {
    showLightbox.value = true;
  }
}
</script>
