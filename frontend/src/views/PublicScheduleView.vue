<template>
  <div class="h-full flex flex-col silk-mesh-bg overflow-hidden">
    <header class="nav-adaptive px-4 pb-3 flex items-center justify-between" :style="headerStyle">
      <button
        v-if="canGoBack"
        type="button"
        class="ios27-icon-btn"
        aria-label="返回"
        @click="router.back()"
      >
        <ChevronLeft class="w-[17px] h-[17px]" />
      </button>
      <div v-else class="w-[34px]" />
      <h1 class="text-[17px] font-semibold text-ink">公开档期页</h1>
      <div class="w-[34px]" />
    </header>

    <div class="scroll-pane no-scrollbar px-4 pt-2 pb-6" @scroll.passive="onPaneScroll">
      <div class="max-w-[440px] mx-auto">
        <div
          class="card-soft p-6 relative overflow-hidden stagger-item"
          :style="ui.themeConfig.publicCardStyle"
        >
          <template v-if="ui.isChristmas">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[116px] overflow-hidden">
              <img
                src="/themes/christmas/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-90"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isSakura">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[116px] overflow-hidden">
              <img
                src="/themes/sakura/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-92"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 58%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.56) 58%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isStarlight">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[118px] overflow-hidden">
              <img
                src="/themes/starlight/theme-banner.jpg?v=2"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%);"
              />
            </div>
          </template>
          <template v-else-if="ui.isCny">
            <div class="pointer-events-none absolute top-0 left-0 right-0 h-[126px] overflow-hidden">
              <img
                src="/themes/cny/theme-banner.jpg"
                alt=""
                class="w-full h-full object-cover object-right opacity-95"
                style="mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%); -webkit-mask-image: linear-gradient(180deg, black 0%, rgba(0, 0, 0, 0.58) 58%, transparent 100%);"
              />
            </div>
          </template>
          <div class="flex items-start justify-between gap-2 mb-5 relative z-10" :class="ui.hasFestiveArt ? 'pt-10' : ''">
            <div class="min-w-0">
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
              <h2 class="text-[21px] font-semibold text-ink mt-1 truncate">{{ studioName || '档期查询' }}</h2>
              <p class="text-[12px] text-ink-secondary mt-0.5">实时可约档期 · 客户隐私已严格保护</p>
            </div>
            <div class="shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-brand-soft text-brand-deep text-[11px] font-semibold tabular-nums">
              余 {{ availableCount }} 天可约
            </div>
          </div>

          <div class="flex justify-center mb-5">
            <MonthGlassSwitcher
              :year="year"
              :month="month"
              @change="onMonthStep"
            />
          </div>

          <div class="grid grid-cols-7 text-center text-[11px] text-ink-muted mb-2.5 font-medium">
            <span v-for="w in ['一', '二', '三', '四', '五', '六', '日']" :key="w">{{ w }}</span>
          </div>

          <div class="relative min-h-[264px]">
            <Transition name="skeleton-dissolve">
              <div v-if="loading" class="absolute inset-0 z-20 grid grid-cols-7 gap-1.5 pointer-events-none">
                <div v-for="i in 35" :key="i" class="skeleton-box h-12 rounded-[14px]" />
              </div>
            </Transition>

            <div v-if="errorMsg && !loading" class="py-4">
              <CuteEmptyState variant="calendar" :title="errorMsg" description="请联系化妆师获取最新档期链接" compact />
            </div>

            <div v-else class="grid grid-cols-7 gap-1.5" :class="loading ? 'opacity-0' : 'opacity-100 transition-opacity duration-200'">
            <div v-for="n in leadingBlanks" :key="'b-' + n" class="h-12" />
            <div
              v-for="item in days"
              :key="item.date"
              class="h-12 rounded-[14px] flex flex-col items-center justify-center tabular-nums transition-all"
              :class="[
                item.status === 'BUSY'
                  ? ui.isDarkSurface
                    ? 'btn-rose text-white shadow-sm'
                    : 'bg-brand-soft text-brand-deep'
                  : item.status === 'BLOCKED'
                    ? 'bg-status-rest-bg text-status-rest-text border border-ink-muted/20'
                    : selectedDate === item.date
                      ? 'bg-brand text-white shadow-sm'
                      : 'bg-white text-ink border border-brand/15',
                item.status === 'AVAILABLE' && allowBookingInquiry ? 'cursor-pointer active:scale-95' : '',
              ]"
              @click="onSelectDate(item)"
            >
              <span class="text-[14px] font-semibold leading-none">{{ Number(item.date.slice(8)) }}</span>
              <span class="text-[10px] mt-1 leading-none">
                {{ item.status === 'BUSY' ? '已定' : item.status === 'BLOCKED' ? '休息' : '可约' }}
              </span>
            </div>
            </div>
          </div>

          <div
            class="mt-6 pt-4 flex items-center justify-between text-[12px] text-ink-muted"
            :style="{ borderTop: ui.themeConfig.dashedBorder }"
          >
            <div class="flex items-center gap-3.5">
              <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 rounded-full bg-white border border-brand inline-block" />可约</span>
              <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 rounded-full bg-brand inline-block" />已定</span>
            </div>
            <span class="text-brand-deep font-medium text-[11px]">欢迎私信预约试妆</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Copy Public Schedule Link CTA (Transparent, no white background bar) -->
    <div
      class="px-4 pt-2 shrink-0"
      style="padding-bottom: max(14px, calc(env(safe-area-inset-bottom, 0px) * 0.65))"
    >
      <div class="max-w-[440px] mx-auto flex gap-2.5">
        <button
          v-if="allowBookingInquiry && !isFirebaseMode"
          type="button"
          class="btn-unified flex-1 btn-rose text-white inline-flex items-center justify-center gap-1.5 leading-none"
          @click="openInquiryModal"
        >
          <span class="leading-none">{{ selectedDate ? `预约 ${selectedDate.slice(5)}` : '在线预约档期' }}</span>
        </button>
        <button
          type="button"
          class="btn-unified inline-flex items-center justify-center gap-1.5 leading-none"
          :class="allowBookingInquiry && !isFirebaseMode ? 'btn-glass px-4' : 'w-full btn-rose text-white'"
          @click="copyScheduleLink"
        >
          <Copy class="w-[15px] h-[15px] shrink-0" />
          <span class="leading-none">复制链接</span>
        </button>
      </div>
    </div>

    <!-- Client Online Booking Inquiry Bottom Sheet -->
    <van-popup
      v-model:show="inquiryOpen"
      position="bottom"
      round
      teleport="body"
      :style="{ backgroundColor: ui.themeConfig.popupBg }"
    >
      <div class="p-5 pb-safe-sheet">
        <div class="sheet-grabber" />
        <div class="sheet-header">
          <div class="min-w-0">
            <h3 class="sheet-title">提交档期预约意向</h3>
            <p class="sheet-subtitle">提交后化妆师会尽快联系您确认具体细节与定金</p>
          </div>
          <button type="button" class="icon-btn-white shrink-0" aria-label="关闭" @click="inquiryOpen = false">
            <X class="w-4 h-4" />
          </button>
        </div>
        <form class="space-y-3.5" @submit.prevent="submitInquiry">
          <!-- Honeypot field for bot filtering -->
          <input v-model="inquiryForm.website" type="text" tabindex="-1" autocomplete="off" class="hidden" />
          <div class="sheet-card p-4 space-y-3">
            <div>
              <label class="block text-[12px] text-ink-secondary mb-1">意向日期 *</label>
              <input v-model="inquiryForm.serviceDate" type="date" required class="input-silk w-full px-3" />
            </div>
            <div>
              <label class="block text-[12px] text-ink-secondary mb-1">您的称呼 *</label>
              <input v-model.trim="inquiryForm.clientName" type="text" required placeholder="例如：林小姐" class="input-silk w-full h-[42px] px-3" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[12px] text-ink-secondary mb-1">微信号</label>
                <input v-model.trim="inquiryForm.clientWechat" type="text" placeholder="选填" class="input-silk w-full h-[42px] px-3" />
              </div>
              <div>
                <label class="block text-[12px] text-ink-secondary mb-1">手机号</label>
                <input v-model.trim="inquiryForm.clientPhone" type="tel" placeholder="选填" class="input-silk w-full h-[42px] px-3" />
              </div>
            </div>
            <div>
              <label class="block text-[12px] text-ink-secondary mb-1">意向妆型</label>
              <input v-model.trim="inquiryForm.serviceType" type="text" placeholder="新娘全天跟妆 / 订婚妆 / 试妆" class="input-silk w-full h-[42px] px-3" />
            </div>
            <div>
              <label class="block text-[12px] text-ink-secondary mb-1">备注说明</label>
              <textarea v-model.trim="inquiryForm.notes" rows="2" placeholder="酒店地点、是否需要妈妈妆等（选填）" class="input-silk w-full p-3" />
            </div>
          </div>
          <button type="submit" :disabled="submittingInquiry" class="btn-unified btn-rose text-white w-full h-11">
            {{ submittingInquiry ? '提交中...' : '提交预约意向' }}
          </button>
        </form>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import dayjs from 'dayjs';
