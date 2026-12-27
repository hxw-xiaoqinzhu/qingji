import { reactive } from 'vue';

export interface AdminConfirmOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export interface AdminToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  createdAt: number;
}

let resolver: ((ok: boolean) => void) | null = null;
let toastSeq = 1;
const toastTimers = new Map<number, ReturnType<typeof setTimeout>>();

export const adminDialogState = reactive({
  open: false,
  title: '',
  description: '',
  confirmText: '确认',
  cancelText: '取消',
  destructive: false,
  toasts: [] as AdminToastItem[],
});

export function adminConfirm(options: AdminConfirmOptions): Promise<boolean> {
  if (resolver) {
    resolver(false);
    resolver = null;
  }
  adminDialogState.title = options.title;
  adminDialogState.description = options.description;
  adminDialogState.confirmText = options.confirmText || (options.destructive ? '确认执行' : '确定');
  adminDialogState.cancelText = options.cancelText || '取消';
  adminDialogState.destructive = Boolean(options.destructive);
  adminDialogState.open = true;

  return new Promise<boolean>((resolve) => {
    resolver = resolve;
  });
}

export function resolveAdminConfirm(ok: boolean) {
  adminDialogState.open = false;
  if (resolver) {
    const fn = resolver;
    resolver = null;
    fn(ok);
  }
}

export function dismissAdminToast(id: number) {
  const timer = toastTimers.get(id);
  if (timer) {
    clearTimeout(timer);
    toastTimers.delete(id);
  }
  const idx = adminDialogState.toasts.findIndex((t) => t.id === id);
  if (idx !== -1) adminDialogState.toasts.splice(idx, 1);
}

export function adminToast(message: string, type: 'success' | 'error' | 'info' = 'success') {
  const now = Date.now();
  // Deduplicate identical messages within 2s
  const dup = adminDialogState.toasts.find(
    (t) => t.message === message && t.type === type && now - t.createdAt < 2000
  );
  if (dup) return;

  // Keep toast stack crisp (max 4 visible)
  while (adminDialogState.toasts.length >= 4) {
    const oldest = adminDialogState.toasts[0];
    if (oldest) dismissAdminToast(oldest.id);
    else break;
  }

  const id = toastSeq++;
  adminDialogState.toasts.push({ id, message, type, createdAt: now });
  const timer = setTimeout(() => {
    dismissAdminToast(id);
  }, 3200);
  toastTimers.set(id, timer);
}
