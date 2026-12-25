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

    <!-- Festive Imperial Red Chinese New Year Theme: Top Plum/Nian/Lanterns Scene + Bottom Glowing 福 Lanterns & Golden Clouds + Multi-Size Bursting Fireworks -->
    <template v-else-if="ui.isCny">
      <img
        src="/themes/cny/stage-top.jpg"
        alt=""
        class="cny-stage-top-art"
      />
      <img
        src="/themes/cny/stage-bottom.png"
        alt=""
        class="cny-stage-bottom-art"
      />
      <canvas
        v-if="ui.snowEnabled"
        ref="particleCanvas"
        class="xmas-snow-canvas"
      />
    </template>

    <!-- All Other Daily Light-Surface Themes: 4 Crisp Lightweight Glass Bubbles -->
    <template v-else-if="!ui.isDarkSurface">
      <span class="silk-bubble b1" />
      <span class="silk-bubble b2" />
      <span class="silk-bubble b3" />
      <span class="silk-bubble b4" />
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
  tier: 'sm' | 'md' | 'lg';
  palette: 0 | 1 | 2;
  seed: number;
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

  const count = mode === 'persimmon' ? 16 : mode === 'cny' ? 18 : 30;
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

  function spawnFirework(tier: 'sm' | 'md' | 'lg', initialLife = 0): MiniFirework {
    // Spread bursts across top sky, side margins, and lower horizon around golden clouds
    const zone = Math.random();
    let x = W * (0.12 + Math.random() * 0.76);
    let y = H * (0.05 + Math.random() * 0.17);
    if (zone > 0.72) {
      // Lower horizon above tabbar clouds
      x = W * (0.14 + Math.random() * 0.72);
      y = H * (0.78 + Math.random() * 0.10);
    } else if (zone > 0.54) {
      // Left or right outer margin peeking beside cards
      x = Math.random() < 0.5 ? W * (0.04 + Math.random() * 0.10) : W * (0.86 + Math.random() * 0.10);
      y = H * (0.24 + Math.random() * 0.50);
    }
    const radius =
      tier === 'lg'
        ? 52 + Math.random() * 26
        : tier === 'md'
          ? 32 + Math.random() * 18
          : 16 + Math.random() * 12;
    const sparks = tier === 'lg' ? 22 : tier === 'md' ? 16 : 12;
    const maxLife = tier === 'lg' ? 148 + Math.round(Math.random() * 36) : tier === 'md' ? 118 + Math.round(Math.random() * 30) : 92 + Math.round(Math.random() * 26);
    return {
      x,
      y,
      life: initialLife,
      maxLife,
      radius,
      sparks,
      tier,
      palette: (Math.floor(Math.random() * 3) as 0 | 1 | 2),
      seed: Math.random() * Math.PI * 2,
    };
  }

  // 6 staggered multi-size bursting fireworks (2 large, 2 medium, 2 small) for festive CNY energy
  const bursts: MiniFirework[] =
    mode === 'cny'
      ? [
          spawnFirework('lg', 12),
          spawnFirework('md', 46),
          spawnFirework('sm', 22),
          spawnFirework('lg', 88),
          spawnFirework('md', 102),
          spawnFirework('sm', 66),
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
    if (p > 0.80) return; // natural breath between blooms
    const t = p / 0.80;
    const ease = 1 - Math.pow(1 - t, 3.1);
    const fade = t < 0.16 ? t / 0.16 : 1 - Math.pow((t - 0.16) / 0.84, 1.35);
    const baseAlpha = b.tier === 'lg' ? 0.82 : b.tier === 'md' ? 0.74 : 0.66;
    const alpha = Math.max(0, fade * baseAlpha);
    if (alpha <= 0.01) return;

    const strokeRgb =
      b.palette === 0
        ? '255, 224, 134' // luminous royal gold
        : b.palette === 1
          ? '255, 198, 138' // warm peach-gold
          : '255, 240, 186'; // bright champagne sparkle

    ctx.save();
    ctx.lineCap = 'round';

    // 1. Soft radiant ignition halo during opening pop
    if (t < 0.36) {
      const flashA = (1 - t / 0.36) * (b.tier === 'lg' ? 0.42 : 0.30);
      const flashR = b.radius * (0.28 + t * 0.9);
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, flashR);
      g.addColorStop(0, `rgba(255, 246, 204, ${flashA})`);
      g.addColorStop(0.55, `rgba(255, 206, 108, ${flashA * 0.45})`);
      g.addColorStop(1, 'rgba(255, 206, 108, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, flashR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Outer primary chrysanthemum rays
    const rOuter = b.radius * ease;
    const tailFactor = b.tier === 'lg' ? 0.40 : 0.34;
    const rInner = Math.max(0, b.radius * Math.max(0, ease - tailFactor));
    const gravity = (b.tier === 'lg' ? 14 : b.tier === 'md' ? 9 : 5) * t * t;
    ctx.lineWidth = b.tier === 'lg' ? 1.55 : b.tier === 'md' ? 1.3 : 1.05;

    for (let i = 0; i < b.sparks; i++) {
      const a = b.seed + (i / b.sparks) * Math.PI * 2;
      const lenJitter = 0.88 + 0.22 * Math.sin(i * 3.7 + b.seed);
      const x0 = b.x + Math.cos(a) * rInner * lenJitter;
      const y0 = b.y + Math.sin(a) * rInner * lenJitter + gravity * 0.38;
      const x1 = b.x + Math.cos(a) * rOuter * lenJitter;
      const y1 = b.y + Math.sin(a) * rOuter * lenJitter + gravity;

      ctx.strokeStyle = `rgba(${strokeRgb}, ${alpha * 0.86})`;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Twinkling luminous spark tip
      const twinkle = t > 0.52 ? 0.55 + 0.45 * Math.sin(b.life * 0.45 + i * 2.1) : 1;
      ctx.fillStyle = `rgba(255, 250, 228, ${Math.min(1, alpha * 1.15 * twinkle)})`;
      ctx.beginPath();
      ctx.arc(x1, y1, b.tier === 'lg' ? 1.65 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Secondary inner golden ring on large & medium bursts for rich layered bloom
    if (b.tier !== 'sm') {
      const innerSparks = Math.round(b.sparks * 0.6);
      const r2Outer = b.radius * 0.54 * ease;
      const r2Inner = Math.max(0, b.radius * 0.54 * Math.max(0, ease - 0.32));
      ctx.lineWidth = 1.05;
      for (let i = 0; i < innerSparks; i++) {
        const a = b.seed + ((i + 0.5) / innerSparks) * Math.PI * 2;
        const x0 = b.x + Math.cos(a) * r2Inner;
        const y0 = b.y + Math.sin(a) * r2Inner + gravity * 0.28;
        const x1 = b.x + Math.cos(a) * r2Outer;
        const y1 = b.y + Math.sin(a) * r2Outer + gravity * 0.65;
        ctx.strokeStyle = `rgba(255, 236, 174, ${alpha * 0.72})`;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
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

    // Draw multi-size bursting CNY fireworks
    if (activeMode === 'cny') {
      for (let idx = 0; idx < bursts.length; idx++) {
        const b = bursts[idx];
        b.life += 1;
        if (b.life >= b.maxLife) {
          bursts[idx] = spawnFirework(b.tier, 0);
        } else {
          drawMiniFirework(b);
        }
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
.cny-stage-top-art,
.cny-stage-bottom-art {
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

/* 11. 🧧 春节限定 (Radiant Imperial Crimson Lacquer & Golden Horizon) */
.theme-cny .silk-static-base {
  background:
    radial-gradient(ellipse 88% 36% at 50% 4%, rgba(232, 46, 42, 0.34) 0%, rgba(232, 46, 42, 0) 68%),
    radial-gradient(ellipse 80% 34% at 50% 88%, rgba(244, 178, 72, 0.24) 0%, rgba(244, 178, 72, 0) 68%),
    linear-gradient(180deg, #B61116 0%, #AA0E13 38%, #BA1318 72%, #970A0F 100%);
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

/* Full-width festive top illustration (plum blossoms, mini lanterns, golden fireworks, 开门红 & chibi Nian Beast) */
.cny-stage-top-art {
  position: absolute;
  top: max(0px, var(--safe-top, 0px));
  left: 0;
  width: 100%;
  height: auto;
  pointer-events: none;
  z-index: 1;
  -webkit-mask-image: linear-gradient(180deg, black 0%, black 78%, transparent 100%);
  mask-image: linear-gradient(180deg, black 0%, black 78%, transparent 100%);
}

/* Bottom glowing 福 lanterns & billowing golden auspicious clouds resting cleanly behind rounded tabbar */
.cny-stage-bottom-art {
  position: absolute;
  bottom: 48px;
  left: 0;
  width: 100%;
  height: auto;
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