import axios from 'axios';
import { showToast } from 'vant';
import { ChevronLeft, Copy, X } from 'lucide-vue-next';
import { isFirebaseMode } from '@/lib/mode';
import { API_BASE_URL } from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { useScrollHeader } from '@/composables/useScrollHeader';
import { copyToClipboard } from '@/utils/clipboard';
import CuteEmptyState from '@/components/CuteEmptyState.vue';
import MonthGlassSwitcher from '@/components/MonthGlassSwitcher.vue';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const { onPaneScroll, headerStyle } = useScrollHeader(44);
const year = ref(dayjs().year());
const month = ref(dayjs().month() + 1);
const studioName = ref('');
const allowBookingInquiry = ref(false);
const selectedDate = ref('');
const inquiryOpen = ref(false);
const submittingInquiry = ref(false);
const inquiryForm = reactive({
  serviceDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  clientName: '',
  clientPhone: '',
  clientWechat: '',
  serviceType: '新娘全天跟妆',
  notes: '',
  website: '',
});
const days = ref<Array<{ date: string; status: 'AVAILABLE' | 'BUSY' | 'BLOCKED' }>>([]);
const loading = ref(true);
const errorMsg = ref('');

const canGoBack = computed(() => window.history.length > 1);

const leadingBlanks = computed(() => {
  const dow = dayjs(`${year.value}-${String(month.value).padStart(2, '0')}-01`).day();
  return dow === 0 ? 6 : dow - 1;
});

