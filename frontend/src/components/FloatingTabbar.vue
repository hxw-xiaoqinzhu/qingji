<template>
  <nav
    ref="navRef"
    class="tabbar-monolith px-2 pt-1.5 w-full select-none"
    :class="[`theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
  >
    <!-- One Single Continuous Full-Width Vector Silhouette: Rounded Corners + Seamless Tangent Center Dome -->
    <svg
      :viewBox="`0 0 ${barW} ${svgTotalH}`"
      preserveAspectRatio="none"
      class="tabbar-svg-shell pointer-events-none absolute left-0 right-0 w-full block z-0"
      :style="{ top: `-${SVG_TOP_EXTEND}px`, height: `${svgTotalH}px` }"
      aria-hidden="true"
    >
      <path :d="tabbarFillPath" :fill="surfaceFill" />
      <path
        :d="tabbarStrokePath"
        fill="none"
        :stroke="borderStroke"
        stroke-width="1"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>

    <div class="relative z-10 grid grid-cols-5 items-center max-w-[440px] mx-auto">
      <!-- Liquid-Glass Sliding Indicator Pill (Physics-Based Spring Easing) -->
      <div
        v-if="activeColIndex >= 0"
        class="liquid-tab-pill absolute top-0 bottom-0 left-0 w-1/5 px-1 py-0.5 pointer-events-none"
        :style="{ transform: `translate3d(${activeColIndex * 100}%, 0, 0)` }"
      >
        <div class="w-full h-full rounded-[17px] liquid-pill-inner" :style="pillStyle" />
      </div>

      <!-- Left 2 Tabs -->
      <button
        v-for="item in leftTabs"
        :key="item.path"
        type="button"
        class="relative z-10 pressable flex flex-col items-center justify-center py-1.5 rounded-[17px] transition-colors duration-200"
        :class="isTabActive(item.path) ? 'text-brand-deep' : 'text-ink-muted'"
        @click="go(item.path)"
      >
        <div
          class="transition-transform duration-300 ease-spring"
          :class="isTabActive(item.path) ? '-translate-y-0.5 scale-105' : ''"
        >
          <component :is="item.icon" :size="21" />
        </div>
        <span
          class="text-[11px] mt-0.5 leading-tight transition-colors duration-200"
          :class="isTabActive(item.path) ? 'font-semibold text-brand-deep' : 'font-medium'"
        >
          {{ item.label }}
        </span>
      </button>

      <!-- Center Enlarged (54x54) Floating Create Button + Interactive Pokeable Mascot -->
      <div class="relative z-20 h-[48px] flex items-center justify-center">
        <!-- Floating Fortune / Greeting Bubble when User Pokes Mascot -->
        <transition name="mascot-bubble">
          <div
            v-if="mascotBubble"
            class="mascot-fortune-bubble pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 rounded-full text-[11px] font-medium shadow-lg z-40"
            style="bottom: 66px"
            :style="bubbleStyle"
          >
            {{ mascotBubble }}
          </div>
        </transition>

        <button
          type="button"
          class="center-create-orb btn-rose pressable w-[54px] h-[54px] rounded-full text-white flex items-center justify-center absolute"
          style="top: -16.5px"
          aria-label="新建妆造行程"
          @click="goCreateOrder"
        >
          <span
            v-if="hasMascot"
            role="button"
            tabindex="0"
            aria-label="戳一戳萌宠抽今日好运签"
            class="mascot-poke-hit absolute -top-[28px] -right-[13px] w-[46px] h-[44px] flex items-center justify-center z-30 cursor-pointer"
            :class="{ 'is-poked': isMascotPoked }"
            @click.stop="pokeMascot($event)"
            @keydown.enter.stop.prevent="pokeMascot($event)"
          >
            <img
              v-if="ui.isChristmas"
              src="/themes/christmas/santa-hat.png"
              alt=""
              class="cny-tabbar-mascot pointer-events-none w-[36px] h-[36px] object-contain drop-shadow-[0_2px_4px_rgba(140,30,50,0.28)]"
            />
            <img
              v-else-if="ui.isCny"
              src="/themes/cny/tabbar-mascot.png"
              alt=""
              class="cny-tabbar-mascot pointer-events-none w-[40px] h-[34px] object-contain drop-shadow-[0_3px_6px_rgba(104,8,12,0.48)]"
            />
            <img
              v-else-if="ui.isSakura"
              src="/themes/sakura/tabbar-mascot.png"
              alt=""
              class="cny-tabbar-mascot pointer-events-none w-[38px] h-[38px] object-contain drop-shadow-[0_3px_6px_rgba(196,82,118,0.34)]"
            />
            <img
              v-else-if="ui.isStarlight"
              src="/themes/starlight/tabbar-mascot.png"
              alt=""
              class="cny-tabbar-mascot pointer-events-none w-[38px] h-[38px] object-contain drop-shadow-[0_3px_8px_rgba(124,140,255,0.52)]"
            />
          </span>
          <IconCenterCreate :size="25" />
        </button>
      </div>

      <!-- Right 2 Tabs -->
      <button
        v-for="item in rightTabs"
        :key="item.path"
        type="button"
        class="relative z-10 pressable flex flex-col items-center justify-center py-1.5 rounded-[17px] transition-colors duration-200"
        :class="isTabActive(item.path) ? 'text-brand-deep' : 'text-ink-muted'"
        @click="go(item.path)"
      >
        <div
          class="transition-transform duration-300 ease-spring"
          :class="isTabActive(item.path) ? '-translate-y-0.5 scale-105' : ''"
        >
          <component :is="item.icon" :size="21" />
        </div>
        <span
          class="text-[11px] mt-0.5 leading-tight transition-colors duration-200"
          :class="isTabActive(item.path) ? 'font-semibold text-brand-deep' : 'font-medium'"
        >
          {{ item.label }}
        </span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUiStore } from '@/stores/ui';
