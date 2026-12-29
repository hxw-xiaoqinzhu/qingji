<template>
  <van-popup
    :show="show"
    position="bottom"
    teleport="body"
    round
    :style="{ height: '86vh', maxWidth: '480px', left: '0', right: '0', margin: '0 auto' }"
    class="overflow-hidden flex flex-col"
    @update:show="emit('update:show', $event)"
  >
    <div class="flex flex-col h-full bg-surface text-ink">
      <div class="w-9 h-1 rounded-full bg-ink/15 mx-auto mt-2.5 mb-1 shrink-0" />
      <div class="px-5 py-2.5 flex items-center justify-between border-b border-brand/10 shrink-0">
        <div>
          <h3 class="text-[16px] font-semibold text-ink flex items-center gap-1.5">
            <span>🔥 {{ activeYear }} 全年档期热力图</span>
          </h3>
          <p class="text-[11px] text-ink-muted mt-0.5">
            旺季空档一眼看清 · 点击任意月份跳转 · 一键生成招单文案
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="w-7 h-7 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center pressable text-[13px]"
            aria-label="上一年"
            @click="activeYear -= 1"
          >
            ‹
          </button>
          <span class="text-[12.5px] font-semibold tabular-nums min-w-[38px] text-center">{{ activeYear }}</span>
          <button
            type="button"
            class="w-7 h-7 rounded-full bg-brand-soft text-brand-deep flex items-center justify-center pressable text-[13px]"
            aria-label="下一年"
            @click="activeYear += 1"
          >
            ›
          </button>
          <button
            type="button"
            class="w-7 h-7 rounded-full bg-brand-soft/70 text-ink-secondary flex items-center justify-center pressable ml-1"
            aria-label="关闭"
            @click="emit('update:show', false)"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-4">
        <!-- Year Summary Strip -->
        <div class="grid grid-cols-3 gap-2.5 tabular-nums">
          <div class="rounded-2xl p-3 text-center bg-brand-soft/55 border border-brand/12">
            <div class="text-[10.5px] text-ink-muted">{{ activeYear }} 已排场次</div>
            <div class="text-[18px] font-bold text-ink mt-0.5">{{ yearOrderTotal }} 单</div>
          </div>
          <div class="rounded-2xl p-3 text-center bg-brand-soft/55 border border-brand/12">
            <div class="text-[10.5px] text-ink-muted">最旺月份</div>
            <div class="text-[18px] font-bold text-brand-deep mt-0.5">{{ peakMonthLabel }}</div>
          </div>
          <div class="rounded-2xl p-3 text-center bg-brand-soft/55 border border-brand/12">
            <div class="text-[10.5px] text-ink-muted">下月吉日空档</div>
            <div class="text-[18px] font-bold text-ink mt-0.5">{{ nextMonthAuspiciousFree.length }} 天</div>
          </div>
        </div>

        <!-- Legend -->
        <div class="flex items-center justify-between text-[10.5px] text-ink-muted px-1">
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-[3px] inline-block" :class="ui.isDarkSurface ? 'bg-white/15' : 'bg-ink/10'" />空档
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-[3px] bg-amber-400/55 inline-block" />宜嫁娶空档
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-[3px] bg-brand/65 inline-block" />已排 1 单
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-2.5 h-2.5 rounded-[3px] bg-brand-deep inline-block" />满档 2+
            </span>
          </div>
          <span>点击月份直达</span>
        </div>

        <!-- 12-Month Heatmap Grid -->
        <div v-if="loading" class="grid grid-cols-3 gap-2.5">
          <div v-for="i in 12" :key="i" class="skeleton-box h-[108px] rounded-2xl" />
        </div>
        <div v-else class="grid grid-cols-3 gap-2.5">
          <button
            v-for="m in monthCards"
            :key="m.month"
            type="button"
            class="rounded-2xl p-2.5 text-left transition-all pressable border"
            :class="
              m.month === currentMonth && activeYear === currentYear
                ? 'border-brand bg-brand-soft/65 shadow-sm'
                : 'border-brand/12 bg-brand-soft/28'
            "
            @click="jumpMonth(m.month)"
          >
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-[12px] font-bold text-ink">{{ m.month }}月</span>
              <span
                class="text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full"
                :class="m.orderCount > 0 ? 'bg-brand text-white' : 'text-ink-muted'"
              >
                {{ m.orderCount > 0 ? `${m.orderCount}单` : '空' }}
              </span>
            </div>
            <div class="grid grid-cols-7 gap-[2.5px]">
              <span
                v-for="cell in m.cells"
                :key="cell.date"
                class="aspect-square rounded-[2.5px]"
                :class="cellClass(cell)"
              />
            </div>
            <div class="mt-1.5 text-[9.5px] text-ink-muted tabular-nums flex items-center justify-between">
              <span>吉日空 {{ m.freeAuspicious }}天</span>
            </div>
          </button>
        </div>

        <!-- Smart Recruitment Copy Generator for Next Month's Open Slots -->
        <section class="rounded-[22px] p-4 border border-brand/18 bg-brand-soft/40 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="text-[14px] font-semibold text-ink">✨ {{ nextMonthTitle }}空档 · 一键招单文案</div>
              <div class="text-[11px] text-ink-muted mt-0.5">
                自动剔除已排日期，精选下月剩余周末与宜嫁娶好日子
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              v-for="style in COPY_STYLES"
              :key="style.id"
              type="button"
              class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all pressable whitespace-nowrap"
              :class="
                copyStyle === style.id
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-surface/80 text-ink-secondary border border-brand/15'
              "
              @click="copyStyle = style.id"
            >
              {{ style.label }}
            </button>
          </div>

          <div class="rounded-2xl p-3.5 text-[12px] leading-relaxed whitespace-pre-line bg-surface/90 border border-brand/12 text-ink">
            {{ generatedCopy }}
          </div>

          <button
            type="button"
            class="w-full btn-unified btn-rose text-[13.5px] !h-[42px]"
            @click="copyRecruitment"
          >
            <Copy class="w-4 h-4" />
            <span>一键复制发小红书 / 朋友圈</span>
          </button>
        </section>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { Solar } from 'lunar-javascript';
