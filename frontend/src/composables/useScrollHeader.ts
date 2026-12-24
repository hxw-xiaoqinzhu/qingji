import { computed, ref } from 'vue';
import { useUiStore } from '@/stores/ui';

export function useScrollHeader(threshold = 48) {
  const scrollTop = ref(0);
  const ui = useUiStore();

  function onPaneScroll(e: Event) {
    const el = e.target as HTMLElement;
    scrollTop.value = Math.max(0, el.scrollTop || 0);
  }

  const headerStyle = computed(() => {
    const progress = Math.min(1, scrollTop.value / threshold);
    const theme = ui.activeTheme;
    const bgRgb =
      theme === 'christmas'
        ? '21, 25, 35'
        : theme === 'dark'
          ? '11, 12, 16'
          : theme === 'mint'
            ? '243, 250, 245'
            : '247, 247, 249';
    const borderRgb =
      theme === 'christmas'
        ? '235, 191, 124'
        : theme === 'dark'
          ? '255, 255, 255'
          : theme === 'mint'
            ? '78, 179, 124'
            : '24, 24, 27';
    const maxBgAlpha = ui.isDarkSurface ? 0.94 : 0.98;
    const maxBorderAlpha = theme === 'christmas' ? 0.2 : theme === 'dark' ? 0.1 : theme === 'mint' ? 0.14 : 0.08;

    if (progress <= 0.01) {
      return {
        backgroundColor: `rgba(${bgRgb}, 0)`,
        borderBottom: `1px solid rgba(${borderRgb}, 0)`,
      };
    }
    return {
      backgroundColor: `rgba(${bgRgb}, ${(progress * maxBgAlpha).toFixed(3)})`,
      borderBottom: `1px solid rgba(${borderRgb}, ${(progress * maxBorderAlpha).toFixed(3)})`,
    };
  });

  return {
    scrollTop,
    onPaneScroll,
    headerStyle,
  };
}
