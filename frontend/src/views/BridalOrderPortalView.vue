<template>
  <div class="h-full flex flex-col silk-mesh-bg overflow-hidden">
    <header class="nav-adaptive px-4 pb-2.5 flex items-center justify-between" :style="headerStyle">
      <div class="w-[34px]" />
      <h1 class="text-[16px] font-semibold" :class="ui.isCny ? 'cny-on-red-title' : 'text-ink'">
        新娘专属档期追踪页
      </h1>
      <button
        type="button"
        class="ios27-icon-btn"
        aria-label="复制档期摘要"
        :disabled="!portalOrder"
        @click="copySummary"
      >
        <Copy class="w-[15px] h-[15px]" />
      </button>
    </header>

    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-10" @scroll.passive="onPaneScroll">
      <div class="max-w-[440px] mx-auto space-y-4">
        <!-- Skeleton -->
        <div v-if="loading" class="space-y-4">
          <div class="card-soft p-5 space-y-4">
            <div class="flex items-center gap-3">
              <div class="skeleton-box w-14 h-14 rounded-full shrink-0" />
              <div class="flex-1 space-y-2">
                <div class="skeleton-box h-5 w-40 rounded-lg" />
                <div class="skeleton-box h-3.5 w-28 rounded-full" />
              </div>
            </div>
            <div class="skeleton-box h-20 w-full rounded-2xl" />
          </div>
          <div class="card-soft p-5 space-y-2.5">
            <div class="skeleton-box h-4 w-32 rounded-lg" />
            <div class="skeleton-box h-11 w-full rounded-xl" />
            <div class="skeleton-box h-11 w-full rounded-xl" />
          </div>
        </div>

        <!-- Not Found / Error -->
        <div v-else-if="errorMsg || !portalOrder" class="card-soft p-8 text-center space-y-3">
          <div class="text-3xl">💐</div>
          <h2 class="text-[17px] font-semibold text-ink">暂无法打开档期追踪页</h2>
          <p class="text-[13px] text-ink-muted leading-relaxed">
            {{ errorMsg || '链接可能已失效，请联系您的化妆师获取最新专属档期链接' }}
          </p>
        </div>

        <!-- Live Bridal Tracking Portal -->
        <template v-else>
          <!-- Hero Studio + Countdown Card -->
          <section
            class="relative overflow-hidden rounded-[26px] text-ink stagger-item"
            :style="ui.themeConfig.posterCardStyle"
          >
            <!-- Festive Top Banner Band -->
            <div v-if="ui.hasFestiveArt" class="relative h-[106px] w-full overflow-hidden">
              <img :src="bannerImgSrc" alt="" class="w-full h-full object-cover object-center" />
              <div class="pointer-events-none absolute inset-0" :style="bannerScrim" />
              <div class="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
                <span
                  class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold"
                  :style="bannerTagStyle"
                >
                  {{ ui.themeConfig.badge }} · 专属礼遇
                </span>
                <span
                  class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-current/15"
                  :class="[orderStatus.bgClass, orderStatus.textClass]"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="orderStatus.dotClass" />
                  <span>{{ orderStatus.label }}</span>
                </span>
              </div>
            </div>
            <div
              v-else
              class="h-[4px] w-full"
              :style="{ background: ui.themeConfig.progressGrad }"
            />

            <div class="relative z-10 p-5" :class="ui.hasFestiveArt ? 'pt-3' : 'pt-5'">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                  <StudioAvatar :src="studio?.avatarUrl" :size="52" rounded-class="rounded-full" />
                  <div class="min-w-0 flex-1">
                    <div class="text-[17px] font-bold text-ink truncate">
                      {{ studio?.studioName || '晴记化妆室' }}
                    </div>
                    <p class="text-[11.5px] text-ink-muted truncate mt-0.5">
                      {{ studio?.bio || '每一笔粉黛，都是双向奔赴的浪漫 ✨' }}
                    </p>
                  </div>
                </div>
                <span
                  v-if="!ui.hasFestiveArt"
                  class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border border-current/15"
                  :class="[orderStatus.bgClass, orderStatus.textClass]"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="orderStatus.dotClass" />
                  <span>{{ orderStatus.label }}</span>
                </span>
              </div>

              <!-- Wedding Countdown Spotlight -->
              <div
                class="mt-4 rounded-2xl p-4 flex items-center justify-between gap-3"
                :style="ui.themeConfig.summaryStripStyle"
              >
                <div class="min-w-0">
                  <div class="text-[11px] text-ink-muted font-medium">
                    致亲爱的 {{ portalOrder.clientName }}
                  </div>
                  <div class="text-[16px] font-bold text-ink mt-0.5 leading-snug">
                    {{ countdownHeadline }}
                  </div>
                  <div class="text-[11.5px] text-ink-secondary tabular-nums mt-1">
                    {{ portalOrder.serviceDate }}{{ portalOrder.endDate && portalOrder.endDate !== portalOrder.serviceDate ? ` 至 ${portalOrder.endDate}` : '' }} · {{ portalOrder.startTime }} - {{ portalOrder.endTime }}
                  </div>
                </div>
                <div
                  class="shrink-0 w-14 h-14 rounded-2xl btn-rose text-white flex flex-col items-center justify-center tabular-nums shadow-sm"
                >
                  <span class="text-[20px] font-bold leading-none">{{ countdownBadgeNum }}</span>
                  <span class="text-[9.5px] opacity-90 mt-1">{{ countdownBadgeUnit }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- Booking Details Card -->
          <section class="card-soft p-5 space-y-3 stagger-item" style="--stagger: 1">
            <div class="flex items-center justify-between">
              <h2 class="text-[15px] font-semibold text-ink">档期服务明细</h2>
              <span class="text-[11.5px] text-brand-deep font-medium">{{ portalOrder.serviceType }}</span>
            </div>

            <div class="rounded-2xl px-4 py-1 text-[13px]" :style="ui.themeConfig.recapInnerCardStyle">
              <div class="py-2.5 flex items-center justify-between gap-3 border-b" :class="rowDividerClass">
                <span class="text-ink-muted shrink-0">预约新娘</span>
                <span class="font-semibold text-ink text-right">{{ portalOrder.clientName }}</span>
              </div>
              <div class="py-2.5 flex items-center justify-between gap-3 border-b" :class="rowDividerClass">
                <span class="text-ink-muted shrink-0">服务日期</span>
                <span class="font-semibold text-ink tabular-nums text-right">
                  {{ portalOrder.serviceDate }}{{ portalOrder.endDate && portalOrder.endDate !== portalOrder.serviceDate ? ` 至 ${portalOrder.endDate}` : '' }}
                </span>
              </div>
              <div class="py-2.5 flex items-center justify-between gap-3 border-b" :class="rowDividerClass">
                <span class="text-ink-muted shrink-0">服务时段</span>
                <span class="font-medium text-ink tabular-nums text-right">
                  {{ portalOrder.startTime }} - {{ portalOrder.endTime }}
                </span>
              </div>
              <div class="py-2.5 flex items-start justify-between gap-3">
                <span class="text-ink-muted shrink-0">出妆地点</span>
                <div class="text-right min-w-0">
                  <div class="font-medium text-ink leading-snug">{{ portalOrder.location || '待进一步确认' }}</div>
                  <a
                    v-if="portalOrder.location"
                    :href="mapUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 text-[11px] text-brand-deep font-medium mt-1"
                  >
                    <MapPin class="w-3 h-3" />
                    <span>地图查看位置 ›</span>
                  </a>
                </div>
              </div>
            </div>

            <!-- Extra Items if any -->
            <div
              v-if="portalOrder.extraItems && portalOrder.extraItems.length > 0"
              class="rounded-2xl px-4 py-3 space-y-1.5 text-[12.5px]"
              :style="ui.themeConfig.recapInnerCardStyle"
            >
              <div class="text-[11px] font-semibold text-ink-muted">已含加项服务</div>
              <div
                v-for="ex in portalOrder.extraItems"
                :key="ex.id || ex.name"
                class="flex items-center justify-between gap-2"
              >
                <span class="text-ink-secondary">{{ ex.name }} × {{ ex.quantity }}</span>
                <span class="font-semibold text-ink tabular-nums">¥{{ Number(ex.subtotal || 0).toFixed(0) }}</span>
              </div>
            </div>
          </section>

          <!-- Interactive Bride Pre-Wedding Prep Checklist -->
          <section class="card-soft p-5 space-y-3 stagger-item" style="--stagger: 2">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h2 class="text-[15px] font-semibold text-ink">我的妆前准备清单</h2>
                <p class="text-[11px] text-ink-muted mt-0.5">轻点即可勾选备婚进度，实时云端保存</p>
              </div>
              <span class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-deep text-[11px] font-semibold tabular-nums">
                {{ donePrepCount }} / {{ prepItems.length }}
              </span>
            </div>

            <div class="w-full h-1.5 rounded-full bg-brand-soft overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-300"
                :style="{ width: `${prepProgress}%`, background: ui.themeConfig.progressGrad }"
              />
            </div>

            <div class="space-y-2">
              <button
                v-for="item in prepItems"
                :key="item.id"
                type="button"
                class="w-full text-left rounded-2xl px-3.5 py-3 flex items-start gap-3 border transition-all pressable"
                :class="
                  item.done
                    ? 'bg-brand-soft/60 border-brand/20 opacity-80'
                    : 'bg-white border-brand/10'
                "
                @click="togglePrep(item)"
              >
                <span
                  class="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors"
                  :class="item.done ? 'bg-brand text-white' : 'border-2 border-brand/35'"
                >
                  <Check v-if="item.done" class="w-3 h-3" />
                </span>
                <span
                  class="text-[13px] leading-relaxed"
                  :class="item.done ? 'line-through text-ink-muted' : 'text-ink'"
                >
                  {{ item.text }}
                </span>
              </button>
            </div>
          </section>

          <!-- Transparent Financial & Payment Card -->
          <section class="card-soft p-5 space-y-3.5 stagger-item" style="--stagger: 3">
            <div class="flex items-center justify-between">
              <h2 class="text-[15px] font-semibold text-ink">费用与收款凭证</h2>
              <span class="text-[11.5px] text-ink-muted tabular-nums">
                已付 {{ paidRatio }}%
              </span>
            </div>

            <div
              class="rounded-2xl py-3.5 px-2 grid grid-cols-3 text-center divide-x"
              :class="ui.isDarkSurface ? 'divide-white/10' : 'divide-black/[0.06]'"
              :style="ui.themeConfig.summaryStripStyle"
            >
              <div class="px-1">
                <div class="text-[10.5px] text-ink-muted">合同总价</div>
                <div class="text-[16px] font-bold text-ink tabular-nums mt-1">
                  ¥{{ Number(portalOrder.totalAmount || 0).toFixed(0) }}
                </div>
              </div>
              <div class="px-1">
                <div class="text-[10.5px] text-ink-muted">已付金额</div>
                <div class="text-[16px] font-bold text-status-locked-text tabular-nums mt-1">
                  ¥{{ Number(portalOrder.depositPaid || 0).toFixed(0) }}
                </div>
              </div>
              <div class="px-1">
                <div class="text-[10.5px] text-ink-muted">待付尾款</div>
                <div
                  class="text-[16px] font-bold tabular-nums mt-1"
                  :class="portalOrder.balanceDue > 0 ? 'text-status-danger-text' : 'text-status-locked-text'"
                >
                  ¥{{ Number(portalOrder.balanceDue || 0).toFixed(0) }}
                </div>
              </div>
            </div>

            <div v-if="portalOrder.payments && portalOrder.payments.length > 0" class="space-y-1.5 pt-1">
              <div class="text-[11px] font-semibold text-ink-muted">收款记录</div>
              <div
                v-for="p in portalOrder.payments"
                :key="p.id"
                class="flex items-center justify-between text-[12px] px-3 py-2 rounded-xl"
                :style="ui.themeConfig.recapInnerCardStyle"
              >
                <div class="min-w-0">
                  <span class="font-medium text-ink">{{ p.type === 'DEPOSIT' ? '定金' : '尾款' }}</span>
                  <span class="text-ink-muted ml-1.5 tabular-nums">{{ dayjs(p.paidAt).format('YYYY.MM.DD') }}</span>
                </div>
                <span class="font-semibold text-status-locked-text tabular-nums shrink-0">
                  +¥{{ Number(p.amount || 0).toFixed(0) }}
                </span>
              </div>
            </div>
          </section>

          <!-- Reference Look Gallery -->
          <section
            v-if="portalOrder.referenceImages && portalOrder.referenceImages.length > 0"
            class="card-soft p-5 space-y-3 stagger-item"
            style="--stagger: 4"
          >
            <div class="flex items-center justify-between">
              <h2 class="text-[15px] font-semibold text-ink">已沟通参考造型</h2>
              <span class="text-[11px] text-ink-muted">点击查看大图</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="(img, idx) in portalOrder.referenceImages"
                :key="img + idx"
                type="button"
                class="aspect-square rounded-2xl overflow-hidden bg-brand-soft pressable"
                @click="previewImages(idx)"
              >
                <img :src="img" alt="参考造型" class="w-full h-full object-cover img-fade-in" />
              </button>
            </div>
          </section>

          <!-- Contact Makeup Artist Footer -->
          <div class="pt-1 flex items-center gap-2.5">
            <a
              v-if="studio?.phone"
              :href="safeTelHref(studio.phone)"
              class="btn-unified btn-rose text-white flex-1 whitespace-nowrap"
            >
              <Phone class="w-4 h-4 shrink-0" />
              <span>联系化妆师</span>
            </a>
            <button
              type="button"
              class="btn-unified btn-glass flex-1 whitespace-nowrap"
              @click="copySummary"
            >
              <Copy class="w-4 h-4 shrink-0" />
              <span>复制档期信息</span>
            </button>
          </div>

          <p class="text-center text-[11px] text-ink-muted pt-1 pb-2">
            由「晴记」提供实时档期追踪 · 期待为您呈现最美时刻
          </p>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import dayjs from 'dayjs';
import { showImagePreview, showToast } from 'vant';
import { Check, Copy, MapPin, Phone } from 'lucide-vue-next';
import { API_BASE_URL } from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { copyToClipboard } from '@/utils/clipboard';
import { statusMeta } from '@/utils/format';
import { safeTelHref } from '@/utils/safeUrl';
import { hapticLight, hapticSuccess } from '@/utils/haptics';
import { triggerMicroCelebration } from '@/utils/celebration';
import StudioAvatar from '@/components/StudioAvatar.vue';
import type { BridePrepItem } from '@/types';

const route = useRoute();
const ui = useUiStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);

