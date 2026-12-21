import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

export interface SelectionRect { x: number; y: number; width: number; height: number }

/** Track the selected element inside a positioned container, so one indicator can slide between options. */
export function useSelectionIndicator(
  container: Readonly<Ref<HTMLElement | null>>,
  selected: () => HTMLElement | null | undefined,
  sources: readonly (() => unknown)[],
) {
  const rect = ref<SelectionRect | null>(null);
  const ready = ref(false);
  let observer: ResizeObserver | undefined;
  let frame = 0;

  function measure(): void {
    const element = selected();
    rect.value = element && element.offsetWidth > 0
      ? { x: element.offsetLeft, y: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight }
      : null;
  }

  onMounted(() => {
    measure();
    // Slide only after the first placement, so the indicator does not travel in from the corner.
    frame = requestAnimationFrame(() => { ready.value = true; });
    if (typeof ResizeObserver === 'function' && container.value) {
      observer = new ResizeObserver(measure);
      observer.observe(container.value);
    }
  });
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
  });
  watch([...sources], measure, { flush: 'post' });

  return { rect, ready };
}
