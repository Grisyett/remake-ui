import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

export interface SelectionRect { x: number; y: number; width: number; height: number }

/** Track the selected element inside a positioned container, so one indicator can slide between options. */
export function useSelectionIndicator(
  container: Readonly<Ref<HTMLElement | null>>,
  selected: () => HTMLElement | null | undefined,
  sources: readonly (() => unknown)[],
  options: () => readonly (HTMLElement | null | undefined)[],
) {
  const rect = ref<SelectionRect | null>(null);
  const ready = ref(false);
  let observer: ResizeObserver | undefined;
  let frame = 0;
  let observed = new Set<HTMLElement>();

  function measure(): void {
    const element = selected();
    const next = element && element.offsetWidth > 0
      ? { x: element.offsetLeft, y: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight }
      : null;
    const current = rect.value;
    if (next && current && next.x === current.x && next.y === current.y &&
        next.width === current.width && next.height === current.height) return;
    if (next !== current) rect.value = next;
  }

  function syncObserved(): void {
    if (!observer) return;
    const root = container.value;
    const next = new Set<HTMLElement>();
    if (root) {
      next.add(root);
      for (const option of options()) {
        if (option?.parentElement === root) next.add(option);
      }
    }
    for (const element of observed) {
      if (!next.has(element)) observer.unobserve(element);
    }
    for (const element of next) {
      if (!observed.has(element)) observer.observe(element, { box: 'border-box' });
    }
    observed = next;
  }

  onMounted(() => {
    measure();
    // Slide only after the first placement, so the indicator does not travel in from the corner.
    frame = requestAnimationFrame(() => { ready.value = true; });
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(measure);
      syncObserved();
    }
  });
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
  });
  watch([...sources, container, () => [...options()]], () => {
    syncObserved();
    measure();
  }, { flush: 'post' });

  return { rect, ready };
}