const loading = ref(true);
const errorMsg = ref('');
const studio = ref<any>(null);
const portalOrder = ref<any>(null);
const prepItems = ref<BridePrepItem[]>([]);
let prepSaveQueue: Promise<void> = Promise.resolve();

const orderStatus = computed(() =>
  statusMeta(portalOrder.value?.status || 'RESERVED', Number(portalOrder.value?.balanceDue || 0))
);

const daysRemaining = computed(() => {
  if (!portalOrder.value?.serviceDate) return 0;
  return dayjs(portalOrder.value.serviceDate).startOf('day').diff(dayjs().startOf('day'), 'day');
});

const countdownHeadline = computed(() => {
  if (portalOrder.value?.status === 'CANCELLED') return '该档期已取消';
  const d = daysRemaining.value;
  if (d > 0) return `距离您的闪耀时刻还有 ${d} 天`;
  if (d === 0) return '就是今天 ✨ 祝您大喜美满';
  return '圆满礼成 ✨ 祝您永远幸福';
});

const countdownBadgeNum = computed(() => {
  const d = daysRemaining.value;
  if (d > 0) return String(d);
  if (d === 0) return '今';
  return '✓';
});

const countdownBadgeUnit = computed(() => {
  const d = daysRemaining.value;
  if (d > 0) return '天后';
  if (d === 0) return '大喜';
  return '已礼成';
});

