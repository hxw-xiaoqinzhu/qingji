/**
 * High-craft Theme-Aware Micro-Celebration & Tactile Feedback Bus
 * Fires compositor-friendly Canvas2D celebration particles (petals / stars / gold foil / snow)
 * AND notifies AmbientSilkBackground to emit an ambient wave (e.g. wishing meteors / sakura flurry).
 */
export function triggerHaptic(pattern: number | number[] = 12) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // ignore unsupported platforms
  }
}

export interface CelebrateOptions {
  colors?: readonly string[];
  originX?: number;
  originY?: number;
  theme?: string;
  count?: number;
}

const THEME_PALETTES: Record<string, readonly string[]> = {
  sakura: ['#FFBDD2', '#F48FB1', '#FFF0F5', '#F6D092'],
  starlight: ['#A8B8FF', '#F8DF9C', '#FFFFFF', '#7C8CFF'],
  cny: ['#F7D276', '#E8382C', '#FFF3D4', '#FF9F4A'],
  christmas: ['#F4CE86', '#DA586E', '#FFFFFF', '#72C298'],
  forest: ['#E2C282', '#90C4A4', '#FFF5DC', '#C9A258'],
  ocean: ['#78B8F4', '#B8E0FF', '#FFFFFF', '#6492D8'],
  lavender: ['#C4A8F8', '#E8D8FF', '#FFFFFF', '#987CD8'],
  butter: ['#F5C45E', '#FFE6A8', '#FFFFFF', '#D99B38'],
  mint: ['#6EC994', '#BCE8CD', '#FFFFFF', '#4EA874'],
};

export function triggerMicroCelebration(arg?: readonly string[] | CelebrateOptions) {
  if (typeof window === 'undefined') return;
  triggerHaptic([10, 24, 14]);

  const opts: CelebrateOptions = Array.isArray(arg)
    ? { colors: arg as readonly string[] }
    : ((arg as CelebrateOptions | undefined) || {});
  const activeTheme = opts.theme || document.documentElement.dataset.theme || 'light';

  // Notify ambient canvas so festive themes can also emit wish shooting stars / sakura burst / fireworks
  try {
    window.dispatchEvent(
      new CustomEvent('qingji:celebrate', {
        detail: {
          theme: activeTheme,
          originX: opts.originX,
          originY: opts.originY,
        },
      })
    );
  } catch {
    // ignore
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const palette =
    opts.colors && opts.colors.length > 0
      ? opts.colors
      : THEME_PALETTES[activeTheme] || ['#EBBF7C', '#EB7660', '#F5CE7A', '#FFFFFF'];

  const ox = typeof opts.originX === 'number' ? opts.originX : W * 0.5;
  const oy = typeof opts.originY === 'number' ? opts.originY : H * 0.52;
  const total = opts.count || 34;

  const sparks = Array.from({ length: total }, (_, i) => {
    const angle = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const speed = 2.4 + Math.random() * 4.8;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.1,
      r: 2.4 + Math.random() * 3.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      color: palette[i % palette.length],
      shape: activeTheme === 'sakura' ? 3 : activeTheme === 'starlight' ? 2 : i % 3,
    };
  });

  const t0 = performance.now();
  const duration = 760;
  let last = t0;

  function frame(now: number) {
    const dt = Math.min(2.5, (now - last) / 16.667);
    last = now;
    const p = Math.min(1, (now - t0) / duration);
    ctx!.clearRect(0, 0, W, H);
    const alpha = p < 0.18 ? p / 0.18 : Math.pow(1 - (p - 0.18) / 0.82, 1.15);

    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.13 * dt;
      s.vx *= Math.pow(0.96, dt);
      s.rot += s.vrot * dt;

      ctx!.save();
      ctx!.globalAlpha = Math.max(0, alpha);
      ctx!.translate(s.x, s.y);
      ctx!.rotate(s.rot);
      ctx!.fillStyle = s.color;

      if (s.shape === 0) {
        ctx!.beginPath();
        ctx!.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx!.fill();
      } else if (s.shape === 1) {
        ctx!.fillRect(-s.r, -s.r * 0.55, s.r * 2, s.r * 1.1);
      } else if (s.shape === 2) {
        // 4-point luminous diamond star
        ctx!.beginPath();
        const r = s.r * 1.5;
        ctx!.moveTo(0, -r);
        ctx!.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
        ctx!.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
        ctx!.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
        ctx!.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
        ctx!.closePath();
        ctx!.fill();
      } else {
        // Notched sakura petal
        const r = s.r * 1.35;
        ctx!.beginPath();
        ctx!.moveTo(0, r);
        ctx!.bezierCurveTo(-r, r * 0.2, -r * 0.9, -r * 0.85, -r * 0.2, -r);
        ctx!.lineTo(0, -r * 0.65);
        ctx!.lineTo(r * 0.2, -r);
        ctx!.bezierCurveTo(r * 0.9, -r * 0.85, r, r * 0.2, 0, r);
        ctx!.closePath();
        ctx!.fill();
      }
      ctx!.restore();
    }

    if (p < 1) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(frame);
}
