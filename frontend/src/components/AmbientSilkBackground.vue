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

    <!-- Warm Peach-Blush Persimmon Theme: Botanical Persimmon Branch + Red Chinese Knot + Lower Blossoms + Gentle Petals -->
    <template v-if="ui.isPersimmon">
      <img
        src="/themes/persimmon/persimmon-top.png"
        alt=""
        class="persimmon-stage-top"
      />
      <img
        src="/themes/persimmon/blossom-left.png"
        alt=""
        class="persimmon-stage-blossom-l"
      />
      <img
        src="/themes/persimmon/blossom-right.png"
        alt=""
        class="persimmon-stage-blossom-r"
      />
      <canvas
        v-if="ui.snowEnabled"
        ref="particleCanvas"
        class="xmas-snow-canvas"
      />
    </template>

    <!-- All Other Light-Surface Themes: 4 Crisp Lightweight Glass Bubbles -->
    <template v-else-if="!ui.isDarkSurface">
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

    <!-- Imperial Chinese New Year Theme: Crimson Fireworks Sky + Layered Firecrackers, Red Lanterns, Auspicious Clouds + Live Sparks & Mini Fireworks -->
    <template v-else-if="ui.isCny">
      <img
        src="/themes/cny/fireworks-bg.jpg"
        alt=""
        class="cny-fireworks-sky"
      />
      <img
        src="/themes/cny/firecrackers.png"
        alt=""
        class="cny-stage-firecrackers"
      />
      <img
        src="/themes/cny/red-lanterns.png"
        alt=""
        class="cny-stage-lanterns"
      />
      <img
        src="/themes/cny/auspicious-clouds.png"
        alt=""
        class="cny-stage-clouds"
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

interface MiniFirework {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  sparks: number;
  hueGold: boolean;
}