const donePrepCount = computed(() => prepItems.value.filter((i) => i.done).length);
const prepProgress = computed(() =>
  prepItems.value.length > 0 ? Math.round((donePrepCount.value / prepItems.value.length) * 100) : 0
);
const paidRatio = computed(() => {
  const tot = Number(portalOrder.value?.totalAmount || 0);
  if (tot <= 0) return 100;
  return Math.min(100, Math.round((Number(portalOrder.value?.depositPaid || 0) / tot) * 100));
});

const mapUrl = computed(() =>
  portalOrder.value?.location
    ? `https://uri.amap.com/search?keyword=${encodeURIComponent(portalOrder.value.location)}`
    : ''
);

const bannerImgSrc = computed(() => {
  if (ui.isSakura) return '/themes/sakura/theme-banner.jpg';
  if (ui.isStarlight) return '/themes/starlight/theme-banner.jpg?v=2';
  if (ui.isChristmas) return '/themes/christmas/theme-banner.jpg';
  if (ui.isCny) return '/themes/cny/theme-banner.jpg';
  return '';
});

const bannerScrim = computed(() => {
  if (ui.isChristmas) return 'background: linear-gradient(180deg, rgba(18,22,34,0.28) 0%, rgba(23,28,40,0.96) 100%);';
  if (ui.isStarlight) return 'background: linear-gradient(180deg, rgba(13,18,36,0.24) 0%, rgba(19,27,52,0.96) 100%);';
  if (ui.isCny) return 'background: linear-gradient(180deg, rgba(132,12,16,0.24) 0%, rgba(255,250,238,0.96) 100%);';
  return 'background: linear-gradient(180deg, rgba(168,62,90,0.08) 0%, rgba(255,249,251,0.96) 100%);';
});

