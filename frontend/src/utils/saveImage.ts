/**
 * Maximum-Compatibility Image Saver for H5 / iOS Safari / iOS PWA (.mobileconfig) / WeChat / Android / Desktop
 *
 * Strategy:
 * 1. Decode dataUrl into a true binary Blob + File synchronously (never relies on fetch('data:...') which some WebViews restrict).
 * 2. On mobile (iOS Safari, iOS Standalone PWA, Android) outside WeChat:
 *    Prefer navigator.share({ files: [file] }) -> opens native OS Share Sheet ("存储图像" directly to Photos / "发送给微信好友").
 * 3. On Desktop & non-share Android Chrome:
 *    Use Blob ObjectURL (<a download href="blob:...">) instead of giant base64 data: URLs.
 * 4. On WeChat WebView or older iOS WebViews where both Share API and <a download> are blocked:
 *    Return 'longpress' so the UI opens a full-screen saveable <img> lightbox where native long-press Save works 100%.
 */

export type SaveImageMethod = 'shared' | 'downloaded' | 'longpress' | 'cancelled';

export interface SaveImageResult {
  method: SaveImageMethod;
  blobUrl?: string;
}

export function detectImageSaveEnv() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform || '' : '';
  const maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;

  const isWeChat = /MicroMessenger/i.test(ua);
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);
  const isStandalonePWA =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true);

  return { isWeChat, isIOS, isAndroid, isMobile, isStandalonePWA };
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const header = parts[0] || '';
  const base64 = parts[1] || '';
  const mimeMatch = header.match(/data:([^;]+);/i);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|\r\n]+/g, '-')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned) return 'qingji-image.png';
  return cleaned.endsWith('.png') || cleaned.endsWith('.jpg') ? cleaned : `${cleaned}.png`;
}

export async function saveDataUrlImage(options: {
  dataUrl: string;
  filename: string;
  title?: string;
}): Promise<SaveImageResult> {
  const { dataUrl, title } = options;
  if (!dataUrl) return { method: 'longpress' };

  const safeName = sanitizeFilename(options.filename);
  const blob = dataUrlToBlob(dataUrl);
  const env = detectImageSaveEnv();

  // Tier 1: Mobile Native OS Share Sheet (iOS Safari, iOS Standalone PWA, Android Chrome)
  // Gives iPhone users one-tap "存储图像" (Save to Photos) AND one-tap "微信" forwarding!
  if (env.isMobile && !env.isWeChat && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], safeName, { type: blob.type || 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;

      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: title || safeName,
        });
        return { method: 'shared' };
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled' };
      }
      // Otherwise fall through gracefully to next tier
    }
  }

  // Tier 2: WeChat or iOS Standalone PWA / iOS Safari without Web Share ->
  // <a download> is silently ignored or broken in these WebViews, so guide user cleanly to full-screen long-press save!
  if (env.isWeChat || env.isIOS) {
    return { method: 'longpress' };
  }

  // Tier 3: Desktop & Android browsers -> Blob ObjectURL download (much more reliable than base64 data URI)
  try {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {
        // ignore
      }
    }, 20000);
    return { method: 'downloaded', blobUrl };
  } catch {
    return { method: 'longpress' };
  }
}
