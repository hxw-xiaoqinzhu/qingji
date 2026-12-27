<template>
  <canvas
    v-if="adminTheme.isChristmas && adminTheme.snowEnabled"
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-[5] w-full h-full"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useAdminThemeStore } from '@/stores/adminTheme';

const adminTheme = useAdminThemeStore();
const canvasRef = ref<HTMLCanvasElement | null>(null);
let rafId: number | null = null;
let stopListeners: (() => void) | null = null;

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  rot: number;
  vrot: number;
  kind: 0 | 1 | 2 | 3;
}

function createAdminSnowSprites(): HTMLCanvasElement[] {
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  };

  // 0: 6-pointed dendritic fern crystal
  const dendrite = make();
  const dCtx = dendrite.getContext('2d');
  if (dCtx) {
    const aura = dCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    aura.addColorStop(0.5, 'rgba(218, 236, 255, 0.14)');
    aura.addColorStop(1, 'rgba(218, 236, 255, 0)');
    dCtx.fillStyle = aura;
    dCtx.beginPath();
    dCtx.arc(cx, cy, 44, 0, Math.PI * 2);
    dCtx.fill();

    dCtx.save();
    dCtx.translate(cx, cy);
    dCtx.lineCap = 'round';
    dCtx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 - Math.PI / 6;
      if (k === 0) dCtx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
      else dCtx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
    }
    dCtx.closePath();
    dCtx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    dCtx.fill();
    dCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    dCtx.lineWidth = 1.8;
    dCtx.stroke();

    for (let k = 0; k < 6; k++) {
      dCtx.save();
      dCtx.rotate((k * Math.PI) / 3);
      dCtx.beginPath();
      dCtx.moveTo(-1.8, -9);
      dCtx.lineTo(-0.9, -35);
      dCtx.lineTo(0, -40);
      dCtx.lineTo(0.9, -35);
      dCtx.lineTo(1.8, -9);
      dCtx.closePath();
      dCtx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      dCtx.fill();

      dCtx.strokeStyle = 'rgba(240, 248, 255, 0.94)';
      dCtx.lineWidth = 2.0;
      dCtx.beginPath();
      dCtx.moveTo(0, -18);
      dCtx.lineTo(-10, -26);
      dCtx.moveTo(0, -18);
      dCtx.lineTo(10, -26);
      dCtx.moveTo(0, -28);
      dCtx.lineTo(-7, -34.5);
      dCtx.moveTo(0, -28);
      dCtx.lineTo(7, -34.5);
      dCtx.stroke();

      dCtx.beginPath();
      dCtx.moveTo(0, -42);
      dCtx.lineTo(2.4, -37.5);
      dCtx.lineTo(0, -33.8);
      dCtx.lineTo(-2.4, -37.5);
      dCtx.closePath();
      dCtx.fillStyle = '#FFFFFF';
      dCtx.fill();
      dCtx.restore();
    }
    dCtx.beginPath();
    dCtx.arc(0, 0, 3.8, 0, Math.PI * 2);
    dCtx.fillStyle = '#FFFFFF';
    dCtx.fill();
    dCtx.restore();
  }

  // 1: Starlight diamond rosette
  const rosette = make();
  const rCtx = rosette.getContext('2d');
  if (rCtx) {
    const aura = rCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    aura.addColorStop(0.5, 'rgba(220, 238, 255, 0.14)');
    aura.addColorStop(1, 'rgba(220, 238, 255, 0)');
    rCtx.fillStyle = aura;
    rCtx.beginPath();
    rCtx.arc(cx, cy, 44, 0, Math.PI * 2);
    rCtx.fill();

    rCtx.save();
    rCtx.translate(cx, cy);
    for (let k = 0; k < 6; k++) {
      rCtx.save();
      rCtx.rotate((k * Math.PI) / 3);
      rCtx.beginPath();
      rCtx.moveTo(0, -4);
      rCtx.quadraticCurveTo(6.2, -18, 0, -38);
      rCtx.quadraticCurveTo(-6.2, -18, 0, -4);
      rCtx.closePath();
      rCtx.fillStyle = 'rgba(244, 250, 255, 0.94)';
      rCtx.fill();

      rCtx.rotate(Math.PI / 6);
      rCtx.strokeStyle = 'rgba(244, 250, 255, 0.82)';
      rCtx.lineWidth = 1.6;
      rCtx.lineCap = 'round';
      rCtx.beginPath();
      rCtx.moveTo(0, -7);
      rCtx.lineTo(0, -23);
      rCtx.stroke();
      rCtx.beginPath();
      rCtx.arc(0, -25.5, 2.2, 0, Math.PI * 2);
      rCtx.fillStyle = '#FFFFFF';
      rCtx.fill();
      rCtx.restore();
    }
    rCtx.beginPath();
    rCtx.arc(0, 0, 5, 0, Math.PI * 2);
    rCtx.fillStyle = '#FFFFFF';
    rCtx.fill();
    rCtx.restore();
  }

  // 2: Champagne-gold winter star crystal
  const champagne = make();
  const gCtx = champagne.getContext('2d');
  if (gCtx) {
    const aura = gCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
    aura.addColorStop(0, 'rgba(255, 232, 178, 0.42)');
    aura.addColorStop(0.5, 'rgba(235, 191, 124, 0.14)');
    aura.addColorStop(1, 'rgba(235, 191, 124, 0)');
    gCtx.fillStyle = aura;
    gCtx.beginPath();
    gCtx.arc(cx, cy, 44, 0, Math.PI * 2);
    gCtx.fill();

    gCtx.save();
    gCtx.translate(cx, cy);
    gCtx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      gCtx.save();
      gCtx.rotate((k * Math.PI) / 3);
      gCtx.beginPath();
      gCtx.moveTo(-1.5, -7);
      gCtx.lineTo(0, -37);
      gCtx.lineTo(1.5, -7);
      gCtx.closePath();
      gCtx.fillStyle = 'rgba(255, 240, 206, 0.96)';
      gCtx.fill();
      gCtx.strokeStyle = 'rgba(244, 210, 146, 0.92)';
      gCtx.lineWidth = 1.9;
      gCtx.beginPath();
      gCtx.moveTo(0, -17);
      gCtx.lineTo(-9, -25);
      gCtx.moveTo(0, -17);
      gCtx.lineTo(9, -25);
      gCtx.moveTo(0, -26);
      gCtx.lineTo(-6, -32);
      gCtx.moveTo(0, -26);
      gCtx.lineTo(6, -32);
      gCtx.stroke();
      gCtx.restore();
    }
    gCtx.beginPath();
    gCtx.arc(0, 0, 4.4, 0, Math.PI * 2);
    gCtx.fillStyle = '#FFF9EC';
    gCtx.fill();
    gCtx.restore();
  }

  // 3: Soft out-of-focus bokeh snow puff
  const bokeh = make();
  const bCtx = bokeh.getContext('2d');
  if (bCtx) {
    const grad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, 42);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.3, 'rgba(246, 251, 255, 0.68)');
    grad.addColorStop(0.65, 'rgba(224, 238, 255, 0.20)');
    grad.addColorStop(1, 'rgba(224, 238, 255, 0)');
    bCtx.fillStyle = grad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, 42, 0, Math.PI * 2);
    bCtx.fill();
  }

  return [dendrite, rosette, champagne, bokeh];
}

