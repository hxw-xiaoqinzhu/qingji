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
    const bgRgb = ui.isChristmas ? '21, 25, 35' : '253, 245, 248';
    const borderRgb = ui.isChristmas ? '235, 191, 124' : '220, 153, 170';
    if (progress <= 0.01) {
      return {
        backgroundColor: `rgba(${bgRgb}, 0)`,
        borderBottom: `1px solid rgba(${borderRgb}, 0)`,
      };
    }
    return {
      backgroundColor: `rgba(${bgRgb}, ${(progress * (ui.isChristmas ? 0.94 : 1)).toFixed(3)})`,
      borderBottom: `1px solid rgba(${borderRgb}, ${(progress * (ui.isChristmas ? 0.2 : 0.12)).toFixed(3)})`,
    };
  });

  return {
    scrollTop,
    onPaneScroll,
    headerStyle,
  };
}
