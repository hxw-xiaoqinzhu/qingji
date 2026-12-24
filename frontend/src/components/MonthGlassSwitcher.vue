<template>
  <div
    class="inline-flex items-center gap-1.5 select-none"
    :class="{
      'is-dark': ui.isDark,
      'is-mint': ui.isMint,
      'is-christmas': ui.isChristmas,
    }"
  >
    <!-- iOS 27 Liquid Glass Month Stepper with Vertical Odometer Rolling Digits -->
    <div class="ios27-month-track p-[2px] rounded-full inline-flex items-center">
      <!-- Previous Month / Year -->
      <button
        type="button"
        class="ios27-month-btn"
        :aria-label="yearOnly ? '上一年' : '上个月'"
        @click="step(-1)"
      >
        <svg viewBox="0 0 24 24" class="w-[16px] h-[16px]" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14.5 6.5 9 12l5.5 5.5" />
        </svg>
      </button>

      <!-- Year-Only Odometer (Same 20px bold size as Month) -->
      <div
        v-if="yearOnly"
        class="px-2.5 min-w-[92px] flex items-end justify-center whitespace-nowrap tabular-nums"
      >
        <div class="month-main-num inline-flex items-center text-[20px] font-bold text-[#3D3236] tracking-tight leading-none">
          <span
            v-for="(digit, idx) in yearDigits"
            :key="'yo-' + idx"
            class="digit-window h-[22px]"
          >
            <span
              class="digit-strip"
              :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }"
            >
              <span v-for="n in 10" :key="n" class="h-[22px] leading-[22px] flex items-center justify-center">
                {{ n - 1 }}
              </span>
            </span>
          </span>
        </div>
        <span class="month-unit text-[12px] font-semibold text-[#5E4D53] ml-0.5 mb-[2.5px] leading-none">年</span>
      </div>

      <!-- Odometer Rolling Digits: Large Month + Small Year -->
      <div v-else class="px-2.5 min-w-[92px] flex items-end justify-center whitespace-nowrap tabular-nums">
        <!-- Month Vertical Roller (Leading zero smoothly collapses for months 1-9) -->
        <div class="month-main-num inline-flex items-center text-[20px] font-bold text-[#3D3236] tracking-tight leading-none">
          <span
            v-for="(digit, idx) in monthDigits"
            :key="'m-' + idx"
            class="digit-window h-[22px]"
            :class="idx === 0 && digit === 0 ? 'digit-zero-collapsed' : 'digit-visible'"
          >
            <span
              class="digit-strip"
              :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }"
            >
              <span v-for="n in 10" :key="n" class="h-[22px] leading-[22px] flex items-center justify-center">
                {{ n - 1 }}
              </span>
            </span>
          </span>
        </div>

        <span class="month-unit text-[12px] font-semibold text-[#5E4D53] ml-0.5 mb-[2.5px] leading-none">月</span>

        <!-- Year 4-Digit Vertical Roller -->
        <div class="month-year-num inline-flex items-center text-[11px] font-medium text-[#B89AA5] ml-1.5 mb-[2px] leading-none">
          <span
            v-for="(digit, idx) in yearDigits"
            :key="'y-' + idx"
            class="digit-window h-[14px]"
          >
            <span
              class="digit-strip"
              :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }"
            >
              <span v-for="n in 10" :key="n" class="h-[14px] leading-[14px] flex items-center justify-center">
                {{ n - 1 }}
              </span>
            </span>
          </span>
        </div>
      </div>

      <!-- Next Month / Year -->
      <button
        type="button"
        class="ios27-month-btn"
        :aria-label="yearOnly ? '下一年' : '下个月'"
        @click="step(1)"
      >
        <svg viewBox="0 0 24 24" class="w-[16px] h-[16px]" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9.5 6.5 15 12l-5.5 5.5" />
        </svg>
      </button>
    </div>

    <!-- Clean 34x34px White "今" Reset Button -->
    <button
      v-if="showReset"
      type="button"
      class="ios27-icon-btn is-active text-[12px] font-bold spring-pop"
      :aria-label="yearOnly ? '回到今年' : '回到当月'"
      @click="emit('reset')"
    >
      今
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import dayjs from 'dayjs';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

const props = defineProps<{
  year: number;
  month: number;
  showReset?: boolean;
  yearOnly?: boolean;
}>();