function stopSnow() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (stopListeners) {
    stopListeners();
    stopListeners = null;
  }
}

function startSnow() {
  stopSnow();
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = window.innerWidth;
  let h = window.innerHeight;

  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const sprites = createAdminSnowSprites();
  const count = Math.min(46, Math.max(26, Math.floor(w / 34)));
  const flakes: Flake[] = Array.from({ length: count }, (_, idx) => {
    const kind = (idx % 10 < 3 ? 0 : idx % 10 < 6 ? 1 : idx % 10 < 8 ? 2 : 3) as 0 | 1 | 2 | 3;
    const isCrystal = kind <= 2;
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: isCrystal ? 6.5 + Math.random() * 6.5 : 3.2 + Math.random() * 4.4,
      vy: isCrystal ? 0.34 + Math.random() * 0.50 : 0.20 + Math.random() * 0.32,
      vx: (Math.random() - 0.5) * 0.22,
      alpha: isCrystal ? 0.38 + Math.random() * 0.38 : 0.22 + Math.random() * 0.30,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (0.005 + Math.random() * 0.014),
      kind,
    };
  });

  let t = 0;
  let lastTs = 0;

  const tick = (ts: number) => {
    rafId = null;
    if (document.hidden) return;
    const dt = lastTs ? Math.min(2.5, Math.max(0.25, (ts - lastTs) / 16.6667)) : 1;
    lastTs = ts;
    t += 0.014 * dt;

    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t + f.phase) * 0.30) * dt;
      f.rot += f.vrot * dt;
      if (f.y > h + 24) {
        f.y = -20;
        f.x = Math.random() * w;
      }
      if (f.x < -24) f.x = w + 20;
      if (f.x > w + 24) f.x = -20;

      const sprite = sprites[f.kind] || sprites[0];
      const shimmer = f.kind <= 2 ? 0.86 + 0.14 * Math.sin(t * 2 + f.phase) : 1;
      const drawSize = f.r * 2.15;
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, f.alpha * shimmer));
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
    }
    rafId = requestAnimationFrame(tick);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = 0;
    } else if (rafId === null) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  stopListeners = () => {
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };

  if (!document.hidden) {
    rafId = requestAnimationFrame(tick);
  }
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

onBeforeUnmount(stopSnow);
</script>
