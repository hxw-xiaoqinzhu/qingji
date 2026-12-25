<template>
  <div
    class="ambient-silk-stage"
    :class="[`theme-${ui.activeTheme}`, { 'is-paused': paused, 'is-dark-surface': ui.isDarkSurface }]"
    aria-hidden="true"
  >
    <!-- Static Multi-Layered Aurora Base (Zero per-frame GPU cost) -->
    <div class="silk-static-base" />

    <!-- Only 2 Lightweight Pure-Translate3d Ambient Clouds -->
    <span class="silk-cloud cloud-rose" />
    <span class="silk-cloud cloud-apricot" />

    <!-- All 6 Light-Surface Themes: 4 Crisp Lightweight Glass Bubbles -->
    <template v-if="!ui.isDarkSurface">
      <span class="silk-bubble b1" />
      <span class="silk-bubble b2" />
      <span class="silk-bubble b3" />
      <span class="silk-bubble b4" />
    </template>

    <!-- Soft-Dark Midnight Christmas Theme: Snowy Village Horizon + Glowing Lantern + 60fps Snowfall -->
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
        ref="particleCanvas"
        class="xmas-snow-canvas"
      />
    </template>

    <!-- Imperial Chinese New Year Theme: Courtyard Lantern Horizon + Swaying Palace Lantern + 60fps Gold-Foil & Plum Petals -->
    <template v-else-if="ui.isCny">
      <img
        src="/themes/cny/night-courtyard-banner.jpg"
        alt=""
        class="cny-night-horizon"
      />
      <img
        src="/themes/cny/palace-lantern.png"
        alt=""
        class="xmas-night-lantern cny-palace-lantern"
      />
      <canvas
        v-if="ui.snowEnabled"
        ref="particleCanvas"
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
const particleCanvas = ref<HTMLCanvasElement | null>(null);

let rafId: number | null = null;

interface Particle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  rot: number;
  vrot: number;
  alpha: number;
  kind: number;
}

