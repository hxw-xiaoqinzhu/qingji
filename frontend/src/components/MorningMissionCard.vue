<template>
  <section
    v-if="activeOrder"
    class="morning-mission-card relative overflow-hidden rounded-[22px] mb-3.5 transition-all"
    :style="cardStyle"
  >
    <!-- Header Bar -->
    <div class="relative z-10 px-4 pt-3.5 pb-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span
            class="w-7 h-7 rounded-xl flex items-center justify-center text-[14px] shrink-0"
            :style="badgeBgStyle"
          >
            {{ phaseEmoji }}
          </span>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-[11px] font-semibold tracking-wide" :style="{ color: accentColor }">
                今日出妆任务
              </span>
              <span
                v-if="orders.length > 1"
                class="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-brand-soft text-brand-deep tabular-nums"
              >
                {{ activeIdx + 1 }}/{{ orders.length }}
              </span>
            </div>
            <div class="text-[14.5px] font-bold text-ink leading-tight truncate mt-0.5">
              {{ countdownText }}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            v-if="orders.length > 1"
            type="button"
            class="px-2 py-1 rounded-full text-[10.5px] font-medium bg-brand-soft/80 text-brand-deep pressable"
            @click="activeIdx = (activeIdx + 1) % orders.length"
          >
            下一场
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-brand-soft/75 text-ink-secondary pressable flex items-center gap-0.5"
            @click="expanded = !expanded"
          >
            <span>{{ expanded ? '收起' : '展开' }}</span>
            <ChevronDown class="w-3 h-3 transition-transform duration-200" :class="expanded ? 'rotate-180' : ''" />
          </button>
        </div>
      </div>

      <!-- Compact Summary Row -->
      <div class="mt-2.5 flex items-center justify-between gap-2 text-[12px] text-ink-secondary">
        <div class="min-w-0 truncate">
          <span class="font-semibold text-ink">{{ activeOrder.clientName }}</span>
          <span class="mx-1.5 opacity-40">·</span>
          <span class="tabular-nums">{{ activeOrder.startTime }} - {{ activeOrder.endTime }}</span>
          <span v-if="activeOrder.location" class="mx-1.5 opacity-40">·</span>
          <span v-if="activeOrder.location">{{ activeOrder.location }}</span>
        </div>
        <button
          type="button"
          class="shrink-0 whitespace-nowrap text-[11px] font-semibold text-brand-deep pressable"
          @click="emit('open-order', activeOrder.id)"
        >
          档案 ›
        </button>
      </div>

      <!-- Quick Morning Action Pills -->
      <div class="mt-3 grid grid-cols-3 gap-2">
        <a
          :href="mapHref || undefined"
          target="_blank"
          rel="noopener noreferrer"
          class="mission-action-btn"
          :class="!mapHref ? 'opacity-45 pointer-events-none' : ''"
        >
          <Navigation class="w-3.5 h-3.5 text-brand shrink-0" />
          <span>一键导航</span>
        </a>
        <a
          :href="telHref"
          class="mission-action-btn"
          :class="!telHref ? 'opacity-45 pointer-events-none' : ''"
        >
          <Phone class="w-3.5 h-3.5 text-brand shrink-0" />
          <span>致电新娘</span>
        </a>
        <button
          type="button"
          class="mission-action-btn"
          @click="showKit = !showKit"
        >
          <CheckCircle2 class="w-3.5 h-3.5 text-brand shrink-0" />
          <span class="tabular-nums">化妆箱 {{ checkedCount }}/{{ kitItems.length }}</span>
        </button>
      </div>

      <!-- Expandable Pre-Departure Makeup Kit Quick Check -->
      <div v-if="expanded || showKit" class="mt-3 pt-3 border-t border-brand/12 space-y-2">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-semibold text-ink-secondary">出门前必带清点（轻点打勾）</span>
          <span class="tabular-nums font-semibold" :style="{ color: accentColor }">
            {{ checkedCount === kitItems.length && kitItems.length > 0 ? '已全部备齐 ✨' : `${checkedCount} / ${kitItems.length}` }}
          </span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="item in kitItems"
            :key="item"
            type="button"
            class="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all pressable border"
            :class="
              checkedSet.has(item)
                ? 'bg-status-locked-bg text-status-locked-text border-status-locked-text/25 line-through opacity-80'
                : ui.isDarkSurface
                  ? 'bg-white/10 text-ink border-white/15'
                  : 'bg-white/80 text-ink border-brand/15'
            "
            @click="toggleKit(item)"
          >
            {{ checkedSet.has(item) ? '✓ ' : '' }}{{ item }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { CheckCircle2, ChevronDown, Navigation, Phone } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { safeTelHref } from '@/utils/safeUrl';
import { triggerMicroCelebration } from '@/utils/celebration';
import type { Order } from '@/types';

const props = defineProps<{
  orders: Order[];
}>();

const emit = defineEmits<{
  (e: 'open-order', id: string): void;
}>();

const auth = useAuthStore();
const ui = useUiStore();

const activeIdx = ref(0);
const expanded = ref(false);
const showKit = ref(false);
const nowTick = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

watch(
  () => props.orders.length,
  (len) => {
    if (activeIdx.value >= len) activeIdx.value = 0;
  }
);

const activeOrder = computed(() => props.orders[activeIdx.value] || null);

const DEFAULT_KIT = ['粉底与定妆喷雾', '假睫毛与胶水', '卷发棒与发夹', '头纱皇冠饰品', '补妆吸油纸', '充电宝'];

const kitItems = computed<string[]>(() => {
  const tpl: unknown = auth.user?.checklistTemplate;
  if (Array.isArray(tpl) && tpl.length > 0) {
    const mapped = tpl
      .map((x: any) => (typeof x === 'string' ? x : x?.label || x?.text || ''))
      .filter(Boolean)
      .slice(0, 10);
    if (mapped.length > 0) return mapped;
  }
  if (typeof tpl === 'string' && tpl.trim()) {
    try {
      const parsed = JSON.parse(tpl);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .map((x: any) => (typeof x === 'string' ? x : x?.label || x?.text || ''))
          .filter(Boolean)
          .slice(0, 10);
      }
    } catch {
      const lines = tpl.split(/[\n,，、]/).map((s: string) => s.trim()).filter(Boolean);
      if (lines.length > 0) return lines.slice(0, 10);
    }
  }
  return DEFAULT_KIT;
});

