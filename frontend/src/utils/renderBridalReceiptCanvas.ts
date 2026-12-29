/**
 * Pure Native HTML5 <canvas> 3x Retina Bridal Confirmation Receipt Renderer
 *
 * Zero html2canvas dependency! Every single text run, badge pill, wrapped address/tip line,
 * dashed divider, and festive artwork banner is measured and rendered mathematically with
 * sub-pixel ink-box centering (actualBoundingBoxAscent/Descent) so ZERO text ever clips,
 * wraps unexpectedly, or drifts across iOS Safari, iOS PWA, WeChat, Android, and Desktop.
 */

import { THEME_MAP, type AppThemeId } from '@/theme/themes';
import { statusMeta } from '@/utils/format';

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", sans-serif';

export interface BridalReceiptRenderOptions {
  order: any;
  studioName?: string;
  studioPhone?: string | null;
  noticeTemplate?: string;
  themeId: AppThemeId;
  variant?: 'receipt' | 'letter';
}

interface StatusColors {
  bg: string;
  text: string;
  dot: string;
  border: string;
}

interface ReceiptVisualPalette {
  outerStops: readonly [string, string, string, string];
  glow1: readonly [string, string];
  glow2: readonly [string, string];
  cardFill: string;
  cardStroke: string;
  cardShadow: string;
  innerCardFill: string;
  innerCardStroke: string;
  summaryGrad: readonly [string, string];
  summaryStroke: string;
  divider: string;
  dashed: string;
  titleText: string;
  bodyText: string;
  secondaryText: string;
  mutedText: string;
  accentText: string;
  ribbonGrad: readonly [string, string];
  pillBg: string;
  pillText: string;
  pillBorder: string;
  moneyPaid: string;
  moneyDanger: string;
  festiveBannerSrc: string;
  festiveScrimTop: string;
  festiveScrimMid: string;
  festiveScrimBot: string;
  festivePillBg: string;
  festivePillText: string;
  festivePillBorder: string;
}

