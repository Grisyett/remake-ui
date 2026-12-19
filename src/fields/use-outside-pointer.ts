import { watch, type Ref } from 'vue';

export function useOutsidePointer(
  elements: ReadonlyArray<Readonly<Ref<HTMLElement | null>>>,
  active: Readonly<Ref<boolean>>,
  handler: (event: PointerEvent) => void,
): void {
  const onPointerDown = (event: PointerEvent): void => {
    const target = event.target as Node | null;
    if (target && elements.some((element) => element.value?.contains(target))) return;
    handler(event);
  };

  watch(
    active,
    (isActive, _, onCleanup) => {
      if (!isActive || typeof document === 'undefined') return;
      document.addEventListener('pointerdown', onPointerDown, true);
      onCleanup(() => document.removeEventListener('pointerdown', onPointerDown, true));
    },
    { immediate: true },
  );
}
