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

    <!-- Spring Sakura Snowfall Theme: Weeping Cherry Blossom Canopy + Fluttering Notched Sakura Petals -->
    <template v-if="ui.isSakura">
      <img
        src="/themes/sakura/stage-top.jpg"
        alt=""
        class="sakura-stage-top-art"
      />
      <canvas
        v-if="ui.snowEnabled"
        ref="particleCanvas"
        class="xmas-snow-canvas"
      />
    </template>

    <!-- Midsummer Starlight Theme: Celestial Milky Way & Crescent Moon Canopy + Twinkling Stars, Fireflies & Shooting Stars -->
    <template v-else-if="ui.isStarlight">
      <img
        src="/themes/starlight/stage-top.jpg?v=2"
        alt=""
        class="starlight-stage-top-art"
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

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  width: number;
  tone: 0 | 1 | 2;
  life: number;
  maxLife: number;
  cooldown: number;
  oneShot?: boolean;
}

interface TouchSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  color: string;
  shape: 'star' | 'petal' | 'dot';
}

const touchSparks: TouchSpark[] = [];
const wishMeteors: ShootingStar[] = [];
let celebratePendingMode: string | null = null;
let lastTouchSparkAt = 0;
let swipeStartX = 0;
let swipeStartY = 0;
let swipeTracking = false;

function emitTouchSpark(x: number, y: number, count = 2) {
  if (!ui.touchSparklesEnabled || !ui.snowEnabled || !ui.hasFestiveArt) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const theme = ui.activeTheme;
  const palette =
    theme === 'sakura'
      ? ['#FFBDD2', '#F89EB9', '#FFF0F5']
      : theme === 'starlight'
        ? ['#FFF2C8', '#A8C4FF', '#FFFFFF']
        : theme === 'cny'
          ? ['#F9D57C', '#FF9F68', '#FFF4D4']
          : ['#FFFFFF', '#DCEEFF', '#F5D28E'];
  const shape: TouchSpark['shape'] =
    theme === 'sakura' ? 'petal' : theme === 'starlight' || theme === 'christmas' ? 'star' : 'dot';

  for (let i = 0; i < count; i++) {
    if (touchSparks.length >= 42) touchSparks.shift();
    touchSparks.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 0.95,
      vy: theme === 'starlight' ? -(0.35 + Math.random() * 0.75) : 0.25 + Math.random() * 0.65,
      r: 2.2 + Math.random() * 2.6,
      life: 0,
      maxLife: 32 + Math.random() * 22,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.12,
      color: palette[Math.floor(Math.random() * palette.length)],
      shape,
    });
  }
}

function onGlobalPointerDown(e: PointerEvent) {
  if (!ui.touchSparklesEnabled || !ui.snowEnabled || !ui.hasFestiveArt) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest('input, textarea, select')) return;
  emitTouchSpark(e.clientX, e.clientY, 3);
  if (ui.isStarlight && e.clientY <= 240) {
    swipeStartX = e.clientX;
    swipeStartY = e.clientY;
    swipeTracking = true;
  } else {
    swipeTracking = false;
  }
}

function onGlobalPointerMove(e: PointerEvent) {
  if (!ui.touchSparklesEnabled || !ui.snowEnabled || !ui.hasFestiveArt) return;
  if (e.buttons === 0 && e.pointerType === 'mouse') return;
  const now = performance.now();
  if (now - lastTouchSparkAt < 42) return;
  lastTouchSparkAt = now;
  emitTouchSpark(e.clientX, e.clientY, 1);
}

function onGlobalPointerUp(e: PointerEvent) {
  if (!swipeTracking) return;
  swipeTracking = false;
  if (!ui.isStarlight || !ui.touchSparklesEnabled || !ui.snowEnabled) return;
  const dx = e.clientX - swipeStartX;
  const dy = e.clientY - swipeStartY;
  const dist = Math.hypot(dx, dy);
  if (dist >= 44 && Math.abs(dx) >= Math.abs(dy) * 0.85) {
    const nx = dx / dist;
    const ny = dy / dist;
    const speed = 1.65;
    wishMeteors.push({
      x: swipeStartX,
      y: swipeStartY,
      vx: nx * speed,
      vy: ny * speed,
      len: 128,
      width: 2.2,
      tone: 1, // warm champagne-gold wishing star
      life: 0,
      maxLife: 155,
      cooldown: 0,
      oneShot: true,
    });
    emitTouchSpark(e.clientX, e.clientY, 5);
  }
}