const availableCount = computed(() => days.value.filter((d) => d.status === 'AVAILABLE').length);

let pubReqSeq = 0;

async function fetchPublicSchedule() {
  const seq = ++pubReqSeq;
  loading.value = true;
  errorMsg.value = '';
  try {
    const data = isFirebaseMode
      ? await (await import('@/api/firebaseBackend')).fetchFirebasePublicSchedule(
          String(route.params.shareToken),
          year.value,
          month.value
        )
      : (
          await axios.get(`${API_BASE_URL}/public/schedule/${route.params.shareToken}`, {
            params: { year: year.value, month: month.value },
          })
        ).data;
    if (seq !== pubReqSeq) return;
    studioName.value = data.studioName;
    allowBookingInquiry.value = Boolean(data.allowBookingInquiry);
    days.value = data.days || [];
  } catch (err: any) {
    if (seq !== pubReqSeq) return;
    errorMsg.value = err?.response?.data?.error || '档期链接不存在或已失效';
  } finally {
    if (seq === pubReqSeq) loading.value = false;
  }
}

function onMonthStep({ year: y, month: m }: { year: number; month: number }) {
  year.value = y;
  month.value = m;
}

async function copyScheduleLink() {
  const url = `${window.location.origin}/s/${route.params.shareToken}`;
  await copyToClipboard(url, '已复制公开档期链接');
}

function onSelectDate(item: { date: string; status: string }) {
  if (item.status !== 'AVAILABLE' || !allowBookingInquiry.value || isFirebaseMode) return;
  selectedDate.value = item.date;
  inquiryForm.serviceDate = item.date;
}

function openInquiryModal() {
  if (selectedDate.value) inquiryForm.serviceDate = selectedDate.value;
  inquiryOpen.value = true;
}

async function submitInquiry() {
  if (!inquiryForm.clientPhone && !inquiryForm.clientWechat) {
    showToast('请至少填写手机号或微信号');
    return;
  }
  submittingInquiry.value = true;
  try {
    const { data } = await axios.post(`${API_BASE_URL}/public/schedule/${route.params.shareToken}/inquiries`, inquiryForm);
    showToast(data?.message || '预约意向已提交 ✨');
    inquiryOpen.value = false;
    inquiryForm.clientName = '';
    inquiryForm.clientPhone = '';
    inquiryForm.clientWechat = '';
    inquiryForm.notes = '';
  } catch (err: any) {
    showToast(err?.response?.data?.error || '提交失败，请稍后重试');
  } finally {
    submittingInquiry.value = false;
  }
}

watch([year, month, () => route.params.shareToken], fetchPublicSchedule);
onMounted(() => {
  void fetchPublicSchedule();
});
</script>