const bannerTagStyle = computed(() => {
  if (ui.isChristmas || ui.isStarlight) {
    return 'background: rgba(15, 22, 46, 0.72); color: #F4DAA0; border: 1px solid rgba(232, 202, 140, 0.42); backdrop-filter: blur(8px);';
  }
  if (ui.isCny) {
    return 'background: rgba(138, 14, 18, 0.76); color: #FFF2D2; border: 1px solid rgba(246, 206, 122, 0.56); backdrop-filter: blur(8px);';
  }
  return 'background: rgba(255, 250, 252, 0.88); color: #A83E5A; border: 1px solid rgba(224, 108, 136, 0.34); backdrop-filter: blur(8px);';
});

const rowDividerClass = computed(() =>
  ui.isDarkSurface ? 'border-white/[0.08]' : 'border-black/[0.06]'
);

function previewImages(startPosition: number) {
  if (!portalOrder.value?.referenceImages?.length) return;
  showImagePreview({ images: portalOrder.value.referenceImages, startPosition });
}

function togglePrep(item: BridePrepItem) {
  hapticLight();
  item.done = !item.done;
  if (item.done && prepItems.value.every((i) => i.done)) {
    hapticSuccess();
    triggerMicroCelebration(ui.themeConfig.swatches);
    showToast('全部妆前准备已就绪，祝您闪耀登场 ✨');
  }
  const token = String(route.params.portalToken || '');
  const snapshot = prepItems.value.map((i) => ({ ...i }));
  prepSaveQueue = prepSaveQueue.then(async () => {
    try {
      await axios.patch(`${API_BASE_URL}/public/order/${encodeURIComponent(token)}/prep`, {
        items: snapshot,
      });
    } catch {
      showToast('保存准备进度失败，请稍后重试');
    }
  });
}