const storageKey = computed(() => `qj_morning_kit_${dayjs().format('YYYY-MM-DD')}`);
const checkedList = ref<string[]>([]);

function loadChecked() {
  try {
    const raw = localStorage.getItem(storageKey.value);
    checkedList.value = raw ? JSON.parse(raw) : [];
  } catch {
    checkedList.value = [];
  }
}

const checkedSet = computed(() => new Set(checkedList.value));
const checkedCount = computed(() => kitItems.value.filter((k) => checkedSet.value.has(k)).length);

function toggleKit(item: string) {
  const next = new Set(checkedList.value);
  if (next.has(item)) next.delete(item);
  else next.add(item);
  checkedList.value = Array.from(next);
  try {
    localStorage.setItem(storageKey.value, JSON.stringify(checkedList.value));
  } catch {
    // ignore
  }
  if (kitItems.value.length > 0 && kitItems.value.every((k) => next.has(k))) {
    triggerMicroCelebration({ theme: ui.activeTheme, count: 24 });
  }
}

const minutesToStart = computed(() => {
  if (!activeOrder.value) return 0;
  const now = dayjs(nowTick.value);
  const start = dayjs(`${activeOrder.value.serviceDate} ${activeOrder.value.startTime || '06:00'}`);
  return start.diff(now, 'minute');
});

const minutesToEnd = computed(() => {
  if (!activeOrder.value) return 0;
  const now = dayjs(nowTick.value);
  const end = dayjs(`${activeOrder.value.endDate || activeOrder.value.serviceDate} ${activeOrder.value.endTime || '14:00'}`);
  return end.diff(now, 'minute');
});

const phaseEmoji = computed(() => {
  if (minutesToStart.value > 0) return '🌅';
  if (minutesToEnd.value > 0) return '💄';
  return '✨';
});

const countdownText = computed(() => {
  if (!activeOrder.value) return '';
  const m = minutesToStart.value;
  if (m > 0) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return h > 0
      ? `距 ${activeOrder.value.startTime} 到场还有 ${h} 小时 ${rem} 分`
      : `距 ${activeOrder.value.startTime} 到场仅剩 ${rem} 分钟`;
  }
  if (minutesToEnd.value > 0) {
    return `正在进行妆造服务 · 预计 ${activeOrder.value.endTime} 结束`;
  }
  return `今日妆造档期已顺利履约`;
});

const mapHref = computed(() => {
  const loc = activeOrder.value?.location?.trim();
  if (!loc) return '';
  return `https://uri.amap.com/search?keyword=${encodeURIComponent(loc)}`;
});

const telHref = computed(() => safeTelHref(activeOrder.value?.clientPhone));

const accentColor = computed(() => {
  if (ui.isStarlight) return '#F2D592';
  if (ui.isChristmas) return '#EBBF7C';
  if (ui.isCny) return '#C2161A';
  if (ui.isSakura) return '#C94B72';
  return 'rgb(var(--c-brand-deep))';
});

const badgeBgStyle = computed(() => {
  if (ui.isStarlight) return { background: 'rgba(124, 140, 255, 0.22)', border: '1px solid rgba(232, 202, 140, 0.34)' };
  if (ui.isDarkSurface) return { background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.14)' };
  return { background: 'rgb(var(--c-brand-soft))' };
});

const cardStyle = computed(() => {
  if (ui.isStarlight) {
    return {
      background: 'linear-gradient(145deg, rgba(22, 32, 68, 0.90) 0%, rgba(16, 24, 52, 0.94) 100%)',
      border: '1px solid rgba(232, 202, 140, 0.36)',
      boxShadow: '0 10px 26px -10px rgba(4, 8, 24, 0.65)',
    };
  }
  if (ui.isDarkSurface) {
    return {
      background: 'var(--t-card-bg)',
      border: '1px solid var(--t-card-border)',
      boxShadow: 'var(--t-card-shadow)',
    };
  }
  if (ui.isCny) {
    return {
      background: 'linear-gradient(150deg, #FFFBF0 0%, #FFF3DC 100%)',
      border: '1.5px solid rgba(232, 176, 86, 0.85)',
      boxShadow: '0 10px 24px -10px rgba(124, 10, 14, 0.28)',
    };
  }
  return {
    background: 'var(--t-card-bg)',
    border: '1px solid var(--t-card-border)',
    boxShadow: 'var(--t-card-shadow)',
  };
});

onMounted(() => {
  loadChecked();
  timer = setInterval(() => {
    nowTick.value = Date.now();
  }, 30_000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<style scoped>
.mission-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 34px;
  border-radius: 12px;
  font-size: 11.5px;
  font-weight: 600;
  color: rgb(var(--c-ink));
  background: rgb(var(--c-brand-soft) / 0.78);
  border: 1px solid rgb(var(--c-brand) / 0.14);
  white-space: nowrap;
}
</style>