function getPaletteForTheme(themeId: AppThemeId): ReceiptVisualPalette {
  const cfg = THEME_MAP[themeId] || THEME_MAP.light;
  const p = cfg.poster;
  const isDark = cfg.isDarkSurface;

  const ribbonByTheme: Record<AppThemeId, readonly [string, string]> = {
    light: ['#52525B', '#18181B'],
    dark: ['#6A7188', '#E4E6EE'],
    mint: ['#42B076', '#2C8F5B'],
    oatmeal: ['#A37E5B', '#705034'],
    ocean: ['#6293BF', '#335E86'],
    lavender: ['#9180BE', '#5D4B8C'],
    butter: ['#D49D3D', '#9A6919'],
    forest: ['#4A9571', '#D2B47A'],
    sakura: ['#E87696', '#C84E72'],
    starlight: ['#7C8CFF', '#E8CA8C'],
    christmas: ['#D64D64', '#EBBF7C'],
    cny: ['#DE2328', '#E8A534'],
  };

  let festiveBannerSrc = '';
  let festiveScrimTop = 'rgba(0,0,0,0.18)';
  let festiveScrimMid = 'rgba(0,0,0,0.08)';
  let festiveScrimBot = p.cardFill;
  let festivePillBg = 'rgba(255,255,255,0.88)';
  let festivePillText = p.topPillText;
  let festivePillBorder = 'rgba(255,255,255,0.35)';

  if (themeId === 'christmas') {
    festiveBannerSrc = '/themes/christmas/theme-banner.jpg';
    festiveScrimTop = 'rgba(18, 22, 34, 0.36)';
    festiveScrimMid = 'rgba(26, 32, 46, 0.22)';
    festiveScrimBot = '#1E2433';
    festivePillBg = 'rgba(20, 24, 36, 0.80)';
    festivePillText = '#F7D89E';
    festivePillBorder = 'rgba(235, 191, 124, 0.50)';
  } else if (themeId === 'starlight') {
    festiveBannerSrc = '/themes/starlight/theme-banner.jpg?v=2';
    festiveScrimTop = 'rgba(12, 18, 38, 0.32)';
    festiveScrimMid = 'rgba(20, 28, 54, 0.22)';
    festiveScrimBot = '#17203D';
    festivePillBg = 'rgba(15, 22, 46, 0.80)';
    festivePillText = '#F4DAA0';
    festivePillBorder = 'rgba(232, 202, 140, 0.48)';
  } else if (themeId === 'cny') {
    festiveBannerSrc = '/themes/cny/theme-banner.jpg';
    festiveScrimTop = 'rgba(138, 14, 18, 0.28)';
    festiveScrimMid = 'rgba(255, 249, 236, 0.14)';
    festiveScrimBot = '#FFFAF0';
    festivePillBg = 'rgba(148, 16, 20, 0.84)';
    festivePillText = '#FFF3D4';
    festivePillBorder = 'rgba(246, 206, 122, 0.65)';
  } else if (themeId === 'sakura') {
    festiveBannerSrc = '/themes/sakura/theme-banner.jpg';
    festiveScrimTop = 'rgba(168, 62, 90, 0.10)';
    festiveScrimMid = 'rgba(255, 250, 252, 0.16)';
    festiveScrimBot = '#FFFBFD';
    festivePillBg = 'rgba(255, 250, 252, 0.90)';
    festivePillText = '#A83E5A';
    festivePillBorder = 'rgba(224, 108, 136, 0.38)';
  }

  const cardFillSolid =
    themeId === 'christmas'
      ? '#1E2433'
      : themeId === 'starlight'
        ? '#17203D'
        : themeId === 'cny'
          ? '#FFFAF0'
          : themeId === 'sakura'
            ? '#FFFBFD'
            : isDark
              ? p.cardFill
              : '#FFFFFF';

  const innerCardFill = isDark
    ? themeId === 'starlight'
      ? 'rgba(30, 42, 80, 0.78)'
      : 'rgba(255, 255, 255, 0.055)'
    : themeId === 'cny'
      ? 'rgba(255, 244, 224, 0.74)'
      : p.itemGrad[0];

  return {
    outerStops: p.outerStops,
    glow1: p.glow1,
    glow2: p.glow2,
    cardFill: cardFillSolid,
    cardStroke: p.cardStroke,
    cardShadow: p.cardShadow,
    innerCardFill,
    innerCardStroke: p.itemStroke,
    summaryGrad: p.totalGrad,
    summaryStroke: p.totalStroke,
    divider: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.07)',
    dashed: p.dashLine,
    titleText: p.titleText,
    bodyText: p.itemName,
    secondaryText: p.bioText,
    mutedText: isDark ? '#9BA5C0' : p.footSub,
    accentText: p.priceText,
    ribbonGrad: ribbonByTheme[themeId] || ribbonByTheme.light,
    pillBg: p.topPillBg,
    pillText: p.topPillText,
    pillBorder: p.itemStroke,
    moneyPaid: isDark ? '#6ED9A0' : '#248A5B',
    moneyDanger: isDark ? '#FF8090' : '#C93B4E',
    festiveBannerSrc,
    festiveScrimTop,
    festiveScrimMid,
    festiveScrimBot,
    festivePillBg,
    festivePillText,
    festivePillBorder,
  };
}

function getStatusColors(status: string, balanceDue: number, isDark: boolean): StatusColors {
  if (status === 'CANCELLED') {
    return isDark
      ? { bg: 'rgba(148,163,184,0.16)', text: '#CBD5E1', dot: '#94A3B8', border: 'rgba(148,163,184,0.28)' }
      : { bg: '#F2F3F6', text: '#64748B', dot: '#94A3B8', border: 'rgba(100,116,139,0.22)' };
  }
  if (status === 'RESERVED') {
    return isDark
      ? { bg: 'rgba(245,196,108,0.18)', text: '#F6CE86', dot: '#F5C46C', border: 'rgba(245,196,108,0.34)' }
      : { bg: '#FEF4E6', text: '#B56D28', dot: '#E0923C', border: 'rgba(224,146,60,0.30)' };
  }
  if (status === 'COMPLETED' && balanceDue > 0) {
    return isDark
      ? { bg: 'rgba(255,122,138,0.18)', text: '#FF94A2', dot: '#FF7A8A', border: 'rgba(255,122,138,0.34)' }
      : { bg: '#FDECEF', text: '#C93B4E', dot: '#E04F62', border: 'rgba(224,79,98,0.28)' };
  }
  // LOCKED / SETTLED / COMPLETED (paid)
  return isDark
    ? { bg: 'rgba(110,217,160,0.18)', text: '#7AE2AA', dot: '#6ED9A0', border: 'rgba(110,217,160,0.34)' }
    : { bg: '#EAF8F0', text: '#248A5B', dot: '#34A873', border: 'rgba(52,168,115,0.28)' };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function inkBaselineY(ctx: CanvasRenderingContext2D, text: string, centerY: number): number {
  const m = ctx.measureText(text);
  if (typeof m.actualBoundingBoxAscent === 'number' && typeof m.actualBoundingBoxDescent === 'number') {
    return centerY + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  }
  return centerY + 4;
}

function measureInkWidth(ctx: CanvasRenderingContext2D, text: string): number {
  const m = ctx.measureText(text);
  if (typeof m.actualBoundingBoxLeft === 'number' && typeof m.actualBoundingBoxRight === 'number') {
    return Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
  }
  return m.width;
}

function drawInkCenteredText(ctx: CanvasRenderingContext2D, text: string, centerX: number, centerY: number) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const m = ctx.measureText(text);
  const left = typeof m.actualBoundingBoxLeft === 'number' ? m.actualBoundingBoxLeft : 0;
  const right = typeof m.actualBoundingBoxRight === 'number' ? m.actualBoundingBoxRight : m.width;
  const inkW = left + right;
  const drawX = centerX - inkW / 2 + left;
  const drawY = inkBaselineY(ctx, text, centerY);
  ctx.fillText(text, drawX, drawY);
  ctx.restore();
}

