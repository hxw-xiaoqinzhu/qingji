import dayjs from 'dayjs';
import type { OrderStatus } from '@/types';

/**
 * Unified Low-Saturation Pale Pastel Status System
 * Eliminates harsh green/yellow/red rainbow clashes across itinerary & detail cards.
 */
export function statusMeta(status: OrderStatus, balanceDue = 0) {
  if (status === 'CANCELLED') {
    return {
      label: '已取消',
      textClass: 'text-status-rest-text',
      bgClass: 'bg-status-rest-bg',
      dotClass: 'bg-ink-muted',
      ribbonClass: 'bg-ink-muted/40',
    };
  }
  if (status === 'SETTLED') {
    return {
      label: '已结清',
      textClass: 'text-status-locked-text',
      bgClass: 'bg-status-locked-bg',
      dotClass: 'bg-status-locked-text',
      ribbonClass: 'bg-status-locked-text/60',
    };
  }
  if (status === 'COMPLETED' && balanceDue > 0) {
    return {
      label: '待收尾款',
      textClass: 'text-status-danger-text',
      bgClass: 'bg-status-danger-bg',
      dotClass: 'bg-status-danger-text',
      ribbonClass: 'bg-status-danger-text/80',
    };
  }
  if (status === 'COMPLETED') {
    return {
      label: '已完成',
      textClass: 'text-status-rest-text',
      bgClass: 'bg-status-rest-bg',
      dotClass: 'bg-ink-muted',
      ribbonClass: 'bg-ink-muted/45',
    };
  }
  if (status === 'LOCKED') {
    return {
      label: '已锁档',
      textClass: 'text-brand-deep',
      bgClass: 'bg-brand-soft',
      dotClass: 'bg-brand',
      ribbonClass: 'bg-brand',
    };
  }
  return {
    label: '待确认',
    textClass: 'text-status-reserved-text',
    bgClass: 'bg-status-reserved-bg',
    dotClass: 'bg-status-reserved-text',
    ribbonClass: 'bg-status-reserved-text/75',
  };
}

/**
 * Semantic Theme-Adaptive Client Initial Avatar (Adapts seamlessly across White / Dark / Mint / Christmas)
 */
export function serviceCategoryVisual(serviceType: string) {
  const s = serviceType || '';
  if (s.includes('全天')) {
    return { badge: '高定全天', avatarBg: 'bg-brand-soft text-brand-deep' };
  }
  if (s.includes('早妆') || s.includes('半天')) {
    return { badge: '晨光早妆', avatarBg: 'bg-brand-soft text-brand-deep' };
  }
  if (s.includes('领证') || s.includes('轻婚纱')) {
    return { badge: '甜美领证', avatarBg: 'bg-brand-soft text-brand-deep' };
  }
  return { badge: '定制妆造', avatarBg: 'bg-brand-soft text-brand-deep' };
}

export function getRelativeDayLabel(serviceDate: string): string {
  const today = dayjs().startOf('day');
  const target = dayjs(serviceDate).startOf('day');
  const diff = target.diff(today, 'day');
  if (diff === 0) return '今日出妆';
  if (diff === 1) return '明日出妆';
  if (diff === 2) return '后天出妆';
  if (diff > 2) return `还有 ${diff} 天`;
  return `已履约`;
}

export function getGreetingByHour(): string {
  const h = new Date().getHours();
  if (h < 6) return '星光早妆人，辛苦啦';
  if (h < 11) return '早安，愿今天底妆清透服帖';
  if (h < 14) return '午安，记得喝水小憩片刻';
  if (h < 19) return '下午好，美好妆造正在发生';
  return '晚安，整理完刷具早点休息';
}

export function subtractMinutes(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  let total = (h || 0) * 60 + (m || 0) - minutes;
  let prefix = '';
  if (total < 0) {
    total += 24 * 60;
    prefix = '前夜 ';
  }
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${prefix}${hh}:${mm}`;
}

export function downloadSingleOrderIcs(order: {
  id: string;
  clientName: string;
  serviceType: string;
  serviceDate: string;
  endDate?: string | null;
  startTime: string;
  endTime: string;
  location: string;
  notes: string;
}) {
  const escapeIcs = (s: string) =>
    String(s || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');

  const dtStart = `${order.serviceDate.replace(/-/g, '')}T${order.startTime.replace(':', '')}00`;
  const dtEnd = `${(order.endDate || order.serviceDate).replace(/-/g, '')}T${order.endTime.replace(':', '')}00`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QingJi//CN',
    'BEGIN:VEVENT',
    `UID:${order.id}@qingji`,
    `DTSTART;TZID=Asia/Shanghai:${dtStart}`,
    `DTEND;TZID=Asia/Shanghai:${dtEnd}`,
    `SUMMARY:${escapeIcs(`${order.clientName} · ${order.serviceType}`)}`,
    `LOCATION:${escapeIcs(order.location || '待定地点')}`,
    `DESCRIPTION:${escapeIcs(order.notes || '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${order.serviceDate}-${order.clientName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
