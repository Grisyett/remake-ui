import { shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';

const strategies = {
  balanced: ['full', 'condensed', 'menu', 'compact', 'split', 'stacked', 'scroll'],
  labels: ['full', 'condensed', 'menu', 'split', 'compact', 'stacked', 'scroll'],
  actions: ['full', 'condensed', 'split', 'menu', 'compact', 'stacked', 'scroll'],
} as const;
export type HeaderStrategy = keyof typeof strategies;
export type HeaderLayout = typeof strategies.balanced[number];

const features: Record<HeaderLayout, string> = {
  full: '',
  condensed: 'short',
  menu: 'short overflow',
  compact: 'short overflow icons',
  split: 'rows',
  stacked: 'rows short overflow icons',
  scroll: 'rows short overflow icons',
};

export function hasOverflow(layout: HeaderLayout) {
  return features[layout].includes('overflow');
}

function apply(root: HTMLElement, layout: HeaderLayout) {
  root.dataset.layout = layout;
  root.dataset.header = features[layout];
}

export function chooseLayout(strategy: HeaderStrategy, fits: (layout: HeaderLayout) => boolean): HeaderLayout {
  return strategies[strategy].find(layout => layout === 'scroll' || fits(layout)) ?? 'scroll';
}

export function useAdaptiveHeader(
  host: Readonly<Ref<HTMLElement | null>>,
  strategy: MaybeRefOrGetter<HeaderStrategy> = 'balanced',
  groups?: MaybeRefOrGetter<string | undefined>,
): Readonly<Ref<HeaderLayout>> {
  const layout = shallowRef<HeaderLayout>('full');
  watch([host, () => toValue(strategy), () => toValue(groups)], ([element, priority, selector], _, cleanup) => {
    if (!element) return;
    const root = element;
    const targets = () => Array.from(root.querySelectorAll<HTMLElement>(selector || ':scope > [data-header-group]'));

    // Try the real controls synchronously. Only the winning state reaches Vue
    // and the next paint, so no slot is cloned and input state is retained.
    function measure() {
      if (!root.clientWidth) return;
      const boxes = targets();
      const bounds = root.getBoundingClientRect();
      root.setAttribute('data-measuring', '');
      try {
        const winner = chooseLayout(priority, candidate => {
          apply(root, candidate);
          return boxes.every(box => {
            const rect = box.getBoundingClientRect();
            return box.clientWidth > 0 && box.scrollWidth <= box.clientWidth + 1 &&
              rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
          });
        });
        apply(root, winner);
        layout.value = winner;
      } finally {
        root.removeAttribute('data-measuring');
      }
    }

    cleanup(() => {
      delete root.dataset.layout;
      delete root.dataset.header;
    });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    // ResizeObserver fires during layout. Coalesce changes before the next
    // paint instead of resizing observed rows inside the delivery callback.
    let frame = 0;
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    }
    const observer = new ResizeObserver(schedule);
    const mutations = new MutationObserver(schedule);
    const children = new MutationObserver(observeGroups);
    function observeGroups() {
      observer.disconnect();
      mutations.disconnect();
      observer.observe(root);
      for (const target of targets()) {
        observer.observe(target);
        mutations.observe(target, {
          childList: true, characterData: true, subtree: true,
          attributeFilter: ['aria-selected', 'aria-pressed', 'hidden', 'data-header-label'],
        });
      }
      schedule();
    }
    observeGroups();
    children.observe(root, { childList: true });
    document.fonts?.addEventListener('loadingdone', schedule);
    cleanup(() => {
      if (frame) cancelAnimationFrame(frame);
      children.disconnect();
      observer.disconnect();
      mutations.disconnect();
      document.fonts?.removeEventListener('loadingdone', schedule);
    });
  }, { immediate: true, flush: 'post' });
  return layout;
}