function drawInkLeftText(ctx: CanvasRenderingContext2D, text: string, x: number, centerY: number) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, inkBaselineY(ctx, text, centerY));
  ctx.restore();
}

function drawInkRightText(ctx: CanvasRenderingContext2D, text: string, rightX: number, centerY: number) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right';
  ctx.fillText(text, rightX, inkBaselineY(ctx, text, centerY));
  ctx.restore();
}

/**
 * CJK & Latin safe line wrapper. Respects explicit newlines and wraps cleanly before maxWidth
 * so NO character is EVER truncated or clipped!
 */
function wrapTextLines(ctx: CanvasRenderingContext2D, raw: string, maxWidth: number): string[] {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const ch of Array.from(para)) {
      const candidate = current + ch;
      if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignX = 0.72,
  alignY = 0.5
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = Math.max(0, (iw - sw) * alignX);
  const sy = Math.max(0, (ih - sh) * alignY);
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function fmtMoney(n: number): string {
  const v = Number(n || 0);
  if (!Number.isFinite(v)) return '0';
  return Number.isInteger(v) ? v.toLocaleString('zh-CN') : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export async function renderBridalReceiptCanvas(options: BridalReceiptRenderOptions): Promise<string> {
  const { order, themeId, variant = 'receipt' } = options;
  const cfg = THEME_MAP[themeId] || THEME_MAP.light;
  const pal = getPaletteForTheme(themeId);
  const isDark = cfg.isDarkSurface;
  const hasFestiveArt = Boolean(cfg.hasFestiveArt && pal.festiveBannerSrc);

  const studioName = (options.studioName || '晴记化妆室').trim();
  const noticeText = (options.noticeTemplate || '').trim();
  const statusInfo = statusMeta(order?.status || 'RESERVED', Number(order?.balanceDue || 0));
  const statusColors = getStatusColors(order?.status || 'RESERVED', Number(order?.balanceDue || 0), isDark);

  const rawId = String(order?.id || '').replace(/[^a-zA-Z0-9]/g, '');
  const shortReceiptNo =
    rawId.length >= 6
      ? rawId.slice(-6).toUpperCase()
      : String(order?.serviceDate || '').replace(/-/g, '').slice(2) || '000001';

  const dateText =
    order?.endDate && order.endDate !== order.serviceDate
      ? `${order.serviceDate} 至 ${order.endDate}`
      : String(order?.serviceDate || '待确认');
  const timeText = `${order?.startTime || '--:--'} - ${order?.endTime || '--:--'}`;
  const serviceText = String(order?.serviceType || order?.title || '新娘定制妆造');
  const locationText = String(order?.location || '').trim();
  const clientNameText = String(order?.clientName || '尊贵新娘');
  const extraItems: Array<{ name: string; quantity: number; subtotal: number }> = Array.isArray(order?.extraItems)
    ? order.extraItems
    : [];

  // Wait for festive artwork if applicable
  const bannerImg = hasFestiveArt ? await loadImageSafe(pal.festiveBannerSrc) : null;

  // Logical geometry (375pt wide @ 3x Retina = 1125px!)
  const DPR = 3;
  const W = 375;
  const outerPad = 14;
  const cardX = outerPad;
  const cardY = outerPad;
  const cardW = W - outerPad * 2; // 347
  const innerPad = 18;
  const contentX = cardX + innerPad;
  const contentW = cardW - innerPad * 2; // 311

  // Offscreen measure context
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;

  // 1. Measure Status Pill + Studio Name (auto-fit down to 15px before wrapping to avoid awkward 1-char orphans)
  mctx.font = `600 11.5px ${FONT_STACK}`;
  const statusTextW = measureInkWidth(mctx, statusInfo.label);
  const statusPillW = Math.ceil(statusTextW + 28); // left dot + spacing + padding
  const statusPillH = 26;

  const studioMaxW = Math.max(120, contentW - statusPillW - 12);
  let studioFontSize = 18.5;
  mctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  while (studioFontSize > 15 && mctx.measureText(studioName).width > studioMaxW) {
    studioFontSize -= 0.5;
    mctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  }
  const studioLineH = Math.ceil(studioFontSize * 1.32);
  const studioLines = wrapTextLines(mctx, studioName, studioMaxW);
  const studioBlockH = Math.max(24, studioLines.length * studioLineH) + 20; // title lines + subtitle gap

  // 2. Measure Details Panel Rows
  interface DetailRow {
    label: string;
    lines: string[];
    accent?: boolean;
    rowH: number;
  }
  const detailInnerPadX = 14;
  const labelColW = 66;
  const valueMaxW = contentW - detailInnerPadX * 2 - labelColW - 10;

  const rawDetails: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: '预约新娘', value: clientNameText },
    { label: '服务项目', value: serviceText, accent: true },
    { label: '服务日期', value: dateText },
    { label: '服务时段', value: timeText },
  ];
  if (locationText) {
    rawDetails.push({ label: '服务地点', value: locationText });
  }

  mctx.font = `600 13px ${FONT_STACK}`;
  const detailRows: DetailRow[] = rawDetails.map((d) => {
    const lines = wrapTextLines(mctx, d.value, valueMaxW);
    const safeLines = lines.length > 0 ? lines : ['待确认'];
    const rowH = Math.max(38, safeLines.length * 19 + 18);
    return { label: d.label, lines: safeLines, accent: d.accent, rowH };
  });
  const detailsBoxH = detailRows.reduce((s, r) => s + r.rowH, 0) + 6;

  // 3. Measure Extra Items Box
  interface MeasuredExtra {
    lines: string[];
    priceText: string;
    rowH: number;
  }
  const measuredExtras: MeasuredExtra[] = [];
  let extrasBoxH = 0;
  if (extraItems.length > 0) {
    for (const item of extraItems) {
      const priceText = `¥${fmtMoney(item.subtotal || 0)}`;
      mctx.font = `600 12.5px ${FONT_STACK}`;
      const priceW = measureInkWidth(mctx, priceText);
      mctx.font = `400 12.5px ${FONT_STACK}`;
      const nameLines = wrapTextLines(
        mctx,
        `${item.name} × ${item.quantity ?? 1}`,
        contentW - detailInnerPadX * 2 - priceW - 14
      );
      const rowH = Math.max(24, nameLines.length * 18 + 6);
      measuredExtras.push({ lines: nameLines, priceText, rowH });
    }
    extrasBoxH = 12 + 20 + 8 + measuredExtras.reduce((s, r) => s + r.rowH, 0) + 8;
  }

  // 4. Financial Summary Strip Height
  const summaryBoxH = 68;

  // 5. Measure Pre-Makeup Notice Box
  let noticeLines: string[] = [];
  let noticeBoxH = 0;
  if (noticeText) {
    mctx.font = `400 11.5px ${FONT_STACK}`;
    noticeLines = wrapTextLines(mctx, noticeText, contentW - detailInnerPadX * 2);
    noticeBoxH = 12 + 20 + 6 + noticeLines.length * 18.5 + 12;
  }

  // 6. Compute Exact Total Card & Canvas Height (Zero Clipping Guaranteed!)
  const bannerH = hasFestiveArt ? 104 : 5;
  const topHeaderOffset = hasFestiveArt ? bannerH + 10 : bannerH + 16;
  const dailyTagRowH = hasFestiveArt ? 0 : 28;
  const headerBottomPad = 14;
  const footerH = 44;

  let totalCardContentH =
    topHeaderOffset +
    dailyTagRowH +
    studioBlockH +
    headerBottomPad +
    14 + // gap after dashed divider
    detailsBoxH;

  if (extrasBoxH > 0) totalCardContentH += 12 + extrasBoxH;
  totalCardContentH += 12 + summaryBoxH;
  if (noticeBoxH > 0) totalCardContentH += 12 + noticeBoxH;
  totalCardContentH += 16 + footerH + 6;

  const H = Math.ceil(outerPad * 2 + totalCardContentH);

  // Allocate Final High-DPI Retina Canvas
  const canvas = document.createElement('canvas');
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // --- STEP A: Outer Backdrop Gradient + Ambient Glow Orbs ---
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, pal.outerStops[0]);
  bgGrad.addColorStop(0.35, pal.outerStops[1]);
  bgGrad.addColorStop(0.7, pal.outerStops[2]);
  bgGrad.addColorStop(1, pal.outerStops[3]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const g1 = ctx.createRadialGradient(W * 0.85, H * 0.08, 10, W * 0.85, H * 0.08, 220);
  g1.addColorStop(0, pal.glow1[0]);
  g1.addColorStop(1, pal.glow1[1]);
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.14, H * 0.9, 10, W * 0.14, H * 0.9, 220);
  g2.addColorStop(0, pal.glow2[0]);
  g2.addColorStop(1, pal.glow2[1]);
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // --- STEP B: Main Elevated Voucher Card ---
  const cardH = totalCardContentH;
  ctx.save();
  ctx.shadowColor = pal.cardShadow;
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = pal.cardFill;
  ctx.fill();
  ctx.restore();

  // Clip inside card for top artwork banner / top gradient ribbon
  ctx.save();
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.clip();

  if (hasFestiveArt) {
    if (bannerImg) {
      drawImageCover(ctx, bannerImg, cardX, cardY, cardW, bannerH, 0.75, 0.45);
    } else {
      const fb = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + bannerH);
      fb.addColorStop(0, pal.ribbonGrad[0]);
      fb.addColorStop(1, pal.ribbonGrad[1]);
      ctx.fillStyle = fb;
      ctx.fillRect(cardX, cardY, cardW, bannerH);
    }

    // Smooth seamless alpha scrim fading into cardFill
    const scrim = ctx.createLinearGradient(0, cardY, 0, cardY + bannerH);
    scrim.addColorStop(0, pal.festiveScrimTop);
    scrim.addColorStop(0.5, pal.festiveScrimMid);
    scrim.addColorStop(1, pal.festiveScrimBot);
    ctx.fillStyle = scrim;
    ctx.fillRect(cardX, cardY, cardW, bannerH + 2);

    // Top Festive Pills (Left: Theme Edition Tag, Right: Receipt No)
    const pillY = cardY + 14;
    const pillH = 22;
    const leftBadgeText = `${cfg.badge} · ${variant === 'letter' ? '档期确认函' : '电子确认单'}`;
    ctx.font = `600 10.5px ${FONT_STACK}`;
    const leftBadgeW = Math.ceil(measureInkWidth(ctx, leftBadgeText) + 20);
    roundRectPath(ctx, contentX, pillY, leftBadgeW, pillH, 11);
    ctx.fillStyle = pal.festivePillBg;
    ctx.fill();
    ctx.strokeStyle = pal.festivePillBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.festivePillText;
    drawInkCenteredText(ctx, leftBadgeText, contentX + leftBadgeW / 2, pillY + pillH / 2);

    const noText = `NO.${shortReceiptNo}`;
    ctx.font = `600 10px ${FONT_STACK}`;
    const noW = Math.ceil(measureInkWidth(ctx, noText) + 18);
    const noX = contentX + contentW - noW;
    roundRectPath(ctx, noX, pillY, noW, pillH, 11);
    ctx.fillStyle = pal.festivePillBg;
    ctx.fill();
    ctx.strokeStyle = pal.festivePillBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.festivePillText;
    drawInkCenteredText(ctx, noText, noX + noW / 2, pillY + pillH / 2);
  } else {
    // Daily Themes: Crisp Top Gradient Accent Ribbon
    const ribGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
    ribGrad.addColorStop(0, pal.ribbonGrad[0]);
    ribGrad.addColorStop(1, pal.ribbonGrad[1]);
    ctx.fillStyle = ribGrad;
    ctx.fillRect(cardX, cardY, cardW, bannerH);
  }

  ctx.restore(); // end top clip

  // Crisp outer card stroke
  roundRectPath(ctx, cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1, 24);
  ctx.strokeStyle = pal.cardStroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  // --- STEP C: Editorial Tag Row (Daily Themes Only) ---
  let y = cardY + topHeaderOffset;
  if (!hasFestiveArt) {
    const tagText = `${cfg.emoji}  ${variant === 'letter' ? 'BRIDAL RESERVATION' : 'BOOKING CONFIRMATION'}`;
    ctx.font = `600 10px ${FONT_STACK}`;
    const tagW = Math.ceil(measureInkWidth(ctx, tagText) + 20);
    const tagH = 22;
    roundRectPath(ctx, contentX, y, tagW, tagH, 11);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.strokeStyle = pal.pillBorder;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = pal.pillText;
    drawInkCenteredText(ctx, tagText, contentX + tagW / 2, y + tagH / 2);

    ctx.font = `500 10.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkRightText(ctx, `NO.${shortReceiptNo}`, contentX + contentW, y + tagH / 2);
    y += dailyTagRowH;
  }

  // --- STEP D: Studio Name + Single-Line Non-Wrapping Status Pill ---
  const headerStartY = y;
  ctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = pal.titleText;
  let titleY = headerStartY + Math.round(studioLineH * 0.52);
  for (const line of studioLines) {
    drawInkLeftText(ctx, line, contentX, titleY);
    titleY += studioLineH;
  }
  ctx.font = `400 11.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  const subLabel = variant === 'letter' ? '专属妆造档期锁定确认函' : '档期确认与收款凭证';
  drawInkLeftText(ctx, subLabel, contentX, titleY - 3);

  // Status Pill on Right (Vertically centered with first studio title line)
  const spX = contentX + contentW - statusPillW;
  const spY = headerStartY + 2;
  roundRectPath(ctx, spX, spY, statusPillW, statusPillH, statusPillH / 2);
  ctx.fillStyle = statusColors.bg;
  ctx.fill();
  ctx.strokeStyle = statusColors.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Status Dot + Centered Text
  const dotR = 3.2;
  const dotCx = spX + 12;
  const spCenterY = spY + statusPillH / 2;
  ctx.beginPath();
  ctx.arc(dotCx, spCenterY, dotR, 0, Math.PI * 2);
  ctx.fillStyle = statusColors.dot;
  ctx.fill();

  ctx.font = `600 11.5px ${FONT_STACK}`;
  ctx.fillStyle = statusColors.text;
  drawInkLeftText(ctx, statusInfo.label, dotCx + dotR + 6, spCenterY);

  y = headerStartY + studioBlockH + headerBottomPad;

  // Dashed divider
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = pal.dashed;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();
  ctx.restore();

  y += 14;

  // --- STEP E: Booking Details Card ---
  roundRectPath(ctx, contentX, y, contentW, detailsBoxH, 16);
  ctx.fillStyle = pal.innerCardFill;
  ctx.fill();
  ctx.strokeStyle = pal.innerCardStroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  let rowY = y + 3;
  detailRows.forEach((row, idx) => {
    const firstLineCenterY = rowY + 19;
    ctx.font = `400 12.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkLeftText(ctx, row.label, contentX + detailInnerPadX, firstLineCenterY);

    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillStyle = row.accent ? pal.accentText : pal.bodyText;
    row.lines.forEach((line, lIdx) => {
      drawInkRightText(ctx, line, contentX + contentW - detailInnerPadX, firstLineCenterY + lIdx * 19);
    });

    rowY += row.rowH;
    if (idx < detailRows.length - 1) {
      ctx.strokeStyle = pal.divider;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(contentX + detailInnerPadX, rowY);
      ctx.lineTo(contentX + contentW - detailInnerPadX, rowY);
      ctx.stroke();
    }
  });

  y += detailsBoxH;

  // --- STEP F: Extra Items Card (if any) ---
  if (extrasBoxH > 0) {
    y += 12;
    roundRectPath(ctx, contentX, y, contentW, extrasBoxH, 16);
    ctx.fillStyle = pal.innerCardFill;
    ctx.fill();
    ctx.strokeStyle = pal.innerCardStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    const ehY = y + 21;
    ctx.font = `600 11px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkLeftText(ctx, '加项服务明细', contentX + detailInnerPadX, ehY);
    drawInkRightText(ctx, `共 ${extraItems.length} 项`, contentX + contentW - detailInnerPadX, ehY);

    let exY = y + 40;
    for (const ex of measuredExtras) {
      ctx.font = `400 12.5px ${FONT_STACK}`;
      ctx.fillStyle = pal.secondaryText;
      ex.lines.forEach((line, lIdx) => {
        drawInkLeftText(ctx, line, contentX + detailInnerPadX, exY + lIdx * 18);
      });
      ctx.font = `600 12.5px ${FONT_STACK}`;
      ctx.fillStyle = pal.bodyText;
      drawInkRightText(ctx, ex.priceText, contentX + contentW - detailInnerPadX, exY);
      exY += ex.rowH;
    }

    y += extrasBoxH;
  }

  // --- STEP G: 3-Column Financial Summary Strip ---
  y += 12;
  const sumGrad = ctx.createLinearGradient(contentX, y, contentX + contentW, y + summaryBoxH);
  sumGrad.addColorStop(0, pal.summaryGrad[0]);
  sumGrad.addColorStop(1, pal.summaryGrad[1]);
  roundRectPath(ctx, contentX, y, contentW, summaryBoxH, 16);
  ctx.fillStyle = sumGrad;
  ctx.fill();
  ctx.strokeStyle = pal.summaryStroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  const colW = contentW / 3;
  const totalAmt = Number(order?.totalAmount || 0);
  const depositAmt = Number(order?.depositPaid || 0);
  const balanceAmt = Number(order?.balanceDue || 0);

  const moneyCols = [
    { label: '合同总价', value: `¥${fmtMoney(totalAmt)}`, color: pal.titleText },
    { label: '已付金额', value: `¥${fmtMoney(depositAmt)}`, color: pal.moneyPaid },
    { label: '待付尾款', value: `¥${fmtMoney(balanceAmt)}`, color: balanceAmt > 0 ? pal.moneyDanger : pal.moneyPaid },
  ];

  moneyCols.forEach((col, idx) => {
    const cx = contentX + colW * idx + colW / 2;
    ctx.font = `400 10.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkCenteredText(ctx, col.label, cx, y + 22);

    // Auto-scale font size slightly if figure is very long so it NEVER touches dividers!
    let fontSize = 16;
    ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
    while (fontSize > 11.5 && measureInkWidth(ctx, col.value) > colW - 14) {
      fontSize -= 1;
      ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
    }
    ctx.fillStyle = col.color;
    drawInkCenteredText(ctx, col.value, cx, y + 46);

    if (idx < 2) {
      const divX = contentX + colW * (idx + 1);
      ctx.strokeStyle = pal.divider;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(divX, y + 14);
      ctx.lineTo(divX, y + summaryBoxH - 14);
      ctx.stroke();
    }
  });

  y += summaryBoxH;

  // --- STEP H: Pre-Makeup Notice Tips Box (if any) ---
  if (noticeBoxH > 0) {
    y += 12;
    roundRectPath(ctx, contentX, y, contentW, noticeBoxH, 16);
    ctx.fillStyle = pal.innerCardFill;
    ctx.fill();
    ctx.strokeStyle = pal.innerCardStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = `600 11.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.accentText;
    drawInkLeftText(ctx, '✦  妆前温馨提示', contentX + detailInnerPadX, y + 22);

    ctx.font = `400 11.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.secondaryText;
    let ny = y + 43;
    for (const line of noticeLines) {
      if (line) {
        drawInkLeftText(ctx, line, contentX + detailInnerPadX, ny);
      }
      ny += 18.5;
    }

    y += noticeBoxH;
  }

  // --- STEP I: Elegant Footer Stamp ---
  y += 16;
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = pal.dashed;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, y);
  ctx.lineTo(contentX + contentW, y);
  ctx.stroke();
  ctx.restore();

  ctx.font = `400 10.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  const footText = options.studioPhone
    ? `由「晴记」出具 · 预约咨询 ${options.studioPhone}`
    : '由「晴记」出具 · 期待为您呈现最美时刻';
  drawInkCenteredText(ctx, footText, contentX + contentW / 2, y + 24);

  return canvas.toDataURL('image/png');
}