async function copySummary() {
  if (!portalOrder.value) return;
  const o = portalOrder.value;
  const lines = [
    `✨ 【${studio.value?.studioName || '晴记化妆室'} · 专属档期信息】`,
    `新娘：${o.clientName}`,
    `日期：${o.serviceDate}${o.endDate && o.endDate !== o.serviceDate ? ` 至 ${o.endDate}` : ''}`,
    `时段：${o.startTime} - ${o.endTime}`,
    `项目：${o.serviceType}`,
    o.location ? `地点：${o.location}` : '',
    `费用：总价 ¥${Number(o.totalAmount || 0).toFixed(0)} ｜ 已付 ¥${Number(o.depositPaid || 0).toFixed(0)} ｜ 待付尾款 ¥${Number(o.balanceDue || 0).toFixed(0)}`,
  ].filter(Boolean);
  await copyToClipboard(lines.join('\n'), '已复制档期信息');
}

onMounted(async () => {
  const token = String(route.params.portalToken || '');
  try {
    const { data } = await axios.get(`${API_BASE_URL}/public/order/${encodeURIComponent(token)}`);
    studio.value = data.studio;
    portalOrder.value = data.order;
    prepItems.value = Array.isArray(data.order?.bridePrep) ? data.order.bridePrep : [];
    if (data.studio?.theme) {
      ui.setPublicPreviewTheme(data.studio.theme);
    }
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || '档期追踪页不存在或已失效';
  } finally {
    loading.value = false;
  }
});

onBeforeUnmount(() => {
  ui.setPublicPreviewTheme(null);
});
</script>