import { triggerMicroCelebration } from '@/utils/celebration';
import {
  IconCenterCreate,
  IconTabCalendar,
  IconTabItinerary,
  IconTabLedger,
  IconTabStudio,
} from '@/components/icons/BeautyIcons';
import type { AppThemeId } from '@/theme/themes';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

// Live full-width SVG geometry (zero seams between rounded corners, flat top bar & concentric center dome)
const navRef = ref<HTMLElement | null>(null);
const barW = ref(390);
const barH = ref(68);
const SVG_TOP_EXTEND = 20;
const svgTotalH = computed(() => barH.value + SVG_TOP_EXTEND);
let navResizeObserver: ResizeObserver | null = null;

function syncBarSize() {
  if (!navRef.value) return;
  const rect = navRef.value.getBoundingClientRect();
  if (rect.width > 0) barW.value = Math.round(rect.width);
  if (rect.height > 0) barH.value = Math.round(rect.height);
}

onMounted(() => {
  syncBarSize();
  if (typeof ResizeObserver !== 'undefined' && navRef.value) {
    navResizeObserver = new ResizeObserver(() => syncBarSize());
    navResizeObserver.observe(navRef.value);
  }
});

// Mathematically tangent arcs: outer corners R=26, shoulder fillets rF=13, concentric center dome rD=34.5
const tabbarPaths = computed(() => {
  const W = Math.max(240, barW.value);
  const H = svgTotalH.value;
  const y0 = SVG_TOP_EXTEND;
  const R = 26;
  const cx = W / 2;
  const rDome = 34.5;
  const rFillet = 13;
  // Center of the 54x54 center orb sits at y = 6(pt-1.5) - 16.5(top) + 27(r) = 16.5 below y0
  const cy = y0 + 16.5;
  const yF = y0 - rFillet;
  const dist = rDome + rFillet;
  const dy = cy - yF;
  const dx = Math.sqrt(Math.max(0, dist * dist - dy * dy));
  const t = rDome / dist;

  const x1 = +(cx - dx).toFixed(2);
  const x2 = +(cx + dx).toFixed(2);
  const txL = +(cx - dx * t).toFixed(2);
  const txR = +(cx + dx * t).toFixed(2);
  const ty = +(cy - dy * t).toFixed(2);

  const fill = [
    `M 0 ${y0 + R}`,
    `A ${R} ${R} 0 0 1 ${R} ${y0}`,
    `L ${x1} ${y0}`,
    `A ${rFillet} ${rFillet} 0 0 0 ${txL} ${ty}`,
    `A ${rDome} ${rDome} 0 0 1 ${txR} ${ty}`,
    `A ${rFillet} ${rFillet} 0 0 0 ${x2} ${y0}`,
    `L ${W - R} ${y0}`,
    `A ${R} ${R} 0 0 1 ${W} ${y0 + R}`,
    `L ${W} ${H + 2}`,
    `L 0 ${H + 2}`,
    'Z',
  ].join(' ');

  const ys = +(y0 + 0.5).toFixed(2);
  const tys = +(ty + 0.5).toFixed(2);
  const stroke = [
    `M 0.5 ${y0 + R}`,
    `A ${R - 0.5} ${R - 0.5} 0 0 1 ${R} ${ys}`,
    `L ${x1} ${ys}`,
    `A ${rFillet} ${rFillet} 0 0 0 ${txL} ${tys}`,
    `A ${rDome} ${rDome} 0 0 1 ${txR} ${tys}`,
    `A ${rFillet} ${rFillet} 0 0 0 ${x2} ${ys}`,
    `L ${W - R} ${ys}`,
    `A ${R - 0.5} ${R - 0.5} 0 0 1 ${W - 0.5} ${y0 + R}`,
  ].join(' ');

  return { fill, stroke };
});

