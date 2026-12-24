<template>
  <div
    class="ambient-silk-stage"
    :class="{
      'is-paused': paused,
      'is-dark': ui.isDark,
      'is-mint': ui.isMint,
      'is-christmas': ui.isChristmas,
    }"
    aria-hidden="true"
  >
    <!-- Static Multi-Layered Aurora Base (Zero per-frame GPU cost) -->
    <div class="silk-static-base" />

    <!-- Only 2 Lightweight Pure-Translate3d Ambient Clouds -->
    <span class="silk-cloud cloud-rose" />
    <span class="silk-cloud cloud-apricot" />

    <!-- Light & Mint Themes: 4 Crisp Lightweight Glass Bubbles -->
    <template v-if="ui.isLight || ui.isMint">
      <span class="silk-bubble b1" />
      <span class="silk-bubble b2" />
      <span class="silk-bubble b3" />
      <span class="silk-bubble b4" />
    </template>

    <!-- Soft-Dark Midnight Christmas Theme: Dior Snowy Night Horizon + Glowing Lantern + 60fps Drifting Snowfall -->
    <template v-else-if="ui.isChristmas">
      <img
        src="/themes/christmas/night-village-banner.jpg"
        alt=""
        class="xmas-night-horizon"
      />
      <img
        src="/themes/christmas/night-lantern.png"
        alt=""
        class="xmas-night-lantern"
      />
      <canvas
        v-if="ui.snowEnabled"
        ref="snowCanvas"
        class="xmas-snow-canvas"
      />
    </template>

    <!-- Seamless Top Feather Veil: melts status bar organically into background with zero seam -->
    <div class="silk-top-veil" />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const paused = ref(false);
const snowCanvas = ref<HTMLCanvasElement | null>(null);

let rafId: number | null = null;

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
  gold: boolean;
  crystal: boolean;
}