import { showToast } from 'vant';
import { Copy, X } from 'lucide-vue-next';
import http from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import { triggerMicroCelebration } from '@/utils/celebration';
import type { Order } from '@/types';

const props = defineProps<{
  show: boolean;
  currentYear: number;
  currentMonth: number;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
  (e: 'jump-month', payload: { year: number; month: number }): void;
}>();

const auth = useAuthStore();
const ui = useUiStore();

const activeYear = ref(props.currentYear || dayjs().year());
const loading = ref(false);
const allOrders = ref<Order[]>([]);

const COPY_STYLES = [
  { id: 'xhs', label: '小红书种草风' },
  { id: 'moments', label: '朋友圈高级风' },
  { id: 'dm', label: '温柔私信风' },
] as const;
const copyStyle = ref<'xhs' | 'moments' | 'dm'>('xhs');

async function loadOrders() {
  loading.value = true;
  try {
    const { data } = await http.get('/orders', { params: { status: 'ALL' } });
    allOrders.value = Array.isArray(data) ? data : Array.isArray(data?.orders) ? data.orders : [];
  } catch {
    allOrders.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      activeYear.value = props.currentYear || dayjs().year();
      loadOrders();
    }
  }
);

const bookedByDate = computed(() => {
  const map = new Map<string, number>();
  for (const o of allOrders.value) {
    if (o.status === 'CANCELLED') continue;
    const start = dayjs(o.serviceDate);
    const end = o.endDate && o.endDate >= o.serviceDate ? dayjs(o.endDate) : start;
    let cur = start;
    let guard = 0;
    while ((cur.isBefore(end, 'day') || cur.isSame(end, 'day')) && guard < 15) {
      const key = cur.format('YYYY-MM-DD');
      map.set(key, (map.get(key) || 0) + 1);
      cur = cur.add(1, 'day');
      guard += 1;
    }
  }
  return map;
});

function isWeddingAuspicious(y: number, m: number, d: number): boolean {
  try {
    const yi = Solar.fromYmd(y, m, d).getLunar().getDayYi();
    return Array.isArray(yi) && yi.includes('嫁娶');
  } catch {
    return false;
  }
}

interface HeatCell {
  date: string;
  count: number;
  auspicious: boolean;
}

