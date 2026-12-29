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
          <h3 class="text-[16px] font-semibold text-ink">👑 化妆师高定荣誉徽章墙</h3>
          <p class="text-[11px] text-ink-muted mt-0.5">
            已点亮 {{ unlockedCount }} / {{ badges.length }} 枚 · 轻点徽章可 3D 拨动赏鉴光影
          </p>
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
        <!-- Interactive 3D Tilt Spotlight Stage for Selected Badge -->
        <section
          v-if="selectedBadge"
          class="badge-spotlight relative overflow-hidden rounded-[26px] p-5 text-center select-none"
          :style="spotlightStyle"
          @pointermove="onTiltMove"
          @pointerleave="resetTilt"
          @pointerup="resetTilt"
        >
          <div class="text-[10.5px] font-semibold tracking-widest uppercase opacity-75 mb-3">
            {{ selectedBadge.unlocked ? 'UNLOCKED COLLECTOR MEDALLION · 手指拨动欣赏 3D 光影' : 'LOCKED MILESTONE · 达成后解锁璀璨全彩' }}
          </div>

          <div class="badge-3d-wrap mx-auto w-[148px] h-[148px] flex items-center justify-center">
            <div
              class="badge-3d-card relative w-[142px] h-[142px] rounded-full"
              :style="tiltTransformStyle"
            >
              <img
                :src="selectedBadge.img"
                :alt="selectedBadge.title"
                class="w-full h-full object-contain rounded-full transition-all duration-300"
                :class="selectedBadge.unlocked ? 'drop-shadow-[0_14px_26px_rgba(0,0,0,0.42)]' : 'grayscale opacity-45 contrast-75'"
              />
              <!-- Moving Holographic Foil Glare -->
              <div
                v-if="selectedBadge.unlocked"
                class="pointer-events-none absolute inset-0 rounded-full"
                :style="glareStyle"
              />
            </div>
          </div>

          <div class="mt-3.5">
            <div class="text-[17px] font-bold flex items-center justify-center gap-1.5">
              <span>{{ selectedBadge.title }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                :class="selectedBadge.unlocked ? 'bg-amber-400/25 text-amber-200 border border-amber-300/40' : 'bg-white/10 text-white/70'"
              >
                {{ selectedBadge.unlocked ? '已点亮' : '待解锁' }}
              </span>
            </div>
            <p class="text-[12px] opacity-82 mt-1 max-w-[280px] mx-auto leading-relaxed">
              {{ selectedBadge.desc }}
            </p>
            <div class="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-white/10">
              <span class="tabular-nums">{{ selectedBadge.progressLabel }}</span>
            </div>
          </div>
        </section>

        <!-- 6-Medallion Collector Grid -->
        <div v-if="loading" class="grid grid-cols-3 gap-3">
          <div v-for="i in 6" :key="i" class="skeleton-box h-[142px] rounded-2xl" />
        </div>
        <div v-else class="grid grid-cols-3 gap-3">
          <button
            v-for="b in badges"
            :key="b.id"
            type="button"
            class="rounded-[20px] p-2.5 flex flex-col items-center text-center transition-all pressable border"
            :class="
              selectedId === b.id
                ? 'border-brand bg-brand-soft/65 shadow-sm'
                : 'border-brand/12 bg-brand-soft/28'
            "
            @click="selectBadge(b)"
          >
            <div class="relative w-[74px] h-[74px] flex items-center justify-center">
              <img
                :src="b.img"
                :alt="b.title"
                class="w-full h-full object-contain rounded-full transition-all"
                :class="b.unlocked ? 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.22)]' : 'grayscale opacity-40'"
              />
              <span
                v-if="!b.unlocked"
                class="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-surface border border-brand/20 text-[10px] flex items-center justify-center"
              >
                🔒
              </span>
            </div>
            <div class="text-[11.5px] font-semibold text-ink mt-2 leading-tight line-clamp-1">
              {{ b.title }}
            </div>
            <div class="text-[9.5px] text-ink-muted mt-0.5 tabular-nums">
              {{ b.unlocked ? '已达成 ✨' : b.shortProgress }}
            </div>
          </button>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { X } from 'lucide-vue-next';
import http from '@/api/http';
import { useUiStore } from '@/stores/ui';
import { triggerMicroCelebration } from '@/utils/celebration';
import type { Order } from '@/types';

const props = defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void;
}>();

