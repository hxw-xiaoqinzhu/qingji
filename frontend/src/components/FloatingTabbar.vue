<template>
  <nav
    class="tabbar-monolith px-2 pt-1.5 w-full select-none"
    :class="[`theme-${ui.activeTheme}`, { 'is-dark-surface': ui.isDarkSurface }]"
  >
    <!-- Continuous Center Dome Seamlessly Merging with Rounded Top-Left & Top-Right Corners -->
    <svg
      viewBox="0 0 116 20"
      class="pointer-events-none absolute -top-[18.5px] left-1/2 -translate-x-1/2 w-[116px] h-[20px] block overflow-visible z-0"
      aria-hidden="true"
    >
      <path
        d="M 0 18.5 L 23.50 18.5 A 10 10 0 0 0 31.43 14.59 A 33.5 33.5 0 0 1 84.57 14.59 A 10 10 0 0 0 92.50 18.5 L 116 18.5 L 116 22 L 0 22 Z"
        :fill="surfaceFill"
      />
      <path
        d="M 0 18.5 L 23.50 18.5 A 10 10 0 0 0 31.43 14.59 A 33.5 33.5 0 0 1 84.57 14.59 A 10 10 0 0 0 92.50 18.5 L 116 18.5"
        fill="none"
        :stroke="borderStroke"
        stroke-width="1"
      />
    </svg>

    <div class="relative z-10 grid grid-cols-5 items-center max-w-[440px] mx-auto">
      <!-- Liquid Sliding Indicator Pill -->
      <div
        v-if="activeColIndex >= 0"
        class="absolute top-0 bottom-0 left-0 w-1/5 px-1 py-0.5 pointer-events-none transition-transform duration-300 ease-spring"
        :style="{ transform: `translate3d(${activeColIndex * 100}%, 0, 0)` }"
      >
        <div class="w-full h-full rounded-[17px]" :style="pillStyle" />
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

      <!-- Center Enlarged (54x54) Floating Create Button -->
      <div class="relative z-20 h-[48px] flex items-center justify-center">
        <button
          type="button"
          class="center-create-orb btn-rose pressable w-[54px] h-[54px] rounded-full text-white flex items-center justify-center absolute"
          style="top: -16.5px"
          aria-label="新建妆造行程"
          @click="goCreateOrder"
        >
          <img
            v-if="ui.isChristmas"
            src="/themes/christmas/santa-hat.png"
            alt=""
            class="pointer-events-none absolute -top-[19px] -right-[7px] w-[36px] h-[36px] object-contain drop-shadow-[0_2px_4px_rgba(140,30,50,0.28)]"
          />
          <img
            v-else-if="ui.isCny"
            src="/themes/cny/tabbar-mascot.png"
            alt=""
            class="cny-tabbar-mascot pointer-events-none absolute -top-[23px] -right-[9px] w-[40px] h-[34px] object-contain drop-shadow-[0_3px_6px_rgba(104,8,12,0.48)]"
          />
          <img
            v-else-if="ui.isSakura"
            src="/themes/sakura/tabbar-mascot.png"
            alt=""
            class="cny-tabbar-mascot pointer-events-none absolute -top-[24px] -right-[9px] w-[38px] h-[38px] object-contain drop-shadow-[0_3px_6px_rgba(196,82,118,0.34)]"
          />
          <img
            v-else-if="ui.isStarlight"
            src="/themes/starlight/tabbar-mascot.png"
            alt=""
            class="cny-tabbar-mascot pointer-events-none absolute -top-[23px] -right-[9px] w-[38px] h-[38px] object-contain drop-shadow-[0_3px_8px_rgba(124,140,255,0.52)]"
          />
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
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUiStore } from '@/stores/ui';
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
  background: v-bind(surfaceFill);
  border-top: 1px solid v-bind(borderStroke);
  border-top-left-radius: 26px;
  border-top-right-radius: 26px;
  padding-bottom: max(8px, calc(env(safe-area-inset-bottom, 0px) * 0.55));
  z-index: 30;
  box-shadow: 0 -8px 24px -10px rgba(24, 24, 27, 0.08);
}

.tabbar-monolith.theme-sakura {
  box-shadow: 0 -8px 24px -10px rgba(208, 92, 126, 0.16);
}
.tabbar-monolith.theme-starlight .center-create-orb {
  border: 1.5px solid rgba(232, 202, 140, 0.72);
  box-shadow: 0 8px 22px -4px rgba(102, 120, 245, 0.52);
}

.tabbar-monolith.theme-cny {
  box-shadow: 0 -10px 26px -10px rgba(108, 6, 10, 0.42);
}

.tabbar-monolith.theme-cny .center-create-orb {
  border: 2px solid #F6D27F;
  box-shadow: 0 0 0 2.5px #C21216, 0 8px 22px -4px rgba(132, 8, 12, 0.56);
}

.tabbar-monolith.is-dark-surface {
  box-shadow: 0 -10px 28px -8px rgba(0, 0, 0, 0.55);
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

.cny-tabbar-mascot {
  transform-origin: 50% 88%;
  animation: cnyMascotBob 3.2s ease-in-out infinite;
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
  .cny-tabbar-mascot {
    animation: none;
    transform: rotate(8deg);
  }
}
</style>
