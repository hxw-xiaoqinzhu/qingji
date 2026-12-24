<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{
      maxHeight: '94vh',
      backgroundColor: posterTheme === 'christmas' ? '#161B26' : posterTheme === 'dark' ? '#11131A' : posterTheme === 'mint' ? '#F3FAF5' : '#F7F7F9',
    }"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-5 pb-safe-sheet flex flex-col max-h-[92vh]">
      <div class="sheet-grabber shrink-0" />
      <div class="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h3 class="text-[16.5px] font-semibold text-ink">{{ year }} 年度化妆师成就手账</h3>
          <p class="text-[11.5px] text-ink-muted mt-0.5">支持切换皮肤与隐藏金额，一键生成高清朋友圈长图</p>
        </div>
        <button type="button" class="ios27-icon-btn" @click="emit('update:show', false)">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Compact Controls: Theme Style + Hide Revenue Toggle -->
      <div class="flex items-center justify-between gap-2 mb-3 shrink-0">
        <div class="inline-flex bg-white p-0.5 rounded-full text-[11px] border border-brand/15">
          <button
            type="button"
            class="px-2.5 py-1 rounded-full font-medium transition-colors"
            :class="posterTheme === 'light' ? 'bg-[#18181B] text-white' : 'text-ink-secondary'"
            @click="switchPosterTheme('light')"
          >
            ☀️ 极简白
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-full font-medium transition-colors"
            :class="posterTheme === 'mint' ? 'bg-[#3EA66F] text-white' : 'text-ink-secondary'"
            @click="switchPosterTheme('mint')"
          >
            🌿 嫩绿
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-full font-medium transition-colors"
            :class="posterTheme === 'christmas' ? 'bg-[#C64C60] text-white' : 'text-ink-secondary'"
            @click="switchPosterTheme('christmas')"
          >
            🎄 圣诞
          </button>
        </div>

        <button
          type="button"
          class="px-3 py-1.5 rounded-full text-[11.5px] font-medium border transition-colors"
          :class="hideMoney ? 'bg-brand-soft border-brand/30 text-brand-deep' : 'bg-white border-brand/15 text-ink-secondary'"
          @click="toggleHideMoney"
        >
          {{ hideMoney ? '🙈 已隐藏金额' : '👁 显示金额' }}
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
            class="w-full rounded-[24px] shadow-md border border-brand/15"
          />
          <p class="text-center text-[11.5px] text-ink-muted">长按上方图片即可保存相册，直接分享朋友圈 ✨</p>
        </div>

        <div
          v-else-if="recap"
          ref="posterEl"
          class="relative overflow-hidden rounded-[26px] p-5"
          :style="
            posterTheme === 'christmas'
              ? 'background: linear-gradient(168deg, #171C28 0%, #1C2232 52%, #151923 100%); border: 1.5px solid rgba(235, 191, 124, 0.34); color: #F5EFE8;'
              : posterTheme === 'dark'
                ? 'background: linear-gradient(168deg, #13151D 0%, #191C26 52%, #0F1118 100%); border: 1.5px solid rgba(255, 255, 255, 0.14); color: #F4F4F7;'
                : posterTheme === 'mint'
                  ? 'background: linear-gradient(168deg, #EEF9F2 0%, #FFFFFF 48%, #E7F6ED 100%); border: 1.5px solid #C8EAD5; color: #1E3328;'
                  : 'background: linear-gradient(168deg, #FFFFFF 0%, #FAFAFC 48%, #F2F3F7 100%); border: 1.5px solid #E4E4E7; color: #18181B;'
          "
        >
          <!-- Christmas Luxury Midnight Scenic Header Banner (Zero text overlap) -->
          <template v-if="posterTheme === 'christmas'">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[126px] overflow-hidden">
              <img
                src="/themes/christmas/night-village-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-center opacity-88"
              />
              <div
                class="absolute inset-0"
                style="background: linear-gradient(180deg, rgba(21,25,35,0.16) 0%, rgba(23,28,40,0.68) 64%, #171C28 100%);"
              />
            </div>
            <img
              src="/themes/christmas/night-lantern.png"
              alt=""
              class="pointer-events-none absolute top-1 right-3 w-[48px] opacity-90"
            />
          </template>
          <template v-else>
            <div
              class="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full"
              style="background: radial-gradient(circle, rgba(244, 198, 214, 0.42) 0%, transparent 72%)"
            />
            <div
              class="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full"
              style="background: radial-gradient(circle, rgba(242, 214, 194, 0.42) 0%, transparent 72%)"
            />
          </template>

          <div class="relative z-10" :class="posterTheme === 'christmas' ? 'pt-14' : 'pt-1'">
            <!-- Header Identity -->
            <div class="flex items-center justify-between gap-2">
              <div>
                <div
                  class="text-[10px] font-bold tracking-[0.28em] uppercase"
                  :style="{ color: posterTheme === 'christmas' ? '#EBBF7C' : posterTheme === 'mint' ? '#2F885A' : posterTheme === 'dark' ? '#A8B0C4' : '#52525B' }"
                >
                  {{ year }} ANNUAL ATELIER RECAP
                </div>
                <h4 class="text-[21px] font-bold mt-1 tracking-tight">{{ recap.studioName }}</h4>
              </div>
              <span
                class="px-3 py-1 rounded-full text-[11px] font-semibold shrink-0"
                :style="
                  posterTheme === 'christmas'
                    ? 'background: rgba(218, 88, 110, 0.2); color: #F5CE93; border: 1px solid rgba(235, 191, 124, 0.35);'
                    : posterTheme === 'mint'
                      ? 'background: #EAF7EF; color: #2F885A; border: 1px solid #C5E8D2;'
                      : posterTheme === 'dark'
                        ? 'background: rgba(255,255,255,0.08); color: #E4E6EE; border: 1px solid rgba(255,255,255,0.14);'
                        : 'background: #F2F3F6; color: #18181B; border: 1px solid #E4E4E7;'
                "
              >
                {{ posterTheme === 'christmas' ? '🎄 圣诞星夜典藏' : posterTheme === 'mint' ? '🌿 嫩绿手账' : '✨ 年度手账' }}
              </span>
            </div>

            <!-- Persona Keyword Badge -->
            <div
              class="mt-4 rounded-[20px] p-4 flex items-center justify-between gap-3"
              :style="
                posterTheme === 'christmas'
                  ? 'background: linear-gradient(135deg, rgba(34,40,56,0.92), rgba(26,31,45,0.88)); border: 1px solid rgba(235, 191, 124, 0.26);'
                  : 'background: rgba(255,255,255,0.9); border: 1px solid #F3E0E7;'
              "
            >
              <div class="min-w-0 flex-1">
                <div
                  class="text-[11px]"
                  :style="{ color: posterTheme === 'christmas' ? '#9FA8BE' : '#8E737B' }"
                >
                  {{ year }} 年度化妆师关键词
                </div>
                <div
                  class="text-[20px] font-bold mt-1"
                  :style="{ color: posterTheme === 'christmas' ? '#F3CB8B' : '#A6667A' }"
                >
                  「{{ recap.personaTag }}」
                </div>
                <p
                  class="text-[12px] mt-1 leading-relaxed"
                  :style="{ color: posterTheme === 'christmas' ? '#C7CBD8' : '#7D666E' }"
                >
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
            </div>

            <!-- 4 Core KPI Tiles -->
            <div class="grid grid-cols-2 gap-2.5 mt-3.5 tabular-nums">
              <div
                class="rounded-[18px] p-3.5"
                :style="
                  posterTheme === 'christmas'
                    ? 'background: rgba(31,37,52,0.88); border: 1px solid rgba(235,191,124,0.16);'
                    : 'background: rgba(255,255,255,0.9); border: 1px solid rgba(0,0,0,0.04);'
                "
              >
                <div class="text-[11px]" :style="{ color: posterTheme === 'christmas' ? '#9BA4BB' : '#8F7A81' }">全年服务妆造</div>
                <div class="text-[24px] font-bold mt-1 leading-none">
                  {{ recap.totalOrders }}
                  <span class="text-[12px] font-medium" :style="{ color: posterTheme === 'christmas' ? '#9BA4BB' : '#8F7A81' }">单</span>
                </div>
                <div class="text-[11px] mt-1.5" :style="{ color: posterTheme === 'christmas' ? '#8E97AE' : '#A28D94' }">
                  陪伴 {{ recap.uniqueClients }} 位新娘 · 出妆 {{ recap.workDays }} 天
                </div>
              </div>

              <div
                class="rounded-[18px] p-3.5"
                :style="
                  posterTheme === 'christmas'
                    ? 'background: rgba(31,37,52,0.88); border: 1px solid rgba(235,191,124,0.16);'
                    : 'background: rgba(255,255,255,0.9); border: 1px solid rgba(0,0,0,0.04);'
                "
              >
                <div class="text-[11px]" :style="{ color: posterTheme === 'christmas' ? '#9BA4BB' : '#8F7A81' }">年度总营收</div>
                <div
                  class="text-[22px] font-bold mt-1 leading-none truncate"
                  :style="{ color: posterTheme === 'christmas' ? '#F3CB8B' : '#A86679' }"
                >
                  {{ hideMoney ? '¥****' : `¥${Math.round(recap.totalRevenue).toLocaleString('zh-CN')}` }}
                </div>
                <div class="text-[11px] mt-1.5" :style="{ color: posterTheme === 'christmas' ? '#8E97AE' : '#A28D94' }">
                  实收 {{ hideMoney ? '¥****' : `¥${Math.round(recap.receivedAmount).toLocaleString('zh-CN')}` }}
                </div>
              </div>

              <div
                class="rounded-[18px] p-3.5"
                :style="
                  posterTheme === 'christmas'
                    ? 'background: rgba(31,37,52,0.88); border: 1px solid rgba(235,191,124,0.16);'
                    : 'background: rgba(255,255,255,0.9); border: 1px solid rgba(0,0,0,0.04);'
                "
              >
                <div class="text-[11px]" :style="{ color: posterTheme === 'christmas' ? '#9BA4BB' : '#8F7A81' }">全年最忙高峰月</div>
                <div class="text-[22px] font-bold mt-1 leading-none">
                  {{ recap.busiestMonth ? `${recap.busiestMonth.month}月` : '--' }}
                </div>
                <div class="text-[11px] mt-1.5" :style="{ color: posterTheme === 'christmas' ? '#8E97AE' : '#A28D94' }">
                  {{ recap.busiestMonth ? `单月完成 ${recap.busiestMonth.count} 场妆造` : '蓄力启航中' }}
                </div>
              </div>

              <div
                class="rounded-[18px] p-3.5"
                :style="
                  posterTheme === 'christmas'
                    ? 'background: rgba(31,37,52,0.88); border: 1px solid rgba(235,191,124,0.16);'
                    : 'background: rgba(255,255,255,0.9); border: 1px solid rgba(0,0,0,0.04);'
                "
              >
                <div class="text-[11px]" :style="{ color: posterTheme === 'christmas' ? '#9BA4BB' : '#8F7A81' }">最早星光出妆</div>
                <div class="text-[22px] font-bold mt-1 leading-none">
                  {{ recap.earliestStartTime || '--:--' }}
                </div>
                <div class="text-[11px] mt-1.5 truncate" :style="{ color: posterTheme === 'christmas' ? '#8E97AE' : '#A28D94' }">
                  {{ recap.topServiceType ? `王牌：${recap.topServiceType.name}` : '用心雕琢每场妆容' }}
                </div>
              </div>
            </div>

            <!-- 12-Month Rhythm Mini Spark Bars -->
            <div
              class="mt-3.5 rounded-[18px] p-3.5"
              :style="
                posterTheme === 'christmas'
                  ? 'background: rgba(31,37,52,0.86); border: 1px solid rgba(235,191,124,0.16);'
                  : 'background: rgba(255,255,255,0.88); border: 1px solid rgba(0,0,0,0.04);'
              "
            >
              <div
                class="flex items-center justify-between text-[11px] mb-2.5"
                :style="{ color: posterTheme === 'christmas' ? '#A8B0C4' : '#8E7880' }"
              >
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
                          ? posterTheme === 'christmas'
                            ? 'linear-gradient(180deg, #F0C686 0%, #DA586E 100%)'
                            : 'linear-gradient(180deg, #DC99AA 0%, #F0C8D2 100%)'
                          : posterTheme === 'christmas'
                            ? 'rgba(235, 191, 124, 0.16)'
                            : 'rgba(200,180,186,0.22)',
                    }"
                  />
                  <span
                    class="text-[9px] tabular-nums"
                    :style="{ color: posterTheme === 'christmas' ? '#8E97AE' : '#9F8B92' }"
                  >
                    {{ m.month }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Footer -->
            <div
              class="mt-4 pt-3 flex items-center justify-between text-[10.5px]"
              :style="{
                color: posterTheme === 'christmas' ? '#A3ABC0' : '#9A848C',
                borderTop: posterTheme === 'christmas' ? '1px dashed rgba(235,191,124,0.28)' : '1px dashed rgba(190,145,155,0.35)',
              }"
            >
              <span>晴记 · 化妆师专属手账</span>
              <span>{{ posterTheme === 'christmas' ? 'Merry Christmas & Happy New Year ❄' : '新的一年，继续闪闪发光 ✨' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Action Buttons -->
      <div class="pt-3 flex gap-2.5 shrink-0">
        <button
          v-if="generatedUrl"
          type="button"
          class="btn-unified btn-glass flex-1"
          @click="generatedUrl = ''"
        >
          切换风格 / 隐藏金额
        </button>
        <button
          v-if="!generatedUrl"
          type="button"
          class="btn-unified btn-rose flex-1"
          :disabled="generating || loading || !recap"
          @click="generatePoster"
        >
          {{ generating ? '正在精绘高清长图...' : '生成高清年度复盘图' }}
        </button>
        <a
          v-else
          :href="generatedUrl"
          :download="`晴记-${year}年度复盘手账.png`"
          class="btn-unified btn-rose flex-1"
        >
          保存高清图片
        </a>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import html2canvas from 'html2canvas';
import { showToast } from 'vant';
import { X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import type { AnnualRecapData, AppThemeId } from '@/types';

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
const posterTheme = ref<AppThemeId>('christmas');
const hideMoney = ref(false);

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
</script>