const ui = useUiStore();
const loading = ref(false);
const orders = ref<Order[]>([]);
const selectedId = ref('debut');

const tiltX = ref(0);
const tiltY = ref(0);
const glareX = ref(50);
const glareY = ref(35);

async function loadData() {
  loading.value = true;
  try {
    const { data } = await http.get('/orders', { params: { status: 'ALL' } });
    orders.value = Array.isArray(data) ? data : Array.isArray(data?.orders) ? data.orders : [];
  } catch {
    orders.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      resetTilt();
      loadData();
    }
  }
);

interface BadgeItem {
  id: string;
  title: string;
  desc: string;
  img: string;
  unlocked: boolean;
  progressLabel: string;
  shortProgress: string;
}

const badges = computed<BadgeItem[]>(() => {
  const valid = orders.value.filter((o) => o.status !== 'CANCELLED');
  const totalOrders = valid.length;

  // Dawn keeper: any order with startTime <= 06:00
  const earlyCount = valid.filter((o) => {
    const hh = Number((o.startTime || '08:00').split(':')[0]);
    return Number.isFinite(hh) && hh <= 6;
  }).length;

  // Max orders in a single month
  const monthMap = new Map<string, number>();
  let totalPaid = 0;
  let referralOrRepeatCount = 0;
  let completeArchiveCount = 0;
  const clientCountMap = new Map<string, number>();

  for (const o of valid) {
    const ym = (o.serviceDate || dayjs().format('YYYY-MM')).slice(0, 7);
    monthMap.set(ym, (monthMap.get(ym) || 0) + 1);
    totalPaid += Number(o.depositPaid || 0);
    const src = (o.clientSource || '').trim();
    if (/转介绍|老客|朋友|推荐|闺蜜/.test(src)) referralOrRepeatCount += 1;
    const ck = (o.clientPhone || o.clientName || '').trim();
    if (ck) clientCountMap.set(ck, (clientCountMap.get(ck) || 0) + 1);
    if (o.status === 'COMPLETED' && (o.balanceDue || 0) <= 0) completeArchiveCount += 1;
  }
  for (const cnt of clientCountMap.values()) {
    if (cnt >= 2) referralOrRepeatCount += 1;
  }
  const bestMonthCount = Math.max(0, ...Array.from(monthMap.values()));

  return [
    {
      id: 'debut',
      title: '初绽星芒',
      desc: '成功录入并开启你的第 1 笔正式新娘妆造档期，浪漫事业启程。',
      img: '/badges/badge-debut.png',
      unlocked: totalOrders >= 1,
      progressLabel: `已排正式档期 ${totalOrders} / 1 单`,
      shortProgress: `${Math.min(totalOrders, 1)}/1 单`,
    },
    {
      id: 'dawn',
      title: '凌晨四点守望者',
      desc: '星光不负赶路人：承接 06:00 及以前的早妆档期，见证清晨第一抹高光。',
      img: '/badges/badge-dawn.png',
      unlocked: earlyCount >= 1,
      progressLabel: `早妆出勤 ${earlyCount} / 1 场`,
      shortProgress: `${Math.min(earlyCount, 1)}/1 场`,
    },
    {
      id: 'fullmonth',
      title: '高定满月礼赞',
      desc: '单月排单突破 5 场以上，进入人气爆棚的旺季节奏。',
      img: '/badges/badge-fullmonth.png',
      unlocked: bestMonthCount >= 5,
      progressLabel: `单月最高排单 ${bestMonthCount} / 5 场`,
      shortProgress: `${Math.min(bestMonthCount, 5)}/5 场`,
    },
    {
      id: 'tenk',
      title: '万元高光主理人',
      desc: '累计妆造实收突破 ¥10,000，用专业与审美赢得丰厚回馈。',
      img: '/badges/badge-tenk.png',
      unlocked: totalPaid >= 10000,
      progressLabel: ui.privacyMode
        ? '实收进度已隐私保护'
        : `累计实收 ¥${Math.round(totalPaid).toLocaleString('zh-CN')} / ¥10,000`,
      shortProgress: `${Math.min(100, Math.round((totalPaid / 10000) * 100))}%`,
    },
    {
      id: 'referral',
      title: '口碑星推官',
      desc: '收获来自朋友转介绍或老客复购的信任预约，好口碑自带光芒。',
      img: '/badges/badge-referral.png',
      unlocked: referralOrRepeatCount >= 1,
      progressLabel: `口碑转介绍 / 复购 ${referralOrRepeatCount} / 1 单`,
      shortProgress: `${Math.min(referralOrRepeatCount, 1)}/1 单`,
    },
    {
      id: 'master',
      title: '全能妆造美学师',
      desc: '圆满完成并结清 3 场以上高定妆造全流程，稳稳交付每一份信任。',
      img: '/badges/badge-master.png',
      unlocked: completeArchiveCount >= 3,
      progressLabel: `圆满结清 ${completeArchiveCount} / 3 场`,
      shortProgress: `${Math.min(completeArchiveCount, 3)}/3 场`,
    },
  ];
});

