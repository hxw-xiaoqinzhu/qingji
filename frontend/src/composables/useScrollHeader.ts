import { computed, ref, type CSSProperties } from 'vue';

export function useScrollHeader(threshold = 40) {
  const scrollTop = ref(0);

  function onPaneScroll(e: Event) {
    const el = e.target as HTMLElement | null;
    if (!el) return;
    const top = Math.max(0, el.scrollTop || 0);
    scrollTop.value = top;

    // Smoothly dissolve scrolling cards into the continuous theme backdrop at the top edge
    // of .scroll-pane so top artwork & gradients NEVER get chopped by an opaque header slab.
    const progress = Math.min(1, top / threshold);
    if (progress > 0.02) {
      const fadePx = Math.round(6 + progress * 18); // 6px -> 24px silky feather
      el.classList.add('is-scrolled-top');
      el.style.setProperty('--pane-fade-h', `${fadePx}px`);
    } else {
      el.classList.remove('is-scrolled-top');
      el.style.removeProperty('--pane-fade-h');
    }
  }

  // Keep <header> seamlessly transparent over the full-bleed theme backdrop across ALL 12 themes
  const headerStyle = computed<CSSProperties>(() => ({
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    borderBottomColor: 'transparent',
  }));

  return {
    scrollTop,
    onPaneScroll,
    headerStyle,
  };
}
