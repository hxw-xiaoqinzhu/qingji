<template>
  <div class="inline-flex items-center gap-1.5 select-none">
    <!-- Token-Driven Month Stepper with Vertical Odometer Rolling Digits -->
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

      <!-- Year-Only Odometer -->
      <div
        v-if="yearOnly"
        class="px-2.5 min-w-[92px] flex items-end justify-center whitespace-nowrap tabular-nums"
      >
        <div class="month-main-num inline-flex items-center text-[20px] font-bold tracking-tight leading-none">
          <span v-for="(digit, idx) in yearDigits" :key="'yo-' + idx" class="digit-window h-[22px]">
            <span class="digit-strip" :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }">
              <span v-for="n in 10" :key="n" class="h-[22px] leading-[22px] flex items-center justify-center">
                {{ n - 1 }}
              </span>
            </span>
          </span>
        </div>
        <span class="month-unit text-[12px] font-semibold ml-0.5 mb-[2.5px] leading-none">年</span>
      </div>

      <!-- Odometer Rolling Digits: Large Month + Small Year -->
      <div v-else class="px-2.5 min-w-[92px] flex items-end justify-center whitespace-nowrap tabular-nums">
        <div class="month-main-num inline-flex items-center text-[20px] font-bold tracking-tight leading-none">
          <span
            v-for="(digit, idx) in monthDigits"
            :key="'m-' + idx"
            class="digit-window h-[22px]"
            :class="idx === 0 && digit === 0 ? 'digit-zero-collapsed' : 'digit-visible'"
          >
            <span class="digit-strip" :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }">
              <span v-for="n in 10" :key="n" class="h-[22px] leading-[22px] flex items-center justify-center">
                {{ n - 1 }}
              </span>
            </span>
          </span>
        </div>

        <span class="month-unit text-[12px] font-semibold ml-0.5 mb-[2.5px] leading-none">月</span>

        <div class="month-year-num inline-flex items-center text-[11px] font-medium ml-1.5 mb-[2px] leading-none">
          <span v-for="(digit, idx) in yearDigits" :key="'y-' + idx" class="digit-window h-[14px]">
            <span class="digit-strip" :style="{ transform: `translate3d(0, -${digit * 10}%, 0)` }">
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

    <!-- Clean 34x34px "今" Reset Button -->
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
  background: var(--t-card-bg);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  border: 1px solid var(--t-icon-border);
  box-shadow: var(--t-icon-shadow);
}

.ios27-month-btn {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  background: var(--t-icon-bg);
  color: var(--t-icon-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid var(--t-icon-border);
  box-shadow: var(--t-icon-shadow);
  transition: transform 150ms cubic-bezier(0.32, 0.72, 0, 1), color 150ms ease;
}
.ios27-month-btn:active {
  transform: scale(0.89);
  color: var(--t-icon-active-color);
}
.month-main-num {
  color: rgb(var(--c-ink));
}
.month-unit {
  color: rgb(var(--c-brand-deep));
}
.month-year-num {
  color: rgb(var(--c-ink-muted));
}

.digit-window {
  display: inline-block;
  overflow: hidden;
  transition: width 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease;
}
.digit-visible {
  width: 0.62em;
  opacity: 1;
}
.digit-zero-collapsed {
  width: 0;
  opacity: 0;
}
.digit-strip {
  display: flex;
  flex-direction: column;
  transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
</style>