const tabbarFillPath = computed(() => tabbarPaths.value.fill);
const tabbarStrokePath = computed(() => tabbarPaths.value.stroke);

const hasMascot = computed(() => ui.isChristmas || ui.isCny || ui.isSakura || ui.isStarlight);
const isMascotPoked = ref(false);
const mascotBubble = ref('');
let pokeResetTimer: ReturnType<typeof setTimeout> | null = null;
let bubbleTimer: ReturnType<typeof setTimeout> | null = null;
let quoteCursor = 0;

const MASCOT_QUOTES: Record<string, string[]> = {
  sakura: [
    '🌸 樱兔好运签：今日宜爆单接大定，妆面清透不卡粉',
    '🐰 早起出妆辛苦啦，愿每笔粉黛都被温柔偏爱',
    '🌸 叮！樱花落在化妆箱，好运与回头客双双报到',
    '✨ 今日吉星高照：试妆一次过，新娘超满意',
  ],
  starlight: [
    '✨ 星月好运签：银河已许愿，今晚宜收定金好消息',
    '🌙 凌晨星光伴你出发，每场妆造都是高光时刻',
    '✨ 试试在顶部夜空划一下，亲手放一道许愿流星吧',
    '🐰 玉兔花灯为你引路，档期满满一路生花',
  ],
  cny: [
    '🧧 年兽发喜签：恭喜发财，大吉大利档期全满',
    '🧨 爆竹一声除旧岁，新年爆单接不停、尾款秒到账',
    '🧧 今日财神敲门：吉日档期抢手，口碑爆棚',
    '✨ 岁朝红金开鸿运，新娘全员好评晒圈',
  ],
  christmas: [
    '🎄 圣诞星夜签：叮叮当，好运与大定已在礼盒里',
    '❄️ 漫天落雪衬星光，愿今冬每场妆造温柔闪耀',
    '✨ 烛光暖冬，试妆顺遂、新娘好评不断',
  ],
};

const bubbleStyle = computed(() => {
  if (ui.isStarlight) {
    return {
      background: 'rgba(20, 29, 62, 0.94)',
      color: '#F6E8C2',
      border: '1px solid rgba(232, 202, 140, 0.42)',
      backdropFilter: 'blur(12px)',
    };
  }
  if (ui.isChristmas) {
    return {
      background: 'rgba(28, 34, 50, 0.95)',
      color: '#F4DFB4',
      border: '1px solid rgba(235, 191, 124, 0.40)',
    };
  }
  if (ui.isCny) {
    return {
      background: 'linear-gradient(135deg, #FFF7E4 0%, #FDE8C4 100%)',
      color: '#9A1414',
      border: '1px solid rgba(230, 166, 82, 0.85)',
    };
  }
  return {
    background: 'rgba(255, 250, 252, 0.96)',
    color: '#A83E5A',
    border: '1px solid rgba(244, 184, 206, 0.85)',
  };
});

