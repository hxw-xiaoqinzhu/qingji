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
    const cfg = ui.themeConfig;
    const bgRgb = cfg.scrollBgRgb;
    const borderRgb = cfg.scrollBorderRgb;
    const maxBgAlpha = cfg.isDarkSurface ? 0.94 : 0.98;
    const maxBorderAlpha = cfg.scrollBorderAlpha;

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