const unlockedCount = computed(() => badges.value.filter((b) => b.unlocked).length);
const selectedBadge = computed(
  () => badges.value.find((b) => b.id === selectedId.value) || badges.value[0]
);

function selectBadge(b: BadgeItem) {
  selectedId.value = b.id;
  resetTilt();
  if (b.unlocked) {
    triggerMicroCelebration({ theme: ui.activeTheme, count: 16 });
  }
}

function onTiltMove(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement | null;
  if (!el) return;
  const r = el.getBoundingClientRect();
  const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
  const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
  tiltX.value = -ny * 18;
  tiltY.value = nx * 18;
  glareX.value = 50 + nx * 36;
  glareY.value = 50 + ny * 36;
}

function resetTilt() {
  tiltX.value = 0;
  tiltY.value = 0;
  glareX.value = 35;
  glareY.value = 28;
}

const tiltTransformStyle = computed(() => ({
  transform: `perspective(620px) rotateX(${tiltX.value.toFixed(1)}deg) rotateY(${tiltY.value.toFixed(1)}deg)`,
}));

const glareStyle = computed(() => ({
  background: `radial-gradient(circle at ${glareX.value}% ${glareY.value}%, rgba(255, 252, 236, 0.42) 0%, rgba(255, 255, 255, 0.06) 44%, transparent 72%)`,
  mixBlendMode: 'overlay' as const,
}));

const spotlightStyle = computed(() => {
  if (ui.isStarlight) {
    return {
      background: 'radial-gradient(ellipse 90% 70% at 50% 25%, #1E2C5E 0%, #0D132B 100%)',
      color: '#F6F4FF',
      border: '1px solid rgba(232, 202, 140, 0.32)',
    };
  }
  if (ui.isCny) {
    return {
      background: 'radial-gradient(ellipse 90% 70% at 50% 25%, #B8161A 0%, #6E0A0E 100%)',
      color: '#FFF7E8',
      border: '1px solid rgba(245, 206, 122, 0.45)',
    };
  }
  if (ui.isSakura) {
    return {
      background: 'radial-gradient(ellipse 90% 70% at 50% 25%, #5E3548 0%, #2D1824 100%)',
      color: '#FFF6FA',
      border: '1px solid rgba(246, 192, 212, 0.35)',
    };
  }
  return {
    background: 'radial-gradient(ellipse 90% 70% at 50% 25%, #24293D 0%, #111420 100%)',
    color: '#F6F4F0',
    border: '1px solid rgba(235, 198, 128, 0.28)',
  };
});
</script>

<style scoped>
.badge-3d-card {
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  transform-style: preserve-3d;
  will-change: transform;
}
</style>