const monthCards = computed(() => {
  const y = activeYear.value;
  const out: Array<{ month: number; orderCount: number; freeAuspicious: number; cells: HeatCell[] }> = [];
  for (let m = 1; m <= 12; m++) {
    const daysInMonth = dayjs(`${y}-${String(m).padStart(2, '0')}-01`).daysInMonth();
    const cells: HeatCell[] = [];
    let orderCount = 0;
    let freeAuspicious = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const count = bookedByDate.value.get(key) || 0;
      const auspicious = isWeddingAuspicious(y, m, d);
      orderCount += count;
      if (auspicious && count === 0) freeAuspicious += 1;
      cells.push({ date: key, count, auspicious });
    }
    out.push({ month: m, orderCount, freeAuspicious, cells });
  }
  return out;
});

const yearOrderTotal = computed(() => monthCards.value.reduce((s, m) => s + m.orderCount, 0));

const peakMonthLabel = computed(() => {
  let best = monthCards.value[0];
  for (const m of monthCards.value) {
    if (m.orderCount > (best?.orderCount || 0)) best = m;
  }
  return best && best.orderCount > 0 ? `${best.month}月 (${best.orderCount}单)` : '待开启';
});

function cellClass(cell: HeatCell) {
  if (cell.count >= 2) return 'bg-brand-deep';
  if (cell.count === 1) return 'bg-brand/75';
  if (cell.auspicious) return 'bg-amber-400/60';
  return ui.isDarkSurface ? 'bg-white/12' : 'bg-ink/10';
}

// Next month's free weekends & auspicious wedding days
const nextMonthBase = computed(() => dayjs().add(1, 'month').startOf('month'));
const nextMonthTitle = computed(() => `${nextMonthBase.value.year()}年${nextMonthBase.value.month() + 1}月`);

const nextMonthAuspiciousFree = computed(() => {
  const base = nextMonthBase.value;
  const y = base.year();
  const m = base.month() + 1;
  const days = base.daysInMonth();
  const res: Array<{ day: number; weekday: string; auspicious: boolean; weekend: boolean }> = [];
  const wk = ['日', '一', '二', '三', '四', '五', '六'];
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if ((bookedByDate.value.get(key) || 0) > 0) continue;
    const dt = dayjs(key);
    const wd = dt.day();
    const weekend = wd === 0 || wd === 6;
    const auspicious = isWeddingAuspicious(y, m, d);
    if (auspicious || weekend) {
      res.push({ day: d, weekday: wk[wd], auspicious, weekend });
    }
  }
  return res;
});

const generatedCopy = computed(() => {
  const studio = auth.user?.studioName || '晴记新娘妆造工作室';
  const mNum = nextMonthBase.value.month() + 1;
  const picked = nextMonthAuspiciousFree.value.slice(0, 8);
  const dateLines =
    picked.length > 0
      ? picked
          .map(
            (d) =>
              `${mNum}月${d.day}日（周${d.weekday}）${d.auspicious ? '✨宜嫁娶吉日' : '周末好档期'}`
          )
          .join('\n')
      : `${mNum}月档期紧俏，具体余位欢迎私信现查~`;

  if (copyStyle.value === 'xhs') {
    return `✨ ${nextMonthTitle.value}新娘跟妆 / 订婚妆余位更新啦！\n坐标【${studio}】，主打清透高级感与骨相扬长避短妆造💄\n\n📅 目前仅剩黄金空档：\n${dateLines}\n\n💌 备婚小仙女带「日期 + 酒店」私信我，发你详细套餐报价与近期试妆客片呀~\n#新娘跟妆 #备婚日记 #订婚妆 #高定新娘妆`;
  }
  if (copyStyle.value === 'moments') {
    return `【${nextMonthTitle.value}档期余位播报】\n感谢各位新娘信任，${mNum}月仅余少量好日子与周末档期：\n${dateLines}\n\n每一场妆造都倾心相待，需要约试妆或锁档的准新娘欢迎私信预留 ✨\n—— ${studio}`;
  }
  return `小仙女你好呀 ✨ 整理了一下 ${nextMonthTitle.value} 目前还空着的周末和宜嫁娶好日子：\n${dateLines}\n\n如果你的婚礼或订婚在这几天附近，可以随时告诉我具体日期，我第一时间帮你查档期和发套餐哦 💐`;
});

async function copyRecruitment() {
  const ok = await copyToClipboard(generatedCopy.value);
  if (ok) {
    triggerMicroCelebration({ theme: ui.activeTheme, count: 22 });
    showToast('招单文案已复制，去粘贴发圈吧 ✨');
  } else {
    showToast('复制失败，请长按手动选择');
  }
}

function jumpMonth(month: number) {
  emit('jump-month', { year: activeYear.value, month });
  emit('update:show', false);
}
</script>