function onAmbientCelebrate(e: Event) {
  const detail = (e as CustomEvent)?.detail;
  celebratePendingMode = detail?.theme || ui.activeTheme;
}

function stopParticles() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function startParticles() {
  stopParticles();
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const mode = ui.isChristmas
    ? 'christmas'
    : ui.isCny
      ? 'cny'
      : ui.isSakura
        ? 'sakura'
        : ui.isStarlight
          ? 'starlight'
          : null;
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

  const count = mode === 'sakura' ? 24 : mode === 'starlight' ? 32 : mode === 'cny' ? 18 : 34;

  // Pre-rendered notched Sakura cherry blossom petals (3 refined Japanese watercolor pink shades)
  function createSakuraSprites(): HTMLCanvasElement[] {
    const palettes: Array<[string, string, string]> = [
      ['#F596B4', '#FCC6D8', '#FFF0F5'],
      ['#EB7B9E', '#F9B2C8', '#FFE4EE'],
      ['#F8B8CC', '#FDE2EB', '#FFFFFF'],
    ];
    return palettes.map(([c0, c1, c2]) => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const pCtx = c.getContext('2d');
      if (pCtx) {
        pCtx.save();
        pCtx.translate(32, 32);
        const grad = pCtx.createLinearGradient(0, 18, 0, -22);
        grad.addColorStop(0, c0);
        grad.addColorStop(0.55, c1);
        grad.addColorStop(1, c2);
        pCtx.fillStyle = grad;
        pCtx.beginPath();
        pCtx.moveTo(0, 18);
        pCtx.bezierCurveTo(18, 8, 22, -12, 8, -22);
        pCtx.lineTo(0, -14); // signature sakura petal notch
        pCtx.lineTo(-8, -22);
        pCtx.bezierCurveTo(-22, -12, -18, 8, 0, 18);
        pCtx.closePath();
        pCtx.fill();
        pCtx.strokeStyle = 'rgba(224, 108, 136, 0.28)';
        pCtx.lineWidth = 1;
        pCtx.stroke();
        pCtx.restore();
      }
      return c;
    });
  }

  // Pre-rendered Starlight sprites: 0 = 4-point celestial diamond star, 1 = warm golden firefly glow, 2 = periwinkle stardust orb
  function createStarlightSprites(): HTMLCanvasElement[] {
    const make = () => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      return c;
    };
    const star = make();
    const sCtx = star.getContext('2d');
    if (sCtx) {
      const aura = sCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
      aura.addColorStop(0, 'rgba(255, 250, 232, 0.90)');
      aura.addColorStop(0.35, 'rgba(186, 202, 255, 0.34)');
      aura.addColorStop(1, 'rgba(186, 202, 255, 0)');
      sCtx.fillStyle = aura;
      sCtx.beginPath();
      sCtx.arc(32, 32, 28, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.save();
      sCtx.translate(32, 32);
      sCtx.fillStyle = '#FFFDF5';
      sCtx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const next = a + Math.PI / 4;
        if (k === 0) sCtx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        else sCtx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
        sCtx.lineTo(Math.cos(next) * 3.8, Math.sin(next) * 3.8);
      }
      sCtx.closePath();
      sCtx.fill();
      sCtx.restore();
    }

    const firefly = make();
    const fCtx = firefly.getContext('2d');
    if (fCtx) {
      const fg = fCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
      fg.addColorStop(0, 'rgba(255, 248, 206, 0.98)');
      fg.addColorStop(0.28, 'rgba(244, 208, 118, 0.62)');
      fg.addColorStop(0.65, 'rgba(232, 186, 92, 0.16)');
      fg.addColorStop(1, 'rgba(232, 186, 92, 0)');
      fCtx.fillStyle = fg;
      fCtx.beginPath();
      fCtx.arc(32, 32, 28, 0, Math.PI * 2);
      fCtx.fill();
    }

    const orb = make();
    const oCtx = orb.getContext('2d');
    if (oCtx) {
      const og = oCtx.createRadialGradient(32, 32, 1, 32, 32, 24);
      og.addColorStop(0, 'rgba(236, 242, 255, 0.95)');
      og.addColorStop(0.4, 'rgba(138, 158, 255, 0.42)');
      og.addColorStop(1, 'rgba(138, 158, 255, 0)');
      oCtx.fillStyle = og;
      oCtx.beginPath();
      oCtx.arc(32, 32, 24, 0, Math.PI * 2);
      oCtx.fill();
    }
    return [star, firefly, orb];
  }

  // Pre-rendered Retina offscreen snowflake sprites (eliminates ugly stick lines & keeps 60-120fps silky)
  function createSnowSprites(): HTMLCanvasElement[] {
    const size = 96;
    const cx = size / 2;
    const cy = size / 2;

    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      return c;
    };

    // Sprite 0: Classic 6-pointed dendritic fern crystal snowflake (pure ice white + frosty aura)
    const dendrite = makeCanvas();
    const dCtx = dendrite.getContext('2d');
    if (dCtx) {
      const aura = dCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
      aura.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      aura.addColorStop(0.45, 'rgba(218, 236, 255, 0.16)');
      aura.addColorStop(1, 'rgba(218, 236, 255, 0)');
      dCtx.fillStyle = aura;
      dCtx.beginPath();
      dCtx.arc(cx, cy, 44, 0, Math.PI * 2);
      dCtx.fill();

      dCtx.save();
      dCtx.translate(cx, cy);
      dCtx.lineCap = 'round';
      dCtx.lineJoin = 'round';

      // Translucent hexagonal ice core plate
      dCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * 11;
        const py = Math.sin(a) * 11;
        if (k === 0) dCtx.moveTo(px, py);
        else dCtx.lineTo(px, py);
      }
      dCtx.closePath();
      dCtx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      dCtx.fill();
      dCtx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
      dCtx.lineWidth = 1.8;
      dCtx.stroke();

      // 6 sculpted dendritic crystal arms with double V-branches & diamond tips
      for (let k = 0; k < 6; k++) {
        dCtx.save();
        dCtx.rotate((k * Math.PI) / 3);

        // Tapered main crystalline stem
        dCtx.beginPath();
        dCtx.moveTo(-1.8, -9);
        dCtx.lineTo(-0.9, -35);
        dCtx.lineTo(0, -40);
        dCtx.lineTo(0.9, -35);
        dCtx.lineTo(1.8, -9);
        dCtx.closePath();
        dCtx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        dCtx.fill();

        // Inner pair of feathery V-branches
        dCtx.strokeStyle = 'rgba(240, 248, 255, 0.94)';
        dCtx.lineWidth = 2.1;
        dCtx.beginPath();
        dCtx.moveTo(0, -18);
        dCtx.lineTo(-10.5, -26.5);
        dCtx.moveTo(0, -18);
        dCtx.lineTo(10.5, -26.5);
        dCtx.stroke();

        // Outer delicate V-branches
        dCtx.lineWidth = 1.7;
        dCtx.beginPath();
        dCtx.moveTo(0, -28);
        dCtx.lineTo(-7.2, -34.5);
        dCtx.moveTo(0, -28);
        dCtx.lineTo(7.2, -34.5);
        dCtx.stroke();

        // Tiny diamond crystal finial at tip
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

      // Luminous center jewel
      dCtx.beginPath();
      dCtx.arc(0, 0, 3.8, 0, Math.PI * 2);
      dCtx.fillStyle = '#FFFFFF';
      dCtx.fill();
      dCtx.restore();
    }

    // Sprite 1: Sculpted 6-petal starlight rosette snowflake (pearlescent ice-diamond petals)
    const rosette = makeCanvas();
    const rCtx = rosette.getContext('2d');
    if (rCtx) {
      const aura = rCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
      aura.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
      aura.addColorStop(0.5, 'rgba(220, 238, 255, 0.16)');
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

        // Faceted diamond ice petal
        rCtx.beginPath();
        rCtx.moveTo(0, -4);
        rCtx.quadraticCurveTo(6.2, -18, 0, -38);
        rCtx.quadraticCurveTo(-6.2, -18, 0, -4);
        rCtx.closePath();
        const pg = rCtx.createLinearGradient(0, -4, 0, -38);
        pg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        pg.addColorStop(0.65, 'rgba(232, 245, 255, 0.88)');
        pg.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
        rCtx.fillStyle = pg;
        rCtx.fill();

        // Delicate filigree spike between petals
        rCtx.rotate(Math.PI / 6);
        rCtx.strokeStyle = 'rgba(244, 250, 255, 0.84)';
        rCtx.lineWidth = 1.6;
        rCtx.lineCap = 'round';
        rCtx.beginPath();
        rCtx.moveTo(0, -7);
        rCtx.lineTo(0, -23);
        rCtx.stroke();
        rCtx.beginPath();
        rCtx.arc(0, -25.5, 2.3, 0, Math.PI * 2);
        rCtx.fillStyle = '#FFFFFF';
        rCtx.fill();

        rCtx.restore();
      }
      rCtx.beginPath();
      rCtx.arc(0, 0, 5.2, 0, Math.PI * 2);
      rCtx.fillStyle = '#FFFFFF';
      rCtx.fill();
      rCtx.restore();
    }

    // Sprite 2: Warm Champagne-Gold Festive Frost Crystal (harmonizes with Midnight Christmas gold)
    const champagne = makeCanvas();
    const gCtx = champagne.getContext('2d');
    if (gCtx) {
      const aura = gCtx.createRadialGradient(cx, cy, 2, cx, cy, 44);
      aura.addColorStop(0, 'rgba(255, 232, 178, 0.44)');
      aura.addColorStop(0.5, 'rgba(235, 191, 124, 0.16)');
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

        gCtx.beginPath();
        gCtx.arc(0, -38.5, 2.2, 0, Math.PI * 2);
        gCtx.fillStyle = '#FFF8E8';
        gCtx.fill();
        gCtx.restore();
      }
      gCtx.beginPath();
      gCtx.arc(0, 0, 4.5, 0, Math.PI * 2);
      gCtx.fillStyle = '#FFF9EC';
      gCtx.fill();
      gCtx.restore();
    }

    // Sprite 3: Soft Out-of-Focus Bokeh Snow Puff (depth-of-field background warmth)
    const bokeh = makeCanvas();
    const bCtx = bokeh.getContext('2d');
    if (bCtx) {
      const grad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, 42);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      grad.addColorStop(0.28, 'rgba(246, 251, 255, 0.72)');
      grad.addColorStop(0.62, 'rgba(224, 238, 255, 0.22)');
      grad.addColorStop(1, 'rgba(224, 238, 255, 0)');
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.arc(cx, cy, 42, 0, Math.PI * 2);
      bCtx.fill();
    }

    return [dendrite, rosette, champagne, bokeh];
  }

  const snowSprites = mode === 'christmas' ? createSnowSprites() : [];
  const sakuraSprites = mode === 'sakura' ? createSakuraSprites() : [];
  const starlightSprites = mode === 'starlight' ? createStarlightSprites() : [];

  function spawnShootingStar(initialCooldown?: number): ShootingStar {
    // Spread slow, dreamy meteors across upper sky & gentle mid-sky altitudes
    const band = Math.random();
    const startX = W * (0.04 + Math.random() * 0.62);
    const startY =
      band < 0.68
        ? H * (0.02 + Math.random() * 0.22)
        : H * (0.26 + Math.random() * 0.36);
    const speed = 1.15 + Math.random() * 0.68; // ~2.5x slower, graceful unhurried glide
    const angle = 0.34 + Math.random() * 0.16; // gentle ~20°–29° diagonal flow
    return {
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 88 + Math.random() * 64,
      width: 1.35 + Math.random() * 0.95,
      tone: (Math.floor(Math.random() * 3) as 0 | 1 | 2),
      life: 0,
      maxLife: 145 + Math.random() * 75, // ~2.4s – 3.7s smooth slow traverse
      cooldown: initialCooldown ?? (28 + Math.random() * 76),
    };
  }

  const shootingStars: ShootingStar[] =
    mode === 'starlight'
      ? [
          spawnShootingStar(0),
          spawnShootingStar(26),
          spawnShootingStar(58),
          spawnShootingStar(92),
          spawnShootingStar(128),
          spawnShootingStar(166),
        ]
      : [];

  const items: Particle[] = Array.from({ length: count }, (_, i) => {
    const isXmas = mode === 'christmas';
    const isSakura = mode === 'sakura';
    const isStarlight = mode === 'starlight';
    const xmasKind = i < 10 ? 0 : i < 18 ? 1 : i < 23 ? 2 : 3;
    const isHeroCrystal = isXmas && xmasKind <= 2;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: isXmas
        ? isHeroCrystal
          ? 6.2 + Math.random() * 6.4
          : 3.0 + Math.random() * 4.4
        : isSakura
          ? i < 18
            ? 5.2 + Math.random() * 5.2
            : 2.2 + Math.random() * 2.8
          : isStarlight
            ? i % 3 === 1
              ? 4.6 + Math.random() * 5.2
              : 3.4 + Math.random() * 4.4
            : 1.8 + Math.random() * 3.2,
      vy: isXmas
        ? isHeroCrystal
          ? 0.42 + Math.random() * 0.56
          : 0.24 + Math.random() * 0.36
        : isSakura
          ? 0.44 + Math.random() * 0.58
          : isStarlight
            ? i % 3 === 1
              ? -(0.14 + Math.random() * 0.24) // fireflies gently float upward!
              : 0.06 + Math.random() * 0.14
            : 0.34 + Math.random() * 0.58,
      vx: isSakura ? 0.18 + Math.random() * 0.32 : (Math.random() - 0.5) * 0.24,
      phase: Math.random() * Math.PI * 2,
      sway: isSakura ? 0.42 + Math.random() * 0.54 : isXmas ? 0.26 + Math.random() * 0.48 : 0.24 + Math.random() * 0.44,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (isSakura ? 0.012 + Math.random() * 0.022 : 0.006 + Math.random() * 0.016),
      alpha: isXmas
        ? isHeroCrystal
          ? 0.56 + Math.random() * 0.36
          : 0.32 + Math.random() * 0.38
        : isSakura
          ? 0.54 + Math.random() * 0.36
          : isStarlight
            ? 0.46 + Math.random() * 0.48
            : 0.38 + Math.random() * 0.46,
      kind: isXmas ? xmasKind : isSakura ? (i < 18 ? i % 3 : 3) : isStarlight ? i % 3 : i % 6,
    };
  });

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

  function drawSnowflakeSprite(sprite: HTMLCanvasElement, x: number, y: number, r: number, rot: number, alpha: number) {
    if (!ctx) return;
    const drawSize = r * 2.15;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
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

  let lastTs = performance.now();

  function tick(now: number) {
    const activeMode = ui.isChristmas
      ? 'christmas'
      : ui.isCny
        ? 'cny'
        : ui.isSakura
          ? 'sakura'
          : ui.isStarlight
            ? 'starlight'
            : null;
    if (!ctx || !canvas || paused.value || !activeMode || !ui.snowEnabled) {
      rafId = null;
      return;
    }
    // Delta-time normalized to 60fps so 120Hz ProMotion iPhones glide at exact 1x speed!
    const dt = Math.min(2.5, Math.max(0.25, (now - lastTs) / 16.667));
    lastTs = now;

    if (canvas.clientWidth && Math.abs(canvas.clientWidth - W) > 4) {
      W = canvas.clientWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, W, H);

    // Process celebration wave triggered by mascot poke or order/payment success
    if (celebratePendingMode) {
      const cMode = celebratePendingMode;
      celebratePendingMode = null;
      if (cMode === 'starlight') {
        for (let k = 0; k < 3; k++) {
          wishMeteors.push({
            ...spawnShootingStar(k * 12),
            tone: (k % 3) as 0 | 1 | 2,
            len: 118 + Math.random() * 44,
            width: 1.9 + Math.random() * 0.6,
            oneShot: true,
          });
        }
      } else if (cMode === 'cny' && bursts.length > 0) {
        bursts[0] = spawnFirework('lg', 2);
        if (bursts[1]) bursts[1] = spawnFirework('md', 10);
      } else if (cMode === 'sakura') {
        for (let k = 0; k < 10; k++) {
          emitTouchSpark(W * (0.15 + Math.random() * 0.7), H * (0.18 + Math.random() * 0.5), 1);
        }
      }
    }

    // Draw multi-size bursting CNY fireworks
    if (activeMode === 'cny') {
      for (let idx = 0; idx < bursts.length; idx++) {
        const b = bursts[idx];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts[idx] = spawnFirework(b.tier, 0);
        } else {
          drawMiniFirework(b);
        }
      }
    }

    // Draw graceful, slow-gliding shooting stars across the midsummer sky
    if (activeMode === 'starlight') {
      for (let idx = 0; idx < shootingStars.length; idx++) {
        const s = shootingStars[idx];
        if (s.cooldown > 0) {
          s.cooldown -= dt;
          continue;
        }
        s.life += dt;
        if (s.life >= s.maxLife) {
          shootingStars[idx] = spawnShootingStar();
          continue;
        }
        const p = s.life / s.maxLife;
        // Smooth velvet ease-in (0-22%) and lingering fade-out (22-100%)
        const fade = p < 0.22 ? Math.pow(p / 0.22, 0.85) : Math.pow(1 - (p - 0.22) / 0.78, 1.15);
        const hx = s.x + s.vx * s.life;
        const hy = s.y + s.vy * s.life;
        const norm = Math.hypot(s.vx, s.vy) || 1;
        const tailLen = s.len * (0.35 + 0.65 * Math.sin(p * Math.PI));
        const tx = hx - (s.vx / norm) * tailLen;
        const ty = hy - (s.vy / norm) * tailLen;

        const midRgb =
          s.tone === 0
            ? '196, 224, 255' // luminous ice-blue
            : s.tone === 1
              ? '255, 228, 166' // warm champagne-gold
              : '216, 210, 255'; // soft moonlit lavender

        ctx.save();
        // Soft wide outer tail glow
        const outerGrad = ctx.createLinearGradient(tx, ty, hx, hy);
        outerGrad.addColorStop(0, `rgba(${midRgb}, 0)`);
        outerGrad.addColorStop(0.55, `rgba(${midRgb}, ${(fade * 0.22).toFixed(3)})`);
        outerGrad.addColorStop(1, `rgba(255, 252, 240, ${(fade * 0.44).toFixed(3)})`);
        ctx.strokeStyle = outerGrad;
        ctx.lineWidth = s.width * 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Crisp luminous core streak
        const sg = ctx.createLinearGradient(tx, ty, hx, hy);
        sg.addColorStop(0, `rgba(${midRgb}, 0)`);
        sg.addColorStop(0.62, `rgba(${midRgb}, ${(fade * 0.62).toFixed(3)})`);
        sg.addColorStop(1, `rgba(255, 254, 245, ${(fade * 0.96).toFixed(3)})`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Radiant star head halo + bright core
        const haloR = s.width * 4.4;
        const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, haloR);
        hg.addColorStop(0, `rgba(255, 254, 246, ${(fade * 0.95).toFixed(3)})`);
        hg.addColorStop(0.35, `rgba(${midRgb}, ${(fade * 0.48).toFixed(3)})`);
        hg.addColorStop(1, `rgba(${midRgb}, 0)`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // User-drawn wishing meteors & mascot celebration meteors
      for (let i = wishMeteors.length - 1; i >= 0; i--) {
        const s = wishMeteors[i];
        if (s.cooldown > 0) {
          s.cooldown -= dt;
          continue;
        }
        s.life += dt;
        if (s.life >= s.maxLife) {
          wishMeteors.splice(i, 1);
          continue;
        }
        const p = s.life / s.maxLife;
        const fade = p < 0.16 ? p / 0.16 : Math.pow(1 - (p - 0.16) / 0.84, 1.15);
        const hx = s.x + s.vx * s.life;
        const hy = s.y + s.vy * s.life;
        const norm = Math.hypot(s.vx, s.vy) || 1;
        const tailLen = s.len * (0.35 + 0.65 * Math.sin(p * Math.PI));
        const tx = hx - (s.vx / norm) * tailLen;
        const ty = hy - (s.vy / norm) * tailLen;

        ctx.save();
        const sg = ctx.createLinearGradient(tx, ty, hx, hy);
        sg.addColorStop(0, 'rgba(255, 228, 166, 0)');
        sg.addColorStop(0.55, `rgba(255, 232, 174, ${(fade * 0.68).toFixed(3)})`);
        sg.addColorStop(1, `rgba(255, 254, 245, ${(fade * 0.98).toFixed(3)})`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        const haloR = s.width * 5.2;
        const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, haloR);
        hg.addColorStop(0, `rgba(255, 254, 246, ${(fade * 0.98).toFixed(3)})`);
        hg.addColorStop(0.35, `rgba(255, 226, 152, ${(fade * 0.56).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(255, 226, 152, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw fingertip touch glow sparks & petals
    for (let i = touchSparks.length - 1; i >= 0; i--) {
      const sp = touchSparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        touchSparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.rot += sp.vrot * dt;
      const alpha = (1 - sp.life / sp.maxLife) * 0.88;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.fillStyle = sp.color;
      if (sp.shape === 'star') {
        const r = sp.r * 1.45;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
        ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
        ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
        ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
        ctx.closePath();
        ctx.fill();
      } else if (sp.shape === 'petal') {
        const r = sp.r * 1.3;
        ctx.beginPath();
        ctx.moveTo(0, r);
        ctx.bezierCurveTo(-r, r * 0.2, -r * 0.85, -r * 0.85, -r * 0.2, -r);
        ctx.lineTo(0, -r * 0.62);
        ctx.lineTo(r * 0.2, -r);
        ctx.bezierCurveTo(r * 0.85, -r * 0.85, r, r * 0.2, 0, r);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const f of items) {
      f.phase += 0.018 * dt;
      f.rot += f.vrot * dt;
      f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
      f.y += f.vy * dt;
      if (f.y > H + 24) {
        f.y = -20;
        f.x = Math.random() * W;
      } else if (f.y < -24) {
        f.y = H + 20;
        f.x = Math.random() * W;
      }
      if (f.x < -24) f.x = W + 20;
      if (f.x > W + 24) f.x = -20;

      if (activeMode === 'sakura') {
        if (f.kind <= 2 && sakuraSprites[f.kind]) {
          const drawSize = f.r * 2.25;
          // Organic 3D fluttering petal tumble
          const tumble = 0.45 + 0.55 * Math.abs(Math.cos(f.phase * 1.4));
          ctx.save();
          ctx.globalAlpha = Math.max(0.08, Math.min(0.95, f.alpha));
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.scale(tumble, 1);
          ctx.drawImage(sakuraSprites[f.kind], -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 224, 178, ${(f.alpha * 0.58).toFixed(2)})`;
          ctx.fill();
        }
      } else if (activeMode === 'starlight') {
        const sprite = starlightSprites[f.kind] || starlightSprites[0];
        if (sprite) {
          const pulse = 0.48 + 0.52 * Math.sin(f.phase * (f.kind === 1 ? 1.5 : 2.3));
          const drawSize = f.r * (f.kind === 1 ? 2.6 : 2.1);
          ctx.save();
          ctx.globalAlpha = Math.max(0.08, Math.min(0.98, f.alpha * pulse));
          ctx.translate(f.x, f.y);
          if (f.kind === 0) ctx.rotate(f.rot * 0.4);
          ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          ctx.restore();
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
        const sprite = snowSprites[f.kind] || snowSprites[0];
        if (sprite) {
          // Gentle crystal light shimmer as snowflakes tumble through winter air
          const shimmer = f.kind <= 2 ? 0.84 + 0.16 * Math.sin(f.phase * 1.8) : 1;
          drawSnowflakeSprite(sprite, f.x, f.y, f.r, f.rot, f.alpha * shimmer);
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
    if ((theme === 'christmas' || theme === 'cny' || theme === 'sakura' || theme === 'starlight') && snow && !paused.value) {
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
  window.addEventListener('pointerdown', onGlobalPointerDown, { passive: true });
  window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
  window.addEventListener('pointerup', onGlobalPointerUp, { passive: true });
  window.addEventListener('qingji:celebrate', onAmbientCelebrate);
  nextTick(startParticles);
});

onBeforeUnmount(() => {
  stopParticles();
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pointerdown', onGlobalPointerDown);
  window.removeEventListener('pointermove', onGlobalPointerMove);
  window.removeEventListener('pointerup', onGlobalPointerUp);
  window.removeEventListener('qingji:celebrate', onAmbientCelebrate);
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

.sakura-stage-top-art,
.starlight-stage-top-art,
.xmas-night-horizon,
.cny-stage-top-art,
.cny-stage-bottom-art {
  animation: ambientArtReveal 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@media (prefers-reduced-motion: no-preference) {
  .sakura-stage-top-art,
  .starlight-stage-top-art,
  .xmas-night-horizon,
  .cny-stage-top-art {
    transform: translate3d(calc(var(--px, 0) * -8px), calc(var(--py, 0) * -5px), 0) scale(1.03);
    will-change: transform;
  }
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

/* 9. 🌸 Spring Sakura Snowfall (春日樱吹雪) */
.theme-sakura .silk-static-base {
  background:
    radial-gradient(ellipse 90% 42% at 86% 10%, rgba(246, 186, 206, 0.38) 0%, rgba(246, 186, 206, 0) 68%),
    radial-gradient(ellipse 84% 40% at 14% 20%, rgba(255, 232, 240, 0.56) 0%, rgba(255, 232, 240, 0) 70%),
    radial-gradient(ellipse 88% 36% at 50% 94%, rgba(248, 210, 224, 0.42) 0%, rgba(248, 210, 224, 0) 70%),
    linear-gradient(180deg, #FCEEF3 0%, #FDF4F7 36%, #FDF6F8 68%, #FAECF2 100%);
}

.theme-sakura .silk-top-veil {
  opacity: 0;
}

.sakura-stage-top-art {
  position: absolute;
  top: max(0px, var(--safe-top, 0px));
  left: 0;
  width: 100%;
  height: auto;
  pointer-events: none;
  z-index: 1;
  -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.65) 68%, transparent 100%);
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.65) 68%, transparent 100%);
}

/* 10. 🌌 Midsummer Starlight (仲夏星河) */
.theme-starlight .silk-static-base {
  background:
    radial-gradient(ellipse 88% 46% at 80% 14%, rgba(124, 140, 255, 0.22) 0%, rgba(124, 140, 255, 0) 70%),
    radial-gradient(ellipse 76% 42% at 16% 24%, rgba(164, 126, 240, 0.16) 0%, rgba(164, 126, 240, 0) 70%),
    radial-gradient(ellipse 80% 44% at 50% 88%, rgba(232, 202, 140, 0.10) 0%, rgba(232, 202, 140, 0) 70%),
    linear-gradient(180deg, #0D1224 0%, #101730 50%, #0A0F1E 100%);
}

.theme-starlight .silk-top-veil {
  opacity: 0;
}

.starlight-stage-top-art {
  position: absolute;
  top: max(0px, var(--safe-top, 0px));
  left: 0;
  width: 100%;
  height: auto;
  min-height: 158px;
  object-fit: cover;
  object-position: right top;
  opacity: 0.96;
  pointer-events: none;
  z-index: 1;
  -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.94) 72%, transparent 100%);
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.94) 72%, transparent 100%);
  @media (prefers-reduced-motion: no-preference) {
    transform: translate3d(calc(var(--px, 0) * -8px), calc(var(--py, 0) * -5px), 0) scale(1.03);
    will-change: transform;
  }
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
