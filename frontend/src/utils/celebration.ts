/**
 * Lightweight 650ms Canvas2D champagne/petal micro-celebration burst
 * triggered when settling a balance or finishing 100% packing checklist.
 * Honors prefers-reduced-motion and auto-removes itself cleanly from DOM.
 */
export function triggerMicroCelebration(colors?: readonly string[]) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    navigator.vibrate?.([10, 24, 14]);
  } catch {
    // ignore
  }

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

  const palette = colors && colors.length > 0 ? colors : ['#EBBF7C', '#EB7660', '#F5CE7A', '#FFFFFF'];
  const ox = W * 0.5;
  const oy = H * 0.52;
  const sparks = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const speed = 2.6 + Math.random() * 4.4;
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.8,
      r: 2.2 + Math.random() * 2.8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: palette[i % palette.length],
      shape: i % 3,
    };
  });

  const t0 = performance.now();
  const duration = 680;
  let last = t0;

  function frame(now: number) {
    const dt = Math.min(2.5, (now - last) / 16.667);
    last = now;
    const p = Math.min(1, (now - t0) / duration);
    ctx!.clearRect(0, 0, W, H);
    const alpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;

    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.14 * dt;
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
      } else {
        ctx!.beginPath();
        ctx!.moveTo(0, -s.r * 1.3);
        ctx!.lineTo(s.r * 0.6, 0);
        ctx!.lineTo(0, s.r * 1.3);
        ctx!.lineTo(-s.r * 0.6, 0);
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