function pokeMascot(e: Event) {
  const pool = MASCOT_QUOTES[ui.activeTheme] || MASCOT_QUOTES.sakura;
  mascotBubble.value = pool[quoteCursor % pool.length];
  quoteCursor += 1;

  isMascotPoked.value = false;
  requestAnimationFrame(() => {
    isMascotPoked.value = true;
  });
  if (pokeResetTimer) clearTimeout(pokeResetTimer);
  pokeResetTimer = setTimeout(() => {
    isMascotPoked.value = false;
  }, 640);

  if (bubbleTimer) clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => {
    mascotBubble.value = '';
  }, 3000);

  const el = e.currentTarget as HTMLElement | null;
  const rect = el?.getBoundingClientRect();
  triggerMicroCelebration({
    theme: ui.activeTheme,
    originX: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
    originY: rect ? rect.top + rect.height / 2 : window.innerHeight - 68,
    count: 24,
  });
}

onBeforeUnmount(() => {
  if (pokeResetTimer) clearTimeout(pokeResetTimer);
  if (bubbleTimer) clearTimeout(bubbleTimer);
  navResizeObserver?.disconnect();
  navResizeObserver = null;
});

const SURFACE_MAP: Record<AppThemeId, string> = {
  light: '#FFFFFF',
  mint: '#FAFEFB',
  oatmeal: '#FDFBF8',
  ocean: '#F9FCFF',
  lavender: '#FBFAFE',
  butter: '#FFFDF8',
  dark: '#12141B',
  forest: '#121D18',
  sakura: '#FFF9FB',
  starlight: '#131B34',
  christmas: '#191E2B',
  cny: '#FFF5E4',
};

const BORDER_MAP: Record<AppThemeId, string> = {
  light: '#E6E7EC',
  mint: '#D6ECDE',
  oatmeal: '#E6D9C9',
  ocean: '#CFE2F2',
  lavender: '#DDD4EE',
  butter: '#EDE0BA',
  dark: 'rgba(255, 255, 255, 0.10)',
  forest: 'rgba(210, 180, 122, 0.20)',
  sakura: 'rgba(244, 206, 220, 0.92)',
  starlight: 'rgba(164, 180, 248, 0.24)',
  christmas: 'rgba(235, 191, 124, 0.22)',
  cny: 'rgba(235, 184, 96, 0.94)',
};

const surfaceFill = computed(() => SURFACE_MAP[ui.activeTheme] || '#FFFFFF');
const borderStroke = computed(() => BORDER_MAP[ui.activeTheme] || '#E6E7EC');

const pillStyle = computed(() => {
  if (ui.isCny) {
    return {
      background: '#FAD5CC',
      boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.92)',
    };
  }
  if (ui.isChristmas) {
    return {
      background: 'rgba(235, 191, 124, 0.14)',
      boxShadow: 'inset 0 1px 0 rgba(255, 236, 200, 0.18)',
    };
  }
  if (ui.isForest) {
    return {
      background: 'rgba(210, 180, 122, 0.14)',
      boxShadow: 'inset 0 1px 0 rgba(235, 212, 168, 0.16)',
    };
  }
  if (ui.isDark) {
    return {
      background: 'rgba(255, 255, 255, 0.09)',
      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.10)',
    };
  }
  if (ui.isStarlight) {
    return {
      background: 'rgba(124, 140, 255, 0.18)',
      boxShadow: 'inset 0 1px 0 rgba(232, 202, 140, 0.20)',
    };
  }
  if (ui.isSakura) {
    return {
      background: '#FDE7EF',
      boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.95)',
    };
  }
  return {
    background: 'rgb(var(--c-brand-soft))',
    boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.95)',
  };
});

const leftTabs = [
  { label: '档期', path: '/calendar', col: 0, icon: IconTabCalendar },
  { label: '行程', path: '/orders', col: 1, icon: IconTabItinerary },
];

const rightTabs = [
  { label: '账本', path: '/finance', col: 3, icon: IconTabLedger },
  { label: '工作室', path: '/profile', col: 4, icon: IconTabStudio },
];

function isTabActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/');
}

const activeColIndex = computed(() => {
  for (const t of [...leftTabs, ...rightTabs]) {
    if (isTabActive(t.path)) return t.col;
  }
  return -1;
});

