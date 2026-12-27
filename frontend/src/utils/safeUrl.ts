/**
 * Sanitize phone numbers for safe tel: hrefs (strips control chars & injection vectors).
 */
export function safeTelHref(phone?: string | null): string | undefined {
  if (!phone) return undefined;
  const cleaned = String(phone).replace(/[^0-9+*#,-]/g, '').trim();
  if (!cleaned) return undefined;
  return `tel:${cleaned}`;
}

/**
 * Escape HTML special characters before interpolating user data into HTML strings (e.g. ECharts tooltips).
 */
export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
