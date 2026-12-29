/**
 * Pure Native HTML5 <canvas> 3x Retina Couture Bridal Confirmation Voucher Renderer
 *
 * Key Guarantees:
 * - Zero outer rectangular padding: canvas tightly hugs the card's exact rounded corners (r=26px)
 *   with TRUE alpha transparency outside the rounded border & subtle side ticket-stub notches!
 * - Zero html2canvas dependency: every text run, badge pill, wrapped address/tip line, spotlight tile,
 *   payment progress bar, and festive top banner is mathematically measured and drawn at 3x Retina
 *   with sub-pixel ink-box vertical centering (actualBoundingBoxAscent/Descent).
 * - Couture invitation aesthetic tailored across ALL 12 app themes.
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

interface CouturePalette {
  bgStops: readonly [string, string, string];
  headerWash: readonly [string, string];
  aura1: readonly [string, string];
  aura2: readonly [string, string];
  outerBorder: string;
  innerFrame: string;
  panelBg: string;
  panelBorder: string;
  spotlightGrad: readonly [string, string];
  spotlightBorder: string;
  noticeBg: string;
  noticeBorder: string;
  noticeRail: string;
  divider: string;
  dashed: string;
  titleText: string;
  bodyText: string;
  secondaryText: string;
  mutedText: string;
  accentText: string;
  progressTrack: string;
  progressFill: readonly [string, string];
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

function getCouturePalette(themeId: AppThemeId): CouturePalette {
  const cfg = THEME_MAP[themeId] || THEME_MAP.light;
  const p = cfg.poster;
  const isDark = cfg.isDarkSurface;

  const progressMap: Record<AppThemeId, readonly [string, string]> = {
    light: ['#3F3F46', '#18181B'],
    dark: ['#7C85A0', '#E4E6EE'],
    mint: ['#4DC184', '#2C8F5B'],
    oatmeal: ['#B28C67', '#7A5839'],
    ocean: ['#6C9EC9', '#386690'],
    lavender: ['#9A89C7', '#675596'],
    butter: ['#DDA444', '#A6721A'],
    forest: ['#56A67D', '#D2B47A'],
    sakura: ['#EE80A0', '#C84E72'],
    starlight: ['#7C8CFF', '#E8CA8C'],
    christmas: ['#D65068', '#EBBF7C'],
    cny: ['#DE2328', '#E8A534'],
  };

  if (themeId === 'starlight') {
    return {
      bgStops: ['#121A34', '#162040', '#101730'],
      headerWash: ['rgba(124, 140, 255, 0.16)', 'rgba(18, 26, 52, 0)'],
      aura1: ['rgba(124, 140, 255, 0.22)', 'rgba(124, 140, 255, 0)'],
      aura2: ['rgba(232, 202, 140, 0.14)', 'rgba(232, 202, 140, 0)'],
      outerBorder: 'rgba(190, 202, 255, 0.30)',
      innerFrame: 'rgba(232, 202, 140, 0.18)',
      panelBg: 'rgba(25, 36, 72, 0.78)',
      panelBorder: 'rgba(164, 180, 248, 0.20)',
      spotlightGrad: ['rgba(38, 52, 102, 0.88)', 'rgba(25, 35, 70, 0.88)'],
      spotlightBorder: 'rgba(232, 202, 140, 0.30)',
      noticeBg: 'rgba(23, 33, 66, 0.72)',
      noticeBorder: 'rgba(164, 180, 248, 0.18)',
      noticeRail: '#E8CA8C',
      divider: 'rgba(180, 194, 255, 0.14)',
      dashed: 'rgba(232, 202, 140, 0.32)',
      titleText: '#F6F8FF',
      bodyText: '#EEF1FC',
      secondaryText: '#C5CEE8',
      mutedText: '#93A0C8',
      accentText: '#F2D69A',
      progressTrack: 'rgba(255, 255, 255, 0.10)',
      progressFill: progressMap.starlight,
      pillBg: 'rgba(15, 22, 46, 0.78)',
      pillText: '#F4DAA0',
      pillBorder: 'rgba(232, 202, 140, 0.44)',
      moneyPaid: '#73E0A8',
      moneyDanger: '#FF8696',
      festiveBannerSrc: '/themes/starlight/theme-banner.jpg?v=2',
      festiveScrimTop: 'rgba(10, 16, 36, 0.32)',
      festiveScrimMid: 'rgba(18, 26, 52, 0.18)',
      festiveScrimBot: '#131C38',
      festivePillBg: 'rgba(14, 21, 46, 0.82)',
      festivePillText: '#F4DAA0',
      festivePillBorder: 'rgba(232, 202, 140, 0.50)',
    };
  }

  if (themeId === 'sakura') {
    return {
      bgStops: ['#FFFDFE', '#FFF7FA', '#FDF0F5'],
      headerWash: ['rgba(248, 204, 220, 0.36)', 'rgba(255, 250, 252, 0)'],
      aura1: ['rgba(244, 168, 194, 0.24)', 'rgba(244, 168, 194, 0)'],
      aura2: ['rgba(232, 194, 152, 0.16)', 'rgba(232, 194, 152, 0)'],
      outerBorder: 'rgba(232, 164, 186, 0.58)',
      innerFrame: 'rgba(232, 174, 194, 0.34)',
      panelBg: 'rgba(255, 255, 255, 0.86)',
      panelBorder: 'rgba(242, 204, 218, 0.88)',
      spotlightGrad: ['#FFF3F7', '#FCE8F0'],
      spotlightBorder: 'rgba(232, 168, 190, 0.60)',
      noticeBg: 'rgba(255, 255, 255, 0.82)',
      noticeBorder: 'rgba(242, 206, 220, 0.85)',
      noticeRail: '#E06C88',
      divider: 'rgba(224, 108, 136, 0.12)',
      dashed: 'rgba(224, 108, 136, 0.30)',
      titleText: '#3E202C',
      bodyText: '#422430',
      secondaryText: '#785060',
      mutedText: '#9B7584',
      accentText: '#B84264',
      progressTrack: 'rgba(224, 108, 136, 0.14)',
      progressFill: progressMap.sakura,
      pillBg: 'rgba(255, 248, 251, 0.90)',
      pillText: '#A83E5A',
      pillBorder: 'rgba(224, 108, 136, 0.36)',
      moneyPaid: '#248A5B',
      moneyDanger: '#C93B4E',
      festiveBannerSrc: '/themes/sakura/theme-banner.jpg',
      festiveScrimTop: 'rgba(168, 62, 90, 0.08)',
      festiveScrimMid: 'rgba(255, 250, 252, 0.18)',
      festiveScrimBot: '#FFF8FA',
      festivePillBg: 'rgba(255, 251, 253, 0.90)',
      festivePillText: '#A83E5A',
      festivePillBorder: 'rgba(224, 108, 136, 0.42)',
    };
  }

  if (themeId === 'cny') {
    return {
      bgStops: ['#FFFBF2', '#FFF5E2', '#FDEBD0'],
      headerWash: ['rgba(208, 32, 36, 0.16)', 'rgba(255, 248, 232, 0)'],
      aura1: ['rgba(235, 182, 86, 0.24)', 'rgba(235, 182, 86, 0)'],
      aura2: ['rgba(206, 36, 40, 0.10)', 'rgba(206, 36, 40, 0)'],
      outerBorder: 'rgba(226, 166, 76, 0.85)',
      innerFrame: 'rgba(220, 152, 62, 0.38)',
      panelBg: 'rgba(255, 253, 247, 0.90)',
      panelBorder: 'rgba(234, 182, 96, 0.56)',
      spotlightGrad: ['#FFF4DE', '#FDE8C4'],
      spotlightBorder: 'rgba(224, 158, 66, 0.65)',
      noticeBg: 'rgba(255, 252, 244, 0.86)',
      noticeBorder: 'rgba(234, 182, 96, 0.52)',
      noticeRail: '#C81A1E',
      divider: 'rgba(186, 120, 42, 0.15)',
      dashed: 'rgba(208, 140, 52, 0.42)',
      titleText: '#6E1412',
      bodyText: '#4D1A16',
      secondaryText: '#7D4232',
      mutedText: '#9C6B50',
      accentText: '#C2181B',
      progressTrack: 'rgba(194, 24, 27, 0.12)',
      progressFill: progressMap.cny,
      pillBg: 'rgba(148, 16, 20, 0.86)',
      pillText: '#FFF3D4',
      pillBorder: 'rgba(246, 206, 122, 0.66)',
      moneyPaid: '#248254',
      moneyDanger: '#C61C22',
      festiveBannerSrc: '/themes/cny/theme-banner.jpg',
      festiveScrimTop: 'rgba(136, 12, 16, 0.24)',
      festiveScrimMid: 'rgba(255, 249, 236, 0.12)',
      festiveScrimBot: '#FFF8EA',
      festivePillBg: 'rgba(148, 16, 20, 0.86)',
      festivePillText: '#FFF3D4',
      festivePillBorder: 'rgba(246, 206, 122, 0.68)',
    };
  }

  if (themeId === 'christmas') {
    return {
      bgStops: ['#1B2130', '#202738', '#171C28'],
      headerWash: ['rgba(235, 191, 124, 0.14)', 'rgba(27, 33, 48, 0)'],
      aura1: ['rgba(216, 80, 104, 0.16)', 'rgba(216, 80, 104, 0)'],
      aura2: ['rgba(235, 191, 124, 0.14)', 'rgba(235, 191, 124, 0)'],
      outerBorder: 'rgba(235, 191, 124, 0.36)',
      innerFrame: 'rgba(235, 191, 124, 0.18)',
      panelBg: 'rgba(34, 41, 58, 0.82)',
      panelBorder: 'rgba(235, 191, 124, 0.18)',
      spotlightGrad: ['rgba(46, 52, 72, 0.90)', 'rgba(32, 38, 54, 0.90)'],
      spotlightBorder: 'rgba(235, 191, 124, 0.32)',
      noticeBg: 'rgba(30, 36, 52, 0.76)',
      noticeBorder: 'rgba(235, 191, 124, 0.18)',
      noticeRail: '#EBBF7C',
      divider: 'rgba(235, 191, 124, 0.12)',
      dashed: 'rgba(235, 191, 124, 0.30)',
      titleText: '#FBF5EC',
      bodyText: '#F4EDE4',
      secondaryText: '#CFC5B8',
      mutedText: '#A39A90',
      accentText: '#F0CA8E',
      progressTrack: 'rgba(255, 255, 255, 0.10)',
      progressFill: progressMap.christmas,
      pillBg: 'rgba(20, 24, 36, 0.82)',
      pillText: '#F7D89E',
      pillBorder: 'rgba(235, 191, 124, 0.48)',
      moneyPaid: '#73DBA4',
      moneyDanger: '#FF8696',
      festiveBannerSrc: '/themes/christmas/theme-banner.jpg',
      festiveScrimTop: 'rgba(18, 22, 34, 0.34)',
      festiveScrimMid: 'rgba(27, 33, 48, 0.22)',
      festiveScrimBot: '#1D2333',
      festivePillBg: 'rgba(20, 24, 36, 0.82)',
      festivePillText: '#F7D89E',
      festivePillBorder: 'rgba(235, 191, 124, 0.50)',
    };
  }

  // Daily Luxury Editions (light, dark, mint, oatmeal, ocean, lavender, butter, forest)
  return {
    bgStops: isDark
      ? [p.outerStops[1], p.outerStops[2], p.outerStops[0]]
      : ['#FFFFFF', p.outerStops[1], p.outerStops[0]],
    headerWash: isDark
      ? ['rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0)']
      : [p.totalGrad[0], 'rgba(255, 255, 255, 0)'],
    aura1: p.glow1,
    aura2: p.glow2,
    outerBorder: p.cardStroke,
    innerFrame: isDark ? 'rgba(255, 255, 255, 0.08)' : p.itemStroke,
    panelBg: isDark ? 'rgba(255, 255, 255, 0.055)' : 'rgba(255, 255, 255, 0.88)',
    panelBorder: p.itemStroke,
    spotlightGrad: p.totalGrad,
    spotlightBorder: p.totalStroke,
    noticeBg: isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.84)',
    noticeBorder: p.itemStroke,
    noticeRail: (progressMap[themeId] || progressMap.light)[0],
    divider: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.07)',
    dashed: p.dashLine,
    titleText: p.titleText,
    bodyText: p.itemName,
    secondaryText: p.bioText,
    mutedText: isDark ? '#9BA5BC' : p.footSub,
    accentText: p.priceText,
    progressTrack: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.08)',
    progressFill: progressMap[themeId] || progressMap.light,
    pillBg: p.topPillBg,
    pillText: p.topPillText,
    pillBorder: p.itemStroke,
    moneyPaid: isDark ? '#6ED9A0' : '#248A5B',
    moneyDanger: isDark ? '#FF8090' : '#C93B4E',
    festiveBannerSrc: '',
    festiveScrimTop: '',
    festiveScrimMid: '',
    festiveScrimBot: '',
    festivePillBg: p.topPillBg,
    festivePillText: p.topPillText,
    festivePillBorder: p.itemStroke,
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
      : { bg: '#FEF4E6', text: '#B56D28', dot: '#E0923C', border: 'rgba(224,146,60,0.32)' };
  }
  if (status === 'COMPLETED' && balanceDue > 0) {
    return isDark
      ? { bg: 'rgba(255,122,138,0.18)', text: '#FF94A2', dot: '#FF7A8A', border: 'rgba(255,122,138,0.34)' }
      : { bg: '#FDECEF', text: '#C93B4E', dot: '#E04F62', border: 'rgba(224,79,98,0.28)' };
  }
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
  ctx.fillText(text, drawX, inkBaselineY(ctx, text, centerY));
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
  alignX = 0.74,
  alignY = 0.44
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
  return Number.isInteger(v)
    ? v.toLocaleString('zh-CN')
    : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export async function renderBridalReceiptCanvas(options: BridalReceiptRenderOptions): Promise<string> {
  const { order, themeId, variant = 'receipt' } = options;
  const cfg = THEME_MAP[themeId] || THEME_MAP.light;
  const pal = getCouturePalette(themeId);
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

  const hasEndDate = Boolean(order?.endDate && order.endDate !== order.serviceDate);
  const startDateStr = String(order?.serviceDate || '待确认');
  const endDateStr = hasEndDate ? String(order.endDate) : '';
  const timeText = `${order?.startTime || '--:--'} - ${order?.endTime || '--:--'}`;
  const serviceText = String(order?.serviceType || order?.title || '新娘定制妆造');
  const locationText = String(order?.location || '').trim();
  const clientNameText = String(order?.clientName || '尊贵新娘');
  const extraItems: Array<{ name: string; quantity: number; subtotal: number }> = Array.isArray(order?.extraItems)
    ? order.extraItems
    : [];

  const bannerImg = hasFestiveArt ? await loadImageSafe(pal.festiveBannerSrc) : null;

  // Tight-fit die-cut card dimensions (ZERO outer rectangular margin, 3x Retina = 1080px wide!)
  const DPR = 3;
  const W = 360;
  const CARD_R = 26;
  const padX = 22;
  const contentW = W - padX * 2; // 316
  const innerPadX = 14;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;

  // 1. Measure Centered Studio Title (auto-fit down to 16px before wrapping)
  let studioFontSize = 20;
  mctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  while (studioFontSize > 15.5 && mctx.measureText(studioName).width > contentW - 8) {
    studioFontSize -= 0.5;
    mctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  }
  const studioLineH = Math.ceil(studioFontSize * 1.32);
  const studioLines = wrapTextLines(mctx, studioName, contentW - 8);
  const studioSectionH = studioLines.length * studioLineH + 22; // title + centered ornamental subtitle

  // 2. Measure Bride Name Hero + Single-line Status Seal Pill
  mctx.font = `600 11px ${FONT_STACK}`;
  const statusPillW = Math.ceil(measureInkWidth(mctx, statusInfo.label) + 28);
  const statusPillH = 25;
  const brideMaxW = Math.max(120, contentW - innerPadX * 2 - statusPillW - 12);
  let brideFontSize = 15.5;
  mctx.font = `700 ${brideFontSize}px ${FONT_STACK}`;
  while (brideFontSize > 13 && mctx.measureText(clientNameText).width > brideMaxW) {
    brideFontSize -= 0.5;
    mctx.font = `700 ${brideFontSize}px ${FONT_STACK}`;
  }
  const brideLines = wrapTextLines(mctx, clientNameText, brideMaxW);
  const brideHeroH = Math.max(54, 14 + 14 + brideLines.length * Math.ceil(brideFontSize * 1.35) + 12);

  // 3. Measure 2-Column Date & Time Spotlight Ticket Card
  const spotlightH = hasEndDate ? 72 : 62;

  // 4. Measure Bespoke Service & Venue (+ Extra Items) Editorial Card
  interface DetailRow {
    label: string;
    lines: string[];
    accent?: boolean;
    rowH: number;
  }
  const labelW = 64;
  const valMaxW = contentW - innerPadX * 2 - labelW - 10;
  const rawDetails: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: '定制项目', value: serviceText, accent: true },
  ];
  if (locationText) {
    rawDetails.push({ label: '出妆地点', value: locationText });
  }

  mctx.font = `600 13px ${FONT_STACK}`;
  const detailRows: DetailRow[] = rawDetails.map((d) => {
    const lines = wrapTextLines(mctx, d.value, valMaxW);
    const safeLines = lines.length > 0 ? lines : ['待确认'];
    return {
      label: d.label,
      lines: safeLines,
      accent: d.accent,
      rowH: Math.max(38, safeLines.length * 19 + 18),
    };
  });

  interface MeasuredExtra {
    lines: string[];
    priceText: string;
    rowH: number;
  }
  const measuredExtras: MeasuredExtra[] = [];
  let extrasInnerH = 0;
  if (extraItems.length > 0) {
    for (const item of extraItems) {
      const priceText = `¥${fmtMoney(item.subtotal || 0)}`;
      mctx.font = `600 12.5px ${FONT_STACK}`;
      const priceW = measureInkWidth(mctx, priceText);
      mctx.font = `400 12px ${FONT_STACK}`;
      const nameLines = wrapTextLines(
        mctx,
        `${item.name} × ${item.quantity ?? 1}`,
        contentW - innerPadX * 2 - priceW - 12
      );
      measuredExtras.push({
        lines: nameLines,
        priceText,
        rowH: Math.max(22, nameLines.length * 17.5 + 5),
      });
    }
    extrasInnerH = 12 + 18 + 6 + measuredExtras.reduce((s, r) => s + r.rowH, 0) + 6;
  }

  const serviceBoxH = detailRows.reduce((s, r) => s + r.rowH, 0) + extrasInnerH + 4;

  // 5. Ticket Perforation + Financial Settlement Ledger Height
  const perforationH = 26;
  const ledgerBoxH = 92; // 3 money columns + sleek payment progress bar

  // 6. Measure Pre-Makeup Care Note Box
  let noticeLines: string[] = [];
  let noticeBoxH = 0;
  if (noticeText) {
    mctx.font = `400 11.5px ${FONT_STACK}`;
    noticeLines = wrapTextLines(mctx, noticeText, contentW - innerPadX * 2 - 8);
    noticeBoxH = 12 + 20 + 5 + noticeLines.length * 18.5 + 12;
  }

  // 7. Compute Exact Tight-Fit Card Height
  const bannerH = hasFestiveArt ? 114 : 46;
  const topTitleY = hasFestiveArt ? bannerH - 4 : bannerH + 8;
  const footerH = 44;

  let curY = topTitleY + studioSectionH + 12 + brideHeroH + 10 + spotlightH + 10 + serviceBoxH;
  const notchY = curY + perforationH / 2;
  curY += perforationH + ledgerBoxH;
  if (noticeBoxH > 0) curY += 12 + noticeBoxH;
  curY += 12 + footerH + 10;

  const H = Math.ceil(curY);

  // Allocate Final Tight-Fit Transparent PNG Canvas
  const canvas = document.createElement('canvas');
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(DPR, DPR);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Ensure pure transparent background outside the rounded silhouette
  ctx.clearRect(0, 0, W, H);

  // --- CLIP TO EXACT ROUNDED CARD SILHOUETTE (r = 26px) ---
  ctx.save();
  roundRectPath(ctx, 0.5, 0.5, W - 1, H - 1, CARD_R);
  ctx.clip();

  // 1. Couture Multi-Stop Silk Card Background + Ambient Radial Blooms
  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.65, H);
  bgGrad.addColorStop(0, pal.bgStops[0]);
  bgGrad.addColorStop(0.52, pal.bgStops[1]);
  bgGrad.addColorStop(1, pal.bgStops[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Top Header Silk Wash (Daily themes) or Festive Banner Artwork (Festive themes)
  if (hasFestiveArt) {
    if (bannerImg) {
      drawImageCover(ctx, bannerImg, 0, 0, W, bannerH, 0.76, 0.44);
    } else {
      const fb = ctx.createLinearGradient(0, 0, W, bannerH);
      fb.addColorStop(0, pal.progressFill[0]);
      fb.addColorStop(1, pal.progressFill[1]);
      ctx.fillStyle = fb;
      ctx.fillRect(0, 0, W, bannerH);
    }

    // Silky 4-stop alpha feather scrim blending banner seamlessly into card silk background
    const scrim = ctx.createLinearGradient(0, 0, 0, bannerH + 6);
    scrim.addColorStop(0, pal.festiveScrimTop);
    scrim.addColorStop(0.42, pal.festiveScrimMid);
    scrim.addColorStop(0.84, pal.festiveScrimBot);
    scrim.addColorStop(1, pal.bgStops[0]);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, bannerH + 8);
  } else {
    const wash = ctx.createLinearGradient(0, 0, 0, 128);
    wash.addColorStop(0, pal.headerWash[0]);
    wash.addColorStop(1, pal.headerWash[1]);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, 128);

    // Subtle 4px couture accent ribbon at very top edge
    const rib = ctx.createLinearGradient(0, 0, W, 0);
    rib.addColorStop(0, pal.progressFill[0]);
    rib.addColorStop(1, pal.progressFill[1]);
    ctx.fillStyle = rib;
    ctx.fillRect(0, 0, W, 4);
  }

  // Soft ambient light orbs for depth
  const orb1 = ctx.createRadialGradient(W * 0.88, H * 0.36, 6, W * 0.88, H * 0.36, 175);
  orb1.addColorStop(0, pal.aura1[0]);
  orb1.addColorStop(1, pal.aura1[1]);
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(W * 0.12, H * 0.84, 6, W * 0.12, H * 0.84, 185);
  orb2.addColorStop(0, pal.aura2[0]);
  orb2.addColorStop(1, pal.aura2[1]);
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // Fine Editorial Inner Frame Inset 8.5px (gives authentic luxury wedding invitation feel!)
  roundRectPath(ctx, 8.5, 8.5, W - 17, H - 17, CARD_R - 7);
  ctx.strokeStyle = pal.innerFrame;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // --- ZONE 1: Top Crest Pills + Centered Studio Title ---
  const topPillY = hasFestiveArt ? 16 : 16;
  const topPillH = 22;
  const leftPillText = hasFestiveArt
    ? `${cfg.badge} · ${variant === 'letter' ? '档期确认函' : '电子确认单'}`
    : `${cfg.emoji}  ${variant === 'letter' ? 'BRIDAL RESERVATION' : 'ATELIER VOUCHER'}`;

  ctx.font = `600 10px ${FONT_STACK}`;
  const leftPillW = Math.ceil(measureInkWidth(ctx, leftPillText) + 18);
  roundRectPath(ctx, padX, topPillY, leftPillW, topPillH, 11);
  ctx.fillStyle = hasFestiveArt ? pal.festivePillBg : pal.pillBg;
  ctx.fill();
  ctx.strokeStyle = hasFestiveArt ? pal.festivePillBorder : pal.pillBorder;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = hasFestiveArt ? pal.festivePillText : pal.pillText;
  drawInkCenteredText(ctx, leftPillText, padX + leftPillW / 2, topPillY + topPillH / 2);

  const noText = `NO.${shortReceiptNo}`;
  ctx.font = `600 10px ${FONT_STACK}`;
  const noW = Math.ceil(measureInkWidth(ctx, noText) + 16);
  const noX = W - padX - noW;
  roundRectPath(ctx, noX, topPillY, noW, topPillH, 11);
  ctx.fillStyle = hasFestiveArt ? pal.festivePillBg : pal.pillBg;
  ctx.fill();
  ctx.strokeStyle = hasFestiveArt ? pal.festivePillBorder : pal.pillBorder;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = hasFestiveArt ? pal.festivePillText : pal.mutedText;
  drawInkCenteredText(ctx, noText, noX + noW / 2, topPillY + topPillH / 2);

  // Centered Studio Name + Ornamental Subtitle
  let y = topTitleY;
  ctx.font = `700 ${studioFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = pal.titleText;
  let sy = y + Math.round(studioLineH * 0.52);
  for (const line of studioLines) {
    drawInkCenteredText(ctx, line, W / 2, sy);
    sy += studioLineH;
  }

  // Subtle decorative ornament line + subtitle
  const subTitle = variant === 'letter' ? '专属妆造档期锁定确认函' : '新娘档期确认与收款凭证';
  ctx.font = `500 11px ${FONT_STACK}`;
  const subW = measureInkWidth(ctx, subTitle);
  const subCenterY = sy + 2;
  ctx.fillStyle = pal.mutedText;
  drawInkCenteredText(ctx, subTitle, W / 2, subCenterY);

  const decoGap = 10;
  const decoLen = Math.max(14, Math.min(34, (contentW - subW - decoGap * 2) / 2));
  ctx.strokeStyle = pal.dashed;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W / 2 - subW / 2 - decoGap - decoLen, subCenterY);
  ctx.lineTo(W / 2 - subW / 2 - decoGap, subCenterY);
  ctx.moveTo(W / 2 + subW / 2 + decoGap, subCenterY);
  ctx.lineTo(W / 2 + subW / 2 + decoGap + decoLen, subCenterY);
  ctx.stroke();

  y = topTitleY + studioSectionH + 12;

  // --- ZONE 1B: Bride Welcome Hero Strip + Status Seal ---
  roundRectPath(ctx, padX, y, contentW, brideHeroH, 16);
  ctx.fillStyle = pal.panelBg;
  ctx.fill();
  ctx.strokeStyle = pal.panelBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `500 10.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  drawInkLeftText(ctx, '尊贵预约新娘 · BRIDE', padX + innerPadX, y + 17);

  ctx.font = `700 ${brideFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = pal.titleText;
  const brideLineH = Math.ceil(brideFontSize * 1.35);
  brideLines.forEach((line, idx) => {
    drawInkLeftText(ctx, line, padX + innerPadX, y + 36 + idx * brideLineH);
  });

  // Status Seal Pill on Right (Vertically centered inside Bride Hero Strip)
  const spX = padX + contentW - innerPadX - statusPillW;
  const spY = y + (brideHeroH - statusPillH) / 2;
  roundRectPath(ctx, spX, spY, statusPillW, statusPillH, statusPillH / 2);
  ctx.fillStyle = statusColors.bg;
  ctx.fill();
  ctx.strokeStyle = statusColors.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  const dotCx = spX + 11.5;
  const spMidY = spY + statusPillH / 2;
  ctx.beginPath();
  ctx.arc(dotCx, spMidY, 3, 0, Math.PI * 2);
  ctx.fillStyle = statusColors.dot;
  ctx.fill();
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = statusColors.text;
  drawInkLeftText(ctx, statusInfo.label, dotCx + 8.5, spMidY);

  y += brideHeroH + 10;

  // --- ZONE 2: Signature 2-Column Schedule Spotlight Card (Date | Time) ---
  const spotGrad = ctx.createLinearGradient(padX, y, padX + contentW, y + spotlightH);
  spotGrad.addColorStop(0, pal.spotlightGrad[0]);
  spotGrad.addColorStop(1, pal.spotlightGrad[1]);
  roundRectPath(ctx, padX, y, contentW, spotlightH, 16);
  ctx.fillStyle = spotGrad;
  ctx.fill();
  ctx.strokeStyle = pal.spotlightBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const halfW = contentW / 2;
  // Left Column: Service Date
  const leftCx = padX + halfW / 2;
  ctx.font = `500 10.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  drawInkCenteredText(ctx, '服务日期', leftCx, y + 19);

  if (hasEndDate) {
    ctx.font = `700 13.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.titleText;
    drawInkCenteredText(ctx, startDateStr, leftCx, y + 39);
    ctx.font = `600 11.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.accentText;
    drawInkCenteredText(ctx, `至 ${endDateStr}`, leftCx, y + 56);
  } else {
    ctx.font = `700 15px ${FONT_STACK}`;
    ctx.fillStyle = pal.titleText;
    drawInkCenteredText(ctx, startDateStr, leftCx, y + 42);
  }

  // Center Vertical Divider
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(padX + halfW, y + 14);
  ctx.lineTo(padX + halfW, y + spotlightH - 14);
  ctx.stroke();

  // Right Column: Service Time
  const rightCx = padX + halfW + halfW / 2;
  ctx.font = `500 10.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  drawInkCenteredText(ctx, '服务时段', rightCx, y + 19);
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.fillStyle = pal.titleText;
  drawInkCenteredText(ctx, timeText, rightCx, y + (hasEndDate ? 45 : 42));

  y += spotlightH + 10;

  // --- ZONE 2B: Bespoke Service, Venue & Extra Items Card ---
  roundRectPath(ctx, padX, y, contentW, serviceBoxH, 16);
  ctx.fillStyle = pal.panelBg;
  ctx.fill();
  ctx.strokeStyle = pal.panelBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  let rowY = y + 2;
  detailRows.forEach((row, idx) => {
    const firstCenterY = rowY + 19;
    ctx.font = `400 12px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkLeftText(ctx, row.label, padX + innerPadX, firstCenterY);

    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillStyle = row.accent ? pal.accentText : pal.bodyText;
    row.lines.forEach((line, lIdx) => {
      drawInkRightText(ctx, line, padX + contentW - innerPadX, firstCenterY + lIdx * 19);
    });

    rowY += row.rowH;
    if (idx < detailRows.length - 1 || extrasInnerH > 0) {
      ctx.strokeStyle = pal.divider;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(padX + innerPadX, rowY);
      ctx.lineTo(padX + contentW - innerPadX, rowY);
      ctx.stroke();
    }
  });

  if (extrasInnerH > 0) {
    const ehY = rowY + 18;
    ctx.font = `600 10.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkLeftText(ctx, '加项服务明细', padX + innerPadX, ehY);
    drawInkRightText(ctx, `共 ${extraItems.length} 项`, padX + contentW - innerPadX, ehY);

    let exY = rowY + 36;
    for (const ex of measuredExtras) {
      ctx.font = `400 12px ${FONT_STACK}`;
      ctx.fillStyle = pal.secondaryText;
      ex.lines.forEach((line, lIdx) => {
        drawInkLeftText(ctx, line, padX + innerPadX, exY + lIdx * 17.5);
      });
      ctx.font = `600 12.5px ${FONT_STACK}`;
      ctx.fillStyle = pal.bodyText;
      drawInkRightText(ctx, ex.priceText, padX + contentW - innerPadX, exY);
      exY += ex.rowH;
    }
  }

  y += serviceBoxH;

  // --- ZONE 3: Ticket Perforation Dashed Line (Notches Punched Transparent After Clip!) ---
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = pal.dashed;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(18, notchY);
  ctx.lineTo(W - 18, notchY);
  ctx.stroke();
  ctx.restore();

  y += perforationH;

  // --- ZONE 3B: Refined Financial Settlement Ledger + Payment Progress Hairline ---
  roundRectPath(ctx, padX, y, contentW, ledgerBoxH, 16);
  ctx.fillStyle = pal.panelBg;
  ctx.fill();
  ctx.strokeStyle = pal.panelBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const colW = contentW / 3;
  const totalAmt = Number(order?.totalAmount || 0);
  const depositAmt = Number(order?.depositPaid || 0);
  const balanceAmt = Number(order?.balanceDue || 0);
  const paidPct = totalAmt > 0 ? Math.min(100, Math.max(0, Math.round((depositAmt / totalAmt) * 100))) : 100;

  const moneyCols = [
    { label: '合同总额', value: `¥${fmtMoney(totalAmt)}`, color: pal.titleText },
    { label: '已付金额', value: `¥${fmtMoney(depositAmt)}`, color: pal.moneyPaid },
    { label: '待付尾款', value: `¥${fmtMoney(balanceAmt)}`, color: balanceAmt > 0 ? pal.moneyDanger : pal.moneyPaid },
  ];

  moneyCols.forEach((col, idx) => {
    const cx = padX + colW * idx + colW / 2;
    ctx.font = `400 10.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.mutedText;
    drawInkCenteredText(ctx, col.label, cx, y + 20);

    let fs = 16;
    ctx.font = `700 ${fs}px ${FONT_STACK}`;
    while (fs > 11.5 && measureInkWidth(ctx, col.value) > colW - 12) {
      fs -= 1;
      ctx.font = `700 ${fs}px ${FONT_STACK}`;
    }
    ctx.fillStyle = col.color;
    drawInkCenteredText(ctx, col.value, cx, y + 43);

    if (idx < 2) {
      const divX = padX + colW * (idx + 1);
      ctx.strokeStyle = pal.divider;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(divX, y + 14);
      ctx.lineTo(divX, y + 54);
      ctx.stroke();
    }
  });

  // Payment Progress Hairline Bar inside Ledger
  const barX = padX + innerPadX;
  const barW = contentW - innerPadX * 2;
  const barLabelY = y + 66;
  ctx.font = `500 10px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  drawInkLeftText(ctx, '款项结算进度', barX, barLabelY);
  ctx.font = `600 10px ${FONT_STACK}`;
  ctx.fillStyle = balanceAmt > 0 ? pal.accentText : pal.moneyPaid;
  drawInkRightText(ctx, balanceAmt > 0 ? `已付 ${paidPct}%` : '已全额结清 ✓', barX + barW, barLabelY);

  const barY = y + 77;
  const barH = 4.5;
  roundRectPath(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = pal.progressTrack;
  ctx.fill();

  const fillW = Math.max(barH, (barW * paidPct) / 100);
  const pGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
  pGrad.addColorStop(0, pal.progressFill[0]);
  pGrad.addColorStop(1, pal.progressFill[1]);
  roundRectPath(ctx, barX, barY, fillW, barH, barH / 2);
  ctx.fillStyle = pGrad;
  ctx.fill();

  y += ledgerBoxH;

  // --- ZONE 4: Editorial Pre-Makeup Care Note Card (Left Accent Rail) ---
  if (noticeBoxH > 0) {
    y += 12;
    roundRectPath(ctx, padX, y, contentW, noticeBoxH, 16);
    ctx.fillStyle = pal.noticeBg;
    ctx.fill();
    ctx.strokeStyle = pal.noticeBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Left vertical luxury accent rail
    roundRectPath(ctx, padX + 10, y + 13, 3, noticeBoxH - 26, 1.5);
    ctx.fillStyle = pal.noticeRail;
    ctx.fill();

    const nx = padX + innerPadX + 8;
    ctx.font = `600 11.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.accentText;
    drawInkLeftText(ctx, '✦  妆前温馨贴士', nx, y + 22);

    ctx.font = `400 11.5px ${FONT_STACK}`;
    ctx.fillStyle = pal.secondaryText;
    let ny = y + 43;
    for (const line of noticeLines) {
      if (line) {
        drawInkLeftText(ctx, line, nx, ny);
      }
      ny += 18.5;
    }

    y += noticeBoxH;
  }

  // --- ZONE 4B: Boutique Footer Sign-Off ---
  y += 12;
  ctx.font = `500 10.5px ${FONT_STACK}`;
  ctx.fillStyle = pal.mutedText;
  const footMain = '晴记 · 期待为您呈现最美时刻';
  drawInkCenteredText(ctx, footMain, W / 2, y + 14);
  if (options.studioPhone) {
    ctx.font = `400 10px ${FONT_STACK}`;
    ctx.fillStyle = pal.accentText;
    drawInkCenteredText(ctx, `预约咨询  ${options.studioPhone}`, W / 2, y + 30);
  }

  ctx.restore(); // end main card clip

  // --- PUNCH AUTHENTIC TRANSPARENT SEMICIRCULAR TICKET NOTCHES ON LEFT & RIGHT EDGES ---
  const notchR = 8.5;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(0, notchY, notchR, 0, Math.PI * 2);
  ctx.arc(W, notchY, notchR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- CRISP OUTER HAIRLINE BORDER FOLLOWING BOTH ROUNDED CORNERS & TICKET NOTCHES ---
  ctx.save();
  ctx.strokeStyle = pal.outerBorder;
  ctx.lineWidth = 1;
  // Trace exact outer rounded card border, skipping the two semicircular side notches, and stroke the notch arcs!
  ctx.beginPath();
  // Top-left corner -> Top edge -> Top-right corner -> Right upper edge down to right notch
  ctx.moveTo(0.5, CARD_R);
  ctx.arcTo(0.5, 0.5, CARD_R, 0.5, CARD_R - 0.5);
  ctx.lineTo(W - CARD_R, 0.5);
  ctx.arcTo(W - 0.5, 0.5, W - 0.5, CARD_R, CARD_R - 0.5);
  ctx.lineTo(W - 0.5, notchY - notchR);
  ctx.arc(W, notchY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(W - 0.5, H - CARD_R);
  ctx.arcTo(W - 0.5, H - 0.5, W - CARD_R, H - 0.5, CARD_R - 0.5);
  ctx.lineTo(CARD_R, H - 0.5);
  ctx.arcTo(0.5, H - 0.5, 0.5, H - CARD_R, CARD_R - 0.5);
  ctx.lineTo(0.5, notchY + notchR);
  ctx.arc(0, notchY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL('image/png');
}