function go(path: string) {
  if (route.path !== path) {
    router.replace(path);
  }
}

function goCreateOrder() {
  router.push({
    path: '/orders/new',
    query: { date: ui.selectedCalendarDate },
  });
}
</script>

<style scoped>
.tabbar-monolith {
  position: relative;
  flex-shrink: 0;
  background: transparent;
  padding-bottom: max(8px, calc(env(safe-area-inset-bottom, 0px) * 0.55));
  z-index: 30;
}

.tabbar-svg-shell {
  filter: drop-shadow(0 -6px 14px rgba(24, 24, 27, 0.07));
}

.tabbar-monolith.theme-sakura .tabbar-svg-shell {
  filter: drop-shadow(0 -6px 14px rgba(208, 92, 126, 0.14));
}

.tabbar-monolith.theme-cny .tabbar-svg-shell {
  filter: drop-shadow(0 -7px 16px rgba(108, 6, 10, 0.34));
}

.tabbar-monolith.is-dark-surface .tabbar-svg-shell {
  filter: drop-shadow(0 -8px 18px rgba(0, 0, 0, 0.50));
}

.tabbar-monolith.theme-starlight .center-create-orb {
  border: 1.5px solid rgba(232, 202, 140, 0.72);
  box-shadow: 0 8px 22px -4px rgba(102, 120, 245, 0.52);
}

.tabbar-monolith.theme-cny .center-create-orb {
  border: 2px solid #F6D27F;
  box-shadow: 0 0 0 2.5px #C21216, 0 8px 22px -4px rgba(132, 8, 12, 0.56);
}

.center-create-orb {
  border: 1.5px solid rgba(255, 255, 255, 0.94);
}

.tabbar-monolith.is-dark-surface .center-create-orb {
  border: 1.5px solid rgba(255, 255, 255, 0.24);
}
.tabbar-monolith.theme-forest .center-create-orb {
  border: 1.5px solid rgba(210, 180, 122, 0.56);
}
.tabbar-monolith.theme-christmas .center-create-orb {
  border: 1.5px solid rgba(242, 206, 152, 0.72);
}
.tabbar-monolith.theme-cny .center-create-orb {
  border: 1.5px solid rgba(242, 201, 125, 0.76);
}

.liquid-tab-pill {
  /* Fallback cubic-bezier spring + modern CSS linear() physics spring (Baseline Widely Available) */
  transition: transform 0.36s cubic-bezier(0.34, 1.48, 0.64, 1);
  transition-timing-function: linear(
    0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%,
    1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%,
    0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1
  );
  transition-duration: 0.56s;
  will-change: transform;
}

.liquid-pill-inner {
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.mascot-poke-hit {
  transform-origin: 50% 82%;
}

.mascot-poke-hit.is-poked {
  animation: mascotPokeSpring 0.62s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes mascotPokeSpring {
  0% {
    transform: scale(1) translateY(0) rotate(0deg);
  }
  24% {
    transform: scale(1.24, 0.86) translateY(2px) rotate(-10deg);
  }
  52% {
    transform: scale(0.94, 1.16) translateY(-10px) rotate(11deg);
  }
  76% {
    transform: scale(1.06, 0.96) translateY(-2px) rotate(-5deg);
  }
  100% {
    transform: scale(1) translateY(0) rotate(0deg);
  }
}

.mascot-bubble-enter-active,
.mascot-bubble-leave-active {
  transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.34, 1.42, 0.64, 1);
}
.mascot-bubble-enter-from,
.mascot-bubble-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px) scale(0.92);
}

.cny-tabbar-mascot {
  transform-origin: 50% 88%;
  @media (prefers-reduced-motion: no-preference) {
    animation: cnyMascotBob 3.2s ease-in-out infinite;
  }
}

@keyframes cnyMascotBob {
  0%, 100% {
    transform: rotate(7deg) translateY(0);
  }
  50% {
    transform: rotate(10deg) translateY(-1.5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .liquid-tab-pill {
    transition-duration: 0.16s;
    transition-timing-function: ease-out;
  }
  .mascot-poke-hit.is-poked {
    animation: none;
  }
  .cny-tabbar-mascot {
    animation: none;
    transform: rotate(8deg);
  }
}
</style>
