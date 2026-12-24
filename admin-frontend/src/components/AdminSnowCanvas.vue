<template>
  <canvas
    v-if="adminTheme.isChristmas && adminTheme.snowEnabled"
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-[5] w-full h-full"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useAdminThemeStore } from '@/stores/adminTheme';

const adminTheme = useAdminThemeStore();
const canvasRef = ref<HTMLCanvasElement | null>(null);
let rafId: number | null = null;
let stopResize: (() => void) | null = null;

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  gold: boolean;
}

function stopSnow() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (stopResize) {
    stopResize();
    stopResize = null;
  }
}

function startSnow() {
  stopSnow();
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = window.innerWidth;
  let h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });
  stopResize = () => window.removeEventListener('resize', resize);

  const count = Math.min(48, Math.max(26, Math.floor(w / 32)));
  const flakes: Flake[] = Array.from({ length: count }, (_, idx) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.1 + Math.random() * 2.1,
    vy: 0.28 + Math.random() * 0.55,
    vx: (Math.random() - 0.5) * 0.24,
    alpha: 0.22 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
    gold: idx % 5 === 0,
  }));

  let t = 0;
  const tick = () => {
    if (document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    t += 0.014;
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(t + f.phase) * 0.26;
      if (f.y > h + 8) {
        f.y = -8;
        f.x = Math.random() * w;
      }
      if (f.x < -8) f.x = w + 8;
      if (f.x > w + 8) f.x = -8;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.gold
        ? `rgba(235, 191, 124, ${(f.alpha * 0.85).toFixed(2)})`
        : `rgba(245, 240, 234, ${f.alpha.toFixed(2)})`;
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

watch(
  () => [adminTheme.isChristmas, adminTheme.snowEnabled],
  async ([isXmas, snow]) => {
    if (isXmas && snow) {
      await nextTick();
      startSnow();
    } else {
      stopSnow();
    }
  },
  { immediate: true }
);

onMounted(() => {
  if (adminTheme.isChristmas && adminTheme.snowEnabled) {
    startSnow();
  }
});

onBeforeUnmount(stopSnow);
</script>