function stopParticles() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startParticles() {
  stopParticles();
  const mode = ui.isChristmas ? 'christmas' : ui.isCny ? 'cny' : ui.isPersimmon ? 'persimmon' : null;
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

  const count = mode === 'persimmon' ? 16 : mode === 'cny' ? 28 : 30;
  const items: Particle[] = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 1.8 + Math.random() * 3.2,
    vy: 0.34 + Math.random() * 0.58,
    vx: (Math.random() - 0.5) * 0.28,
    phase: Math.random() * Math.PI * 2,
    sway: 0.25 + Math.random() * 0.52,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.03,
    alpha: 0.38 + Math.random() * 0.46,
    kind: i % 6,
  }));

  // 2 gentle slow-blooming miniature sky fireworks for CNY ambiance
  const bursts: MiniFirework[] =
    mode === 'cny'
      ? [
          {
            x: W * 0.22,
            y: H * 0.14,
            life: 25,
            maxLife: 135,
            radius: 34,
            sparks: 16,
            hueGold: true,
          },
          {
            x: W * 0.78,
            y: H * 0.22,
            life: 88,
            maxLife: 145,
            radius: 30,
            sparks: 14,
            hueGold: false,
          },
        ]
      : [];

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
    ctx.fillStyle = `rgba(235, 72, 78, ${alpha * 0.82})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.3, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGoldFoil(x: number, y: number, r: number, rot: number, alpha: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(250, 218, 138, ${alpha * 0.92})`;
    ctx.fillRect(-r * 0.9, -r * 0.55, r * 1.8, r * 1.1);
    ctx.restore();
  }

  function drawMiniFirework(b: MiniFirework) {
    if (!ctx) return;
    const p = b.life / b.maxLife;
    if (p > 0.78) return; // gentle pause before next bloom
    const t = p / 0.78;
    const ease = 1 - Math.pow(1 - t, 3);
    const fade = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75;
    const alpha = Math.max(0, fade * 0.58);
    if (alpha <= 0.01) return;

    const rOuter = b.radius * ease;
    const rInner = Math.max(0, b.radius * Math.max(0, ease - 0.34));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < b.sparks; i++) {
      const a = (i / b.sparks) * Math.PI * 2;
      const droop = t * t * 8;
      const x0 = b.x + Math.cos(a) * rInner;
      const y0 = b.y + Math.sin(a) * rInner + droop * 0.4;
      const x1 = b.x + Math.cos(a) * rOuter;
      const y1 = b.y + Math.sin(a) * rOuter + droop;
      ctx.strokeStyle = b.hueGold
        ? `rgba(255, 226, 146, ${alpha})`
        : `rgba(255, 136, 108, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 248, 220, ${alpha * 1.1})`;
      ctx.beginPath();
      ctx.arc(x1, y1, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function tick() {
    const activeMode = ui.isChristmas ? 'christmas' : ui.isCny ? 'cny' : ui.isPersimmon ? 'persimmon' : null;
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

    // Draw gentle CNY sky fireworks
    if (activeMode === 'cny') {
      for (const b of bursts) {
        b.life += 1;
        if (b.life >= b.maxLife) {
          b.life = 0;
          b.x = W * (0.14 + Math.random() * 0.72);
          b.y = H * (0.08 + Math.random() * 0.24);
          b.radius = 26 + Math.random() * 18;
          b.hueGold = Math.random() > 0.35;
        }
        drawMiniFirework(b);
      }
    }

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

      if (activeMode === 'persimmon') {
        if (f.kind % 2 === 0) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.fillStyle = `rgba(242, 134, 114, ${f.alpha * 0.52})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.r * 1.45, f.r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.65, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 248, 240, ${f.alpha * 0.72})`;
          ctx.fill();
        }
      } else if (activeMode === 'cny') {
        if (f.kind === 0 || f.kind === 1) {
          drawPlumPetal(f.x, f.y, f.r, f.rot, f.alpha);
        } else if (f.kind === 2 || f.kind === 3) {
          drawGoldFoil(f.x, f.y, f.r * 0.88, f.rot, f.alpha);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 226, 150, ${f.alpha * 0.88})`;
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
    if ((theme === 'christmas' || theme === 'cny' || theme === 'persimmon') && snow && !paused.value) {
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

.persimmon-stage-top,
.persimmon-stage-blossom-l,
.persimmon-stage-blossom-r,
.xmas-night-horizon,
.cny-fireworks-sky,
.cny-stage-clouds {
  animation: ambientArtReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes ambientArtReveal {
  0% { opacity: 0; }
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

/* 9. 🍊 Persimmon Peach-Blush Silk (柿柿如意) */
.theme-persimmon .silk-static-base {
  background:
    radial-gradient(ellipse 90% 42% at 82% 8%, rgba(246, 174, 156, 0.42) 0%, rgba(246, 174, 156, 0) 68%),
    radial-gradient(ellipse 78% 38% at 14% 22%, rgba(255, 232, 224, 0.56) 0%, rgba(255, 232, 224, 0) 68%),
    radial-gradient(ellipse 84% 40% at 50% 94%, rgba(245, 186, 170, 0.46) 0%, rgba(245, 186, 170, 0) 70%),
    linear-gradient(180deg, #FBD7CE 0%, #FCE6DF 34%, #FDEEE8 62%, #FCD8CE 100%);
}

.theme-persimmon .silk-top-veil {
  opacity: 0;
}

.persimmon-stage-top {
  position: absolute;
  top: max(0px, var(--safe-top, 0px));
  right: 0;
  width: 214px;
  height: auto;
  opacity: 0.94;
  pointer-events: none;
  z-index: 1;
}

.persimmon-stage-blossom-l {
  position: absolute;
  bottom: 52px;
  left: 0;
  width: 78px;
  height: auto;
  opacity: 0.92;
  pointer-events: none;
  z-index: 1;
}

.persimmon-stage-blossom-r {
  position: absolute;
  bottom: 52px;
  right: 0;
  width: 126px;
  height: auto;
  opacity: 0.92;
  pointer-events: none;
  z-index: 1;
}

/* 10. 🎄 Midnight Christmas */
.theme-christmas .silk-static-base {
  background:
    radial-gradient(ellipse 84% 46% at 14% 16%, rgba(196, 68, 92, 0.18) 0%, rgba(196, 68, 92, 0) 70%),
    radial-gradient(ellipse 78% 44% at 86% 24%, rgba(235, 188, 114, 0.16) 0%, rgba(235, 188, 114, 0) 70%),
    radial-gradient(ellipse 74% 46% at 20% 78%, rgba(72, 128, 98, 0.15) 0%, rgba(72, 128, 98, 0) 70%),
    linear-gradient(180deg, #151923 0%, #171C28 50%, #121620 100%);
}

/* 10. 🧧 Modern Neo-Chinese New Year (100% Continuous Seamless Imperial Crimson) */
.theme-cny .silk-static-base {
  background: linear-gradient(180deg, #4B070E 0%, #32070C 34%, #1E0509 70%, #160407 100%);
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
  height: 54px;
}

/* Zero dark stripe at top in CNY so fireworks breathe seamlessly into the status bar */
.theme-cny .silk-top-veil {
  opacity: 0;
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

/* Full 100%-viewport seamless continuous sky — ZERO horizontal cutoff seam anywhere! */
.cny-fireworks-sky {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  opacity: 0.78;
  pointer-events: none;
  z-index: 1;
}

.cny-stage-firecrackers {
  position: absolute;
  top: max(2px, var(--safe-top, 2px));
  left: -10px;
  width: 52px;
  height: auto;
  opacity: 0.46;
  pointer-events: none;
  z-index: 1;
  animation: ambientArtReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards, lanternSway 6.2s ease-in-out infinite alternate;
  transform-origin: top center;
}

.cny-stage-lanterns {
  position: absolute;
  top: max(0px, var(--safe-top, 0px));
  right: -6px;
  width: 96px;
  height: auto;
  opacity: 0.58;
  pointer-events: none;
  z-index: 1;
  animation: ambientArtReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards, lanternSway 5.4s ease-in-out 0.6s infinite alternate;
  transform-origin: top center;
}

.cny-stage-clouds {
  position: absolute;
  bottom: 62px;
  left: 50%;
  transform: translateX(-50%);
  width: 112%;
  max-width: none;
  height: auto;
  opacity: 0.30;
  pointer-events: none;
  z-index: 1;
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
  animation: ambientArtReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards, lanternSway 5.5s ease-in-out infinite alternate;
  transform-origin: top center;
}

@keyframes lanternSway {
  0% { transform: rotate(-2.8deg); }
  100% { transform: rotate(2.8deg); }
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
