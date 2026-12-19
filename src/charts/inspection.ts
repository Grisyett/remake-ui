import { computed, ref, watch } from 'vue';

/** Dismissing the tooltip must not change the value of the focused slider. */
export function useChartInspection(size: () => number) {
  const index = ref(0);
  const visible = ref(false);
  const selected = computed(() => visible.value ? index.value : null);

  function inspect(next: number): void {
    index.value = next;
    visible.value = true;
  }

  function dismiss(): void {
    visible.value = false;
  }

  function reset(): void {
    dismiss();
    index.value = 0;
  }

  watch(size, count => {
    if (index.value >= count) reset();
  });

  function onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown': inspect(Math.max(0, index.value - 1)); break;
      case 'ArrowRight':
      case 'ArrowUp': inspect(Math.min(size() - 1, index.value + 1)); break;
      case 'Home': inspect(0); break;
      case 'End': inspect(size() - 1); break;
      case 'Escape':
        if (!visible.value) return;
        dismiss();
        event.stopPropagation();
        break;
      default: return;
    }
    event.preventDefault();
  }

  return { index, selected, inspect, dismiss, reset, onKey };
}