const emit = defineEmits<{
  (e: 'change', payload: { year: number; month: number; delta: number }): void;
  (e: 'reset'): void;
}>();

const monthDigits = computed(() =>
  String(props.month)
    .padStart(2, '0')
    .split('')
    .map((c) => Number(c))
);

const yearDigits = computed(() =>
  String(props.year)
    .padStart(4, '0')
    .split('')
    .map((c) => Number(c))
);

function step(delta: number) {
  if (props.yearOnly) {
    emit('change', { year: props.year + delta, month: props.month, delta });
    return;
  }
  const next = dayjs(`${props.year}-${String(props.month).padStart(2, '0')}-01`).add(delta, 'month');
  emit('change', { year: next.year(), month: next.month() + 1, delta });
}
</script>

<style scoped>
.ios27-month-track {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.94) 0%,
    rgba(246, 247, 250, 0.88) 100%
  );
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  border: 1px solid rgba(24, 24, 27, 0.08);
  box-shadow:
    0 4px 12px -4px rgba(24, 24, 27, 0.08),
    inset 0 1px 1px rgba(255, 255, 255, 0.98);
}

.ios27-month-btn {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  background: #FFFFFF;
  color: #18181B;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid rgba(24, 24, 27, 0.07);
  box-shadow: 0 2px 6px rgba(24, 24, 27, 0.06);
  transition: transform 150ms cubic-bezier(0.32, 0.72, 0, 1), color 150ms ease;
}
.ios27-month-btn:active {
  transform: scale(0.89);
  color: #52525B;
}
.month-main-num {
  color: #18181B;
}
.month-unit {
  color: #52525B;
}
.month-year-num {
  color: #9CA3AF;
}

/* Tender Mint Theme */
.is-mint .ios27-month-track {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(235, 248, 240, 0.82) 100%);
  border: 1px solid rgba(78, 179, 124, 0.22);
  box-shadow: 0 4px 14px -4px rgba(58, 148, 100, 0.12);
}
.is-mint .ios27-month-btn {
  background: #FFFFFF;
  color: #1E3328;
  border-color: rgba(78, 179, 124, 0.18);
}
.is-mint .month-main-num {
  color: #1E3328;
}
.is-mint .month-unit {
  color: #2F885A;
}
.is-mint .month-year-num {
  color: #7BA08C;
}

/* Obsidian Dark Theme */
.is-dark .ios27-month-track {
  background: linear-gradient(180deg, rgba(26, 29, 39, 0.92) 0%, rgba(19, 21, 29, 0.9) 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 6px 16px -4px rgba(0, 0, 0, 0.45);
}
.is-dark .ios27-month-btn {
  background: rgba(36, 40, 52, 0.96);
  color: #F4F4F7;
  border-color: rgba(255, 255, 255, 0.12);
}
.is-dark .month-main-num {
  color: #F4F4F7;
}
.is-dark .month-unit {
  color: #D4D7E2;
}
.is-dark .month-year-num {
  color: #8E94A8;
}

.digit-window {
  display: inline-block;
  overflow: hidden;
  position: relative;
  transition: max-width 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease;
}

.digit-visible {
  max-width: 14px;
  opacity: 1;
}

.digit-zero-collapsed {
  max-width: 0px;
  opacity: 0;
}

.digit-strip {
  display: flex;
  flex-direction: column;
  will-change: transform;
  transition: transform 440ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* Soft-Dark Midnight Christmas Adaptation */
.is-christmas .ios27-month-track {
  background: linear-gradient(180deg, rgba(33, 39, 55, 0.9) 0%, rgba(23, 28, 41, 0.88) 100%);
  border: 1px solid rgba(235, 191, 124, 0.24);
  box-shadow:
    0 6px 16px -4px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 240, 212, 0.1);
}
.is-christmas .ios27-month-btn {
  background: linear-gradient(180deg, rgba(46, 54, 74, 0.96) 0%, rgba(32, 38, 54, 0.94) 100%);
  color: #F5EFE8;
  border: 1px solid rgba(235, 191, 124, 0.26);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}
.is-christmas .ios27-month-btn:active {
  color: #F0C686;
}
.is-christmas .month-main-num {
  color: #F5EFE8;
}
.is-christmas .month-unit {
  color: #EBBF7C;
}
.is-christmas .month-year-num {
  color: #9DA6BC;
}
</style>
