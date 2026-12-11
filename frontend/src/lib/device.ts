const DEVICE_ID_KEY = 'qj_device_id';

export function getPersistentDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 24)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return 'ephemeral-device';
  }
}

function detectIphoneModel(): string {
  const w = Math.min(window.screen.width, window.screen.height);
  const h = Math.max(window.screen.width, window.screen.height);
  const dpr = Math.round(window.devicePixelRatio || 2);

  if (w === 440 && h === 956 && dpr === 3) return 'iPhone 16 Pro Max';
  if (w === 402 && h === 874 && dpr === 3) return 'iPhone 16 Pro';
  if (w === 430 && h === 932 && dpr === 3) return 'iPhone 14/15/16 Plus/Max';
  if (w === 393 && h === 852 && dpr === 3) return 'iPhone 14/15/16 Pro';
  if (w === 390 && h === 844 && dpr === 3) return 'iPhone 12/13/14';
  if (w === 428 && h === 926 && dpr === 3) return 'iPhone 12/13/14 Plus/Max';
  if (w === 375 && h === 812 && dpr === 3) return 'iPhone X/XS/12/13 mini';
  if (w === 414 && h === 896) return dpr === 3 ? 'iPhone XS/11 Pro Max' : 'iPhone XR/11';
  if (w === 375 && h === 667) return 'iPhone SE/8';
  return 'iPhone';
}

export function getFriendlyDeviceName(): string {
  try {
    const ua = navigator.userAgent || '';
    const lower = ua.toLowerCase();
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as any).standalone);

    let os = '未知设备';
    if (lower.includes('iphone')) {
      os = detectIphoneModel();
    } else if (lower.includes('ipad') || (lower.includes('macintosh') && navigator.maxTouchPoints > 1)) {
      os = 'iPad';
    } else if (lower.includes('android')) {
      const m = ua.match(/Android\s[\d.]+;\s*([^;)]+)/i);
      const model = m?.[1]?.replace(/Build\/.*/i, '').trim();
      os = model && model.length <= 24 ? `Android (${model})` : 'Android';
    } else if (lower.includes('mac os') || lower.includes('macintosh')) {
      os = 'macOS';
    } else if (lower.includes('windows')) {
      os = 'Windows';
    } else if (lower.includes('linux')) {
      os = 'Linux';
    }

    let client = '浏览器';
    if (isStandalone) {
      client = '桌面PWA';
    } else if (lower.includes('micromessenger')) {
      client = '微信内置';
    } else if (lower.includes('edg/')) {
      client = 'Edge';
    } else if (lower.includes('chrome/') && !lower.includes('edg/')) {
      client = 'Chrome';
    } else if (lower.includes('safari/') && !lower.includes('chrome/')) {
      client = 'Safari';
    } else if (lower.includes('firefox/')) {
      client = 'Firefox';
    }

    return `${os} · ${client}`;
  } catch {
    return '未知设备';
  }
}
