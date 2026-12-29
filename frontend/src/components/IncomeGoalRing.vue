<template>
  <div
    class="income-goal-strip mt-3.5 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer pressable transition-all"
    :style="stripStyle"
    @click="openEditor"
  >
    <div class="flex items-center gap-3 min-w-0">
      <!-- Luminous Circular SVG Goal Ring -->
      <div class="relative w-[44px] h-[44px] shrink-0">
        <svg viewBox="0 0 48 48" class="w-full h-full -rotate-90">
          <circle
            cx="24"
            cy="24"
            r="19"
            fill="none"
            :stroke="trackColor"
            stroke-width="4.2"
          />
          <circle
            cx="24"
            cy="24"
            r="19"
            fill="none"
            :stroke="ringColor"
            stroke-width="4.2"
            stroke-linecap="round"
            :stroke-dasharray="CIRC"
            :stroke-dashoffset="dashOffset"
            class="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <span
          class="absolute inset-0 flex items-center justify-center text-[10.5px] font-bold tabular-nums"
          :style="{ color: ringTextColor }"
        >
          {{ ui.privacyMode ? '**' : `${Math.min(999, Math.round(pct * 100))}%` }}
        </span>
      </div>

      <div class="min-w-0">
        <div class="text-[11.5px] font-semibold text-ink flex items-center gap-1.5">
          <span>{{ periodLabel }}收入目标星环</span>
          <span
            v-if="pct >= 1"
            class="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-amber-400/20 text-amber-600"
          >
            🎉 已达成
          </span>
        </div>
        <div class="text-[11px] text-ink-muted tabular-nums mt-0.5 truncate">
          <template v-if="ui.privacyMode">目标已隐私保护 · 轻点调整</template>
          <template v-else-if="pct >= 1">
            超额 +¥{{ Math.round(currentAmount - targetGoal).toLocaleString('zh-CN') }} · 目标 ¥{{ targetGoal.toLocaleString('zh-CN') }}
          </template>
          <template v-else>
            距目标 ¥{{ targetGoal.toLocaleString('zh-CN') }} 还差 ¥{{ Math.max(0, Math.round(targetGoal - currentAmount)).toLocaleString('zh-CN') }}
          </template>
        </div>
      </div>
    </div>

    <span class="shrink-0 whitespace-nowrap text-[10.5px] font-medium text-brand-deep px-2 py-0.5 rounded-full bg-brand-soft/80">
      设目标
    </span>
  </div>

  <!-- Inline Goal Setter Popup -->
  <van-popup
    v-model:show="showEditor"
    position="bottom"
    round
    teleport="body"
    :style="{ maxWidth: '480px', left: '0', right: '0', margin: '0 auto' }"
  >
    <div class="p-5 pb-7 bg-surface text-ink space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h4 class="text-[15.5px] font-semibold text-ink">🎯 设定月度收入小目标</h4>
          <p class="text-[11px] text-ink-muted mt-0.5">年度模式下将自动按 ×12 换算年度目标星环</p>
        </div>
        <button
          type="button"
          class="w-7 h-7 rounded-full bg-brand-soft text-ink-secondary flex items-center justify-center"
          @click="showEditor = false"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="grid grid-cols-4 gap-2">
        <button
          v-for="preset in [8000, 15000, 25000, 50000]"
          :key="preset"
          type="button"
          class="py-2 rounded-xl text-[12px] font-semibold tabular-nums border pressable"
          :class="
            Number(draftGoal) === preset
              ? 'bg-brand text-white border-brand'
              : 'bg-brand-soft/50 text-ink border-brand/15'
          "
          @click="draftGoal = String(preset)"
        >
          ¥{{ (preset / 1000).toFixed(0) }}k
        </button>
      </div>

      <div class="flex items-center gap-2 rounded-xl px-3.5 h-11 bg-brand-soft/45 border border-brand/15">
        <span class="text-[15px] font-semibold text-ink-secondary">¥</span>
        <input
          v-model="draftGoal"
          type="number"
          inputmode="numeric"
          min="1000"
          step="500"
          placeholder="输入月度目标金额"
          class="flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none tabular-nums"
        />
      </div>

      <button
        type="button"
        class="w-full btn-unified btn-rose text-[14px] !h-[42px]"
        @click="saveGoal"
      >
        保存目标星环
      </button>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { showToast } from 'vant';
import { X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';
import { triggerMicroCelebration } from '@/utils/celebration';

const props = defineProps<{
  currentAmount: number;
  isAnnual?: boolean;
}>();

const ui = useUiStore();
const CIRC = 2 * Math.PI * 19;

const showEditor = ref(false);
const draftGoal = ref(String(ui.monthlyRevenueGoal));

const targetGoal = computed(() =>
  props.isAnnual ? ui.monthlyRevenueGoal * 12 : ui.monthlyRevenueGoal
);
const periodLabel = computed(() => (props.isAnnual ? '年度' : '本月'));

const pct = computed(() => {
  if (targetGoal.value <= 0) return 0;
  return Math.max(0, props.currentAmount / targetGoal.value);
});

const dashOffset = computed(() => CIRC * (1 - Math.min(1, pct.value)));

const trackColor = computed(() =>
  ui.isDarkSurface ? 'rgba(255, 255, 255, 0.12)' : 'rgba(24, 24, 27, 0.09)'
);

const ringColor = computed(() => {
  if (pct.value >= 1) return '#EAB552';
  if (ui.isStarlight) return '#8B9BFF';
  if (ui.isSakura) return '#E06288';
  if (ui.isCny) return '#D42222';
  if (ui.isChristmas) return '#EBBF7C';
  return 'rgb(var(--c-brand))';
});

const ringTextColor = computed(() => (ui.isDarkSurface ? '#F2F4FC' : 'rgb(var(--c-ink))'));

const stripStyle = computed(() => {
  if (ui.isStarlight) {
    return {
      background: 'rgba(13, 20, 44, 0.62)',
      border: '1px solid rgba(164, 180, 248, 0.24)',
    };
  }
  if (ui.isCny) {
    return {
      background: 'rgba(255, 249, 238, 0.85)',
      border: '1px solid rgba(234, 181, 82, 0.45)',
    };
  }
  if (ui.isDarkSurface) {
    return {
      background: 'rgba(255, 255, 255, 0.06)',
      border: '1px solid rgba(255, 255, 255, 0.12)',
    };
  }
  return {
    background: 'rgba(255, 255, 255, 0.72)',
    border: '1px solid rgb(var(--c-brand) / 0.14)',
  };
});

function openEditor() {
  draftGoal.value = String(ui.monthlyRevenueGoal);
  showEditor.value = true;
}

function saveGoal() {
  const num = Number(draftGoal.value);
  if (!Number.isFinite(num) || num < 1000) {
    showToast('请输入不低于 1,000 的目标金额');
    return;
  }
  ui.setMonthlyRevenueGoal(num);
  showEditor.value = false;
  triggerMicroCelebration({ theme: ui.activeTheme, count: 18 });
  showToast(`已更新月度目标为 ¥${Math.round(num).toLocaleString('zh-CN')} 🎯`);
}
</script>