function stopParticles() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startParticles() {
  stopParticles();
  const mode = ui.isChristmas ? 'christmas' : ui.isCny ? 'cny' : null;
  if (!mode || !ui.snowEnabled || paused.value) return;
  const canvas = particleCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = canvas.clientWidth || window.innerWidth;
  let H = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = mode === 'cny' ? 28 : 30;
  const items: Particle[] = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 1.8 + Math.random() * 3.4,
    vy: 0.34 + Math.random() * 0.62,
    vx: (Math.random() - 0.5) * 0.28,
    phase: Math.random() * Math.PI * 2,
    sway: 0.25 + Math.random() * 0.55,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.03,
    alpha: 0.38 + Math.random() * 0.48,
    kind: i % 6,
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

  function drawPlumPetal(x: number, y: number, r: number, rot: number, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(226, 76, 84, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGoldFoil(x: number, y: number, r: number, rot: number, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(246, 212, 136, ${alpha * 0.9})`;
    ctx.fillRect(-r * 0.9, -r * 0.55, r * 1.8, r * 1.1);
    ctx.restore();
  }

  function tick() {
    const activeMode = ui.isChristmas ? 'christmas' : ui.isCny ? 'cny' : null;
    if (!ctx || !canvas || paused.value || !activeMode || !ui.snowEnabled) {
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
    for (const f of items) {
      f.phase += 0.018;
      f.rot += f.vrot;
      f.x += f.vx + Math.sin(f.phase) * f.sway;
      f.y += f.vy;
      if (f.y > H + 12) {
        f.y = -10;
        f.x = Math.random() * W;
      }
      if (f.x < -12) f.x = W + 10;
      if (f.x > W + 12) f.x = -10;

      if (activeMode === 'cny') {
        if (f.kind === 0 || f.kind === 1) {
          drawPlumPetal(f.x, f.y, f.r, f.rot, f.alpha);
        } else if (f.kind === 2 || f.kind === 3) {
          drawGoldFoil(f.x, f.y, f.r * 0.85, f.rot, f.alpha);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 224, 148, ${f.alpha * 0.88})`;
          ctx.fill();
        }
      } else {
        if (f.kind === 0) {
          drawCrystal(f.x, f.y, f.r, f.alpha);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle =
            f.kind === 1
              ? `rgba(226, 184, 122, ${f.alpha * 0.85})`
              : `rgba(255, 255, 255, ${f.alpha})`;
          ctx.fill();
        }
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);
}

function onVisibilityChange() {
  paused.value = document.visibilityState === 'hidden';
  if (paused.value) {
    stopParticles();
  } else {
    nextTick(startParticles);
  }
}

watch(
  () => [ui.activeTheme, ui.snowEnabled] as const,
  ([theme, snow]) => {
    if ((theme === 'christmas' || theme === 'cny') && snow && !paused.value) {
      nextTick(startParticles);
    } else {
      stopParticles();
    }
  },
  { immediate: true }
);

onMounted(() => {
  paused.value = document.visibilityState === 'hidden';
  document.addEventListener('visibilitychange', onVisibilityChange);
  nextTick(startParticles);
});

onBeforeUnmount(() => {
  stopParticles();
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

/* 1. ☀️ Minimal Porcelain White (Default) */
.silk-static-base {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(226, 229, 238, 0.45) 0%, rgba(226, 229, 238, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(236, 238, 244, 0.48) 0%, rgba(236, 238, 244, 0) 70%),
    linear-gradient(180deg, #F7F7F9 0%, #FAFAFC 50%, #F4F5F8 100%);
}

/* 2. 🌿 Fresh Tender-Mint */
.theme-mint .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(162, 226, 188, 0.36) 0%, rgba(162, 226, 188, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(202, 240, 198, 0.36) 0%, rgba(202, 240, 198, 0) 70%),
    linear-gradient(180deg, #F3FAF5 0%, #F8FCF9 48%, #EEF8F1 100%);
}

/* 3. ☕ Creamy Oatmeal Latte */
.theme-oatmeal .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(226, 206, 182, 0.36) 0%, rgba(226, 206, 182, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(236, 218, 194, 0.34) 0%, rgba(236, 218, 194, 0) 70%),
    linear-gradient(180deg, #F8F4EE 0%, #FCF9F5 48%, #F3ECE2 100%);
}

/* 4. 🌊 Sea-Salt Mist Blue */
.theme-ocean .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(176, 212, 242, 0.38) 0%, rgba(176, 212, 242, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(198, 224, 246, 0.36) 0%, rgba(198, 224, 246, 0) 70%),
    linear-gradient(180deg, #F2F7FC 0%, #F7FBFE 48%, #EBF3FA 100%);
}

/* 5. 🪻 Smoky Muted Lavender */
.theme-lavender .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(206, 194, 236, 0.36) 0%, rgba(206, 194, 236, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(220, 210, 244, 0.34) 0%, rgba(220, 210, 244, 0) 70%),
    linear-gradient(180deg, #F6F4FB 0%, #FAF8FD 48%, #EFEBF8 100%);
}

/* 6. 🧈 Butter Cream Yellow */
.theme-butter .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 15% 18%, rgba(246, 224, 162, 0.38) 0%, rgba(246, 224, 162, 0) 70%),
    radial-gradient(ellipse 75% 42% at 88% 26%, rgba(250, 234, 184, 0.36) 0%, rgba(250, 234, 184, 0) 70%),
    linear-gradient(180deg, #FBF9F0 0%, #FDFCF6 48%, #F6F0DC 100%);
}

/* 7. 🌙 Obsidian Dark */
.theme-dark .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 16% 16%, rgba(72, 78, 102, 0.22) 0%, rgba(72, 78, 102, 0) 70%),
    radial-gradient(ellipse 75% 42% at 86% 24%, rgba(56, 62, 82, 0.20) 0%, rgba(56, 62, 82, 0) 70%),
    linear-gradient(180deg, #0B0C10 0%, #0E1016 52%, #090A0E 100%);
}

/* 8. 🌲 Deep Pine Velvet */
.theme-forest .silk-static-base {
  background:
    radial-gradient(ellipse 80% 45% at 14% 16%, rgba(56, 118, 88, 0.22) 0%, rgba(56, 118, 88, 0) 70%),
    radial-gradient(ellipse 75% 42% at 86% 24%, rgba(210, 180, 122, 0.14) 0%, rgba(210, 180, 122, 0) 70%),
    linear-gradient(180deg, #0E1613 0%, #121D18 52%, #0B120F 100%);
}

/* 9. 🎄 Midnight Christmas */
.theme-christmas .silk-static-base {
  background:
    radial-gradient(ellipse 84% 46% at 14% 16%, rgba(196, 68, 92, 0.18) 0%, rgba(196, 68, 92, 0) 70%),
    radial-gradient(ellipse 78% 44% at 86% 24%, rgba(235, 188, 114, 0.16) 0%, rgba(235, 188, 114, 0) 70%),
    radial-gradient(ellipse 74% 46% at 20% 78%, rgba(72, 128, 98, 0.15) 0%, rgba(72, 128, 98, 0) 70%),
    linear-gradient(180deg, #151923 0%, #171C28 50%, #121620 100%);
}

/* 10. 🧧 Imperial Chinese New Year */
.theme-cny .silk-static-base {
  background:
    radial-gradient(ellipse 84% 46% at 14% 16%, rgba(212, 54, 58, 0.24) 0%, rgba(212, 54, 58, 0) 70%),
    radial-gradient(ellipse 78% 44% at 86% 24%, rgba(242, 201, 125, 0.18) 0%, rgba(242, 201, 125, 0) 70%),
    radial-gradient(ellipse 74% 46% at 20% 78%, rgba(146, 32, 40, 0.18) 0%, rgba(146, 32, 40, 0) 70%),
    linear-gradient(180deg, #1A1113 0%, #211317 50%, #150D0F 100%);
}

.silk-top-veil {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 82px;
  background: linear-gradient(180deg, var(--c-page-bg) 0%, rgb(var(--c-canvas) / 0.82) 32%, rgb(var(--c-canvas) / 0) 100%);
  pointer-events: none;
}

.is-dark-surface .silk-top-veil {
  height: 60px;
}

.xmas-night-horizon,
.cny-night-horizon {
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
.cny-night-horizon {
  opacity: 0.48;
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
.cny-palace-lantern {
  width: 54px;
  opacity: 0.52;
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
    rgb(var(--c-brand) / 0.14) 0%,
    rgb(var(--c-brand) / 0.05) 50%,
    rgb(var(--c-brand) / 0) 74%
  );
  animation: cloudDriftA 22s ease-in-out infinite alternate;
}

.cloud-apricot {
  width: 280px;
  height: 210px;
  bottom: 6%;
  right: -60px;
  background: radial-gradient(
    ellipse at center,
    rgb(var(--c-champagne) / 0.14) 0%,
    rgb(var(--c-champagne) / 0.05) 50%,
    rgb(var(--c-champagne) / 0) 74%
  );
  animation: cloudDriftB 26s ease-in-out infinite alternate;
}

.silk-bubble {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.80);
  background: radial-gradient(
    circle at 32% 30%,
    rgba(255, 255, 255, 0.90) 0%,
    rgb(var(--c-brand-light) / 0.34) 58%,
    rgb(var(--c-brand-light) / 0.06) 100%
  );
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.b1 {
  width: 64px;
  height: 64px;
  top: 10%;
  right: 8%;
  animation: bubbleFloatA 16s ease-in-out infinite alternate;
}
.b2 {
  width: 42px;
  height: 42px;
  top: 28%;
  left: 6%;
  opacity: 0.78;
  animation: bubbleFloatB 14s ease-in-out infinite alternate;
}
.b3 {
  width: 52px;
  height: 52px;
  bottom: 18%;
  right: 12%;
  opacity: 0.65;
  animation: bubbleFloatA 18s ease-in-out 1.4s infinite alternate;
}
.b4 {
  width: 34px;
  height: 34px;
  bottom: 28%;
  left: 14%;
  opacity: 0.72;
  animation: bubbleFloatB 15s ease-in-out 0.8s infinite alternate;
}

@keyframes cloudDriftA {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(26px, 16px, 0); }
}
@keyframes cloudDriftB {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-24px, -18px, 0); }
}
@keyframes bubbleFloatA {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(8px, -14px, 0); }
}
@keyframes bubbleFloatB {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-8px, -12px, 0); }
}
</style>
