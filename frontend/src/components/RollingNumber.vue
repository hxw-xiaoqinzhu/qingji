<template>
  <span class="tabular-nums">{{ formatted }}</span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    value: number;
    prefix?: string;
    suffix?: string;
    decimals?: number;
    duration?: number;
    masked?: boolean;
  }>(),
  {
    prefix: '',
    suffix: '',
    decimals: 0,
    duration: 620,
    masked: false,
  }
);

const displayVal = ref(Number.isFinite(props.value) ? props.value : 0);
let rafId: number | null = null;

function animateTo(nextVal: number) {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  const target = Number.isFinite(nextVal) ? nextVal : 0;
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced || props.duration <= 0) {
    displayVal.value = target;
    return;
  }

  const from = displayVal.value;
  if (Math.abs(target - from) < 0.01) {
    displayVal.value = target;
    return;
  }
  const start = performance.now();
  const dur = props.duration;

  function step(now: number) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3.2);
    displayVal.value = from + (target - from) * eased;
    if (t < 1) {
      rafId = requestAnimationFrame(step);
    } else {
      displayVal.value = target;
      rafId = null;
    }
  }
  rafId = requestAnimationFrame(step);
}

watch(
  () => props.value,
  (val) => animateTo(val),
  { immediate: true }
);

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
});

const formatted = computed(() => {
  if (props.masked) return `${props.prefix}****${props.suffix}`;
  const val = props.decimals > 0 ? Number(displayVal.value.toFixed(props.decimals)) : Math.round(displayVal.value);
  return `${props.prefix}${val.toLocaleString('zh-CN', {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  })}${props.suffix}`;
});
</script>
