import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

export function useMenu() {
  const open = ref(false);
  const root = ref<HTMLElement | null>(null);
  const menu = ref<HTMLElement | null>(null);
  const trigger = ref<HTMLElement | null>(null);
  async function show() {
    open.value = true;
    await nextTick();
    menu.value?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
  }
  function close(restore = false) {
    open.value = false;
    if (restore) void nextTick(() => trigger.value?.focus());
  }
  function key(event: KeyboardEvent) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); return; }
    const buttons = [...(menu.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement as HTMLElement);
    let index = current;
    if (event.key === 'ArrowDown') index = (current + 1) % buttons.length;
    else if (event.key === 'ArrowUp') index = (current + buttons.length - 1) % buttons.length;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = buttons.length - 1;
    else if (event.key === 'Tab') { close(); return; }
    else return;
    event.preventDefault();
    buttons[index]?.focus();
  }
  function outside(event: PointerEvent) {
    if (open.value && !root.value?.contains(event.target as Node)) close();
  }
  onMounted(() => document.addEventListener('pointerdown', outside));
  onBeforeUnmount(() => document.removeEventListener('pointerdown', outside));
  return { open, root, menu, trigger, show, close, key };
}