function stopSnow() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startSnow() {
  stopSnow();
  if (!ui.isChristmas || !ui.snowEnabled || paused.value) return;
  const canvas = snowCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = canvas.clientWidth || window.innerWidth;
  let H = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const flakes: Flake[] = Array.from({ length: 30 }, (_, i) => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 1.8 + Math.random() * 3.4,
    vy: 0.35 + Math.random() * 0.65,
    vx: (Math.random() - 0.5) * 0.25,
    phase: Math.random() * Math.PI * 2,
    sway: 0.25 + Math.random() * 0.55,
    alpha: 0.38 + Math.random() * 0.48,
    gold: i % 5 === 0,
    crystal: i % 6 === 0,
  }));

  function drawCrystal(x: number, y: number, r: number, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  function tick() {
    if (!ctx || !canvas || paused.value || !ui.isChristmas || !ui.snowEnabled) {
      rafId = null;
      return;
    }
    if (canvas.clientWidth && Math.abs(canvas.clientWidth - W) > 4) {
      W = canvas.clientWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.phase += 0.018;
      f.x += f.vx + Math.sin(f.phase) * f.sway;
      f.y += f.vy;
      if (f.y > H + 12) {
        f.y = -10;
        f.x = Math.random() * W;
      }
      if (f.x < -12) f.x = W + 10;
      if (f.x > W + 12) f.x = -10;

      if (f.crystal) {
        drawCrystal(f.x, f.y, f.r, f.alpha);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold
          ? `rgba(226, 184, 122, ${f.alpha * 0.85})`
          : `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);
}

function onVisibilityChange() {
  paused.value = document.visibilityState === 'hidden';
  if (paused.value) {
    stopSnow();
  } else {
    nextTick(startSnow);
  }
}

watch(
  () => [ui.isChristmas, ui.snowEnabled] as const,
  ([isXmas, snow]) => {
    if (isXmas && snow && !paused.value) {
      nextTick(startSnow);
    } else {
      stopSnow();
    }
  },
  { immediate: true }
);

onMounted(() => {
  paused.value = document.visibilityState === 'hidden';
  document.addEventListener('visibilitychange', onVisibilityChange);
  nextTick(startSnow);
});

onBeforeUnmount(() => {
  stopSnow();
  document.removeEventListener('visibilitychange', onVisibilityChange);
});
</script>

<style scoped>
.ambient-silk-stage {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  contain: strict;
  isolation: isolate;
  transform: translateZ(0);
}

.ambient-silk-stage.is-paused * {
  animation-play-state: paused !important;
}

/* Minimal Porcelain White Base (Default Light Theme) */
.silk-static-base {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(226, 229, 238, 0.45) 0%, rgba(226, 229, 238, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(236, 238, 244, 0.48) 0%, rgba(236, 238, 244, 0) 70%),
    linear-gradient(180deg, #F7F7F9 0%, #FAFAFC 50%, #F4F5F8 100%);
}

/* Obsidian Dark Theme Base (#0B0C10) */
.ambient-silk-stage.is-dark .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 16% 16%, rgba(72, 78, 102, 0.22) 0%, rgba(72, 78, 102, 0) 70%),
    radial-gradient(ellipse 75% 42% at 86% 24%, rgba(56, 62, 82, 0.20) 0%, rgba(56, 62, 82, 0) 70%),
    linear-gradient(180deg, #0B0C10 0%, #0E1016 52%, #090A0E 100%);
}

/* Fresh Tender-Mint Botanical Theme Base (#F3FAF5) */
.ambient-silk-stage.is-mint .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(162, 226, 188, 0.36) 0%, rgba(162, 226, 188, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(202, 240, 198, 0.36) 0%, rgba(202, 240, 198, 0) 70%),
    radial-gradient(ellipse 70% 45% at 22% 76%, rgba(176, 232, 212, 0.26) 0%, rgba(176, 232, 212, 0) 70%),
    linear-gradient(180deg, #F3FAF5 0%, #F8FCF9 48%, #EEF8F1 100%);
}

/* Soft-Dark Midnight Christmas Starry Velvet Base (#151923) */
.ambient-silk-stage.is-christmas .silk-static-base {
  background:
    radial-gradient(ellipse 84% 46% at 14% 16%, rgba(196, 68, 92, 0.18) 0%, rgba(196, 68, 92, 0) 70%),
    radial-gradient(ellipse 78% 44% at 86% 24%, rgba(235, 188, 114, 0.16) 0%, rgba(235, 188, 114, 0) 70%),
    radial-gradient(ellipse 74% 46% at 20% 78%, rgba(72, 128, 98, 0.15) 0%, rgba(72, 128, 98, 0) 70%),
    linear-gradient(180deg, #151923 0%, #171C28 50%, #121620 100%);
}

.silk-top-veil {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 88px;
  background: linear-gradient(
    180deg,
    #F7F7F9 0%,
    rgba(247, 247, 249, 0.88) 28%,
    rgba(247, 247, 249, 0) 100%
  );
  pointer-events: none;
}

.ambient-silk-stage.is-dark .silk-top-veil {
  height: 64px;
  background: linear-gradient(
    180deg,
    #0B0C10 0%,
    rgba(11, 12, 16, 0.78) 38%,
    rgba(11, 12, 16, 0) 100%
  );
}

.ambient-silk-stage.is-mint .silk-top-veil {
  background: linear-gradient(
    180deg,
    #F3FAF5 0%,
    rgba(243, 250, 245, 0.88) 28%,
    rgba(243, 250, 245, 0) 100%
  );
}

.ambient-silk-stage.is-christmas .silk-top-veil {
  height: 58px;
  background: linear-gradient(
    180deg,
    #151923 0%,
    rgba(21, 25, 35, 0.72) 38%,
    rgba(21, 25, 35, 0) 100%
  );
}

.xmas-night-horizon {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 290px;
  object-fit: cover;
  object-position: center top;
  opacity: 0.44;
  pointer-events: none;
  z-index: 1;
  -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.55) 55%, transparent 100%);
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.55) 55%, transparent 100%);
}

.xmas-night-lantern {
  position: absolute;
  top: max(6px, var(--safe-top, 6px));
  right: 10px;
  width: 58px;
  height: auto;
  opacity: 0.42;
  pointer-events: none;
  z-index: 1;
  animation: lanternSway 5.5s ease-in-out infinite alternate;
  transform-origin: top center;
}

@keyframes lanternSway {
  0% { transform: rotate(-3deg); }
  100% { transform: rotate(3deg); }
}

.xmas-snow-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
}

.silk-cloud {
  position: absolute;
  border-radius: 50%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.cloud-rose {
  width: 300px;
  height: 220px;
  top: 24px;
  left: -60px;
  background: radial-gradient(
    ellipse at center,
    rgba(218, 222, 232, 0.35) 0%,
    rgba(228, 232, 240, 0.14) 48%,
    rgba(228, 232, 240, 0) 74%
  );
  animation: cloudDriftA 22s ease-in-out infinite alternate;
}

.ambient-silk-stage.is-dark .cloud-rose {
  background: radial-gradient(
    ellipse at center,
    rgba(92, 98, 124, 0.16) 0%,
    rgba(72, 78, 100, 0.08) 48%,
    rgba(72, 78, 100, 0) 74%
  );
}

.ambient-silk-stage.is-mint .cloud-rose {
  background: radial-gradient(
    ellipse at center,
    rgba(142, 222, 176, 0.36) 0%,
    rgba(182, 236, 204, 0.16) 48%,
    rgba(182, 236, 204, 0) 74%
  );
}

.ambient-silk-stage.is-christmas .cloud-rose {
  background: radial-gradient(
    ellipse at center,
    rgba(226, 134, 148, 0.24) 0%,
    rgba(244, 198, 178, 0.14) 48%,
    rgba(244, 198, 178, 0) 74%
  );
}

.cloud-apricot {
  width: 280px;
  height: 210px;
  bottom: 6%;
  right: -60px;
  background: radial-gradient(
    ellipse at center,
    rgba(222, 226, 236, 0.34) 0%,
    rgba(232, 235, 242, 0.14) 48%,
    rgba(232, 235, 242, 0) 74%
  );
  animation: cloudDriftB 26s ease-in-out infinite alternate;
}

.ambient-silk-stage.is-dark .cloud-apricot {
  background: radial-gradient(
    ellipse at center,
    rgba(80, 88, 112, 0.14) 0%,
    rgba(58, 64, 86, 0.06) 50%,
    rgba(58, 64, 86, 0) 74%
  );
}

.ambient-silk-stage.is-mint .cloud-apricot {
  background: radial-gradient(
    ellipse at center,
    rgba(188, 236, 186, 0.36) 0%,
    rgba(210, 244, 212, 0.16) 48%,
    rgba(210, 244, 212, 0) 74%
  );
}

.ambient-silk-stage.is-christmas .cloud-apricot {
  background: radial-gradient(
    ellipse at center,
    rgba(236, 198, 144, 0.30) 0%,
    rgba(136, 178, 154, 0.12) 52%,
    rgba(136, 178, 154, 0) 74%
  );
}

.silk-bubble {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  background: radial-gradient(
    circle at 32% 30%,
    rgba(255, 255, 255, 0.88) 0%,
    rgba(232, 235, 242, 0.34) 58%,
    rgba(220, 224, 234, 0.08) 100%
  );
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.ambient-silk-stage.is-mint .silk-bubble {
  border: 1px solid rgba(255, 255, 255, 0.78);
  background: radial-gradient(
    circle at 32% 30%,
    rgba(255, 255, 255, 0.9) 0%,
    rgba(184, 236, 204, 0.38) 58%,
    rgba(148, 222, 180, 0.08) 100%
  );
}

.silk-bubble.b1 {
  width: 56px;
  height: 56px;
  top: 13%;
  left: 10%;
  animation: bubbleFloatA 16s ease-in-out infinite alternate;
}
.silk-bubble.b2 {
  width: 36px;
  height: 36px;
  top: 22%;
  right: 14%;
  animation: bubbleFloatB 14s ease-in-out infinite alternate;
}
.silk-bubble.b3 {
  width: 64px;
  height: 64px;
  top: 46%;
  right: 8%;
  animation: bubbleFloatA 19s ease-in-out -5s infinite alternate;
}
.silk-bubble.b4 {
  width: 44px;
  height: 44px;
  bottom: 18%;
  left: 14%;
  animation: bubbleFloatB 17s ease-in-out -3s infinite alternate;
}

@keyframes cloudDriftA {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(90px, 65px, 0); }
}
@keyframes cloudDriftB {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-85px, -70px, 0); }
}
@keyframes bubbleFloatA {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(24px, -32px, 0); }
}
@keyframes bubbleFloatB {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-22px, 28px, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .silk-cloud,
  .silk-bubble {
    animation: none;
  }
}
</style>
