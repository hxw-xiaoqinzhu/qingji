import { onBeforeUnmount, onMounted, type Ref } from 'vue';

interface AdminShortcutOptions {
  searchRef?: Ref<HTMLInputElement | null>;
  onRefresh?: () => void;
}

function isEditableTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/**
 * Desktop power-user keyboard shortcuts:
 * - `/` focuses the page search input
 * - `r` refreshes current view data (when not typing in a field or holding modifiers)
 */
export function useAdminShortcuts(options: AdminShortcutOptions) {
  function onKeydown(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isEditableTarget(e.target)) return;
    // Ignore when any modal dialog is open
    if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;

    if (e.key === '/' && options.searchRef?.value) {
      e.preventDefault();
      options.searchRef.value.focus();
      options.searchRef.value.select();
    } else if (e.key.toLowerCase() === 'r' && options.onRefresh) {
      e.preventDefault();
      options.onRefresh();
    }
  }

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
}
