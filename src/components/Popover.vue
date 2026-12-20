<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';
defineProps<{ label: string }>();
const id = useId();
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const open = ref(false);
const position = ref({ top: '0px', left: '0px' });
async function show() {
  if (open.value) { close(); return; }
  open.value = true;
  await nextTick();
  const rect = trigger.value?.getBoundingClientRect();
  panel.value?.showPopover?.();
  const size = panel.value?.getBoundingClientRect();
  if (rect && size) position.value = {
    top: `${Math.max(8, rect.bottom + size.height + 4 <= window.innerHeight ? rect.bottom + 4 : rect.top - size.height - 4)}px`,
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - size.width - 8))}px`,
  };
}
function close(restore = false) {
  try { panel.value?.hidePopover?.(); } catch { /* Already closed or unsupported. */ }
  open.value = false;
  if (restore) void nextTick(() => trigger.value?.focus());
}
function toggle(event: Event) { if ((event as ToggleEvent).newState === 'closed') open.value = false; }
function outside(event: PointerEvent) { if (open.value && !root.value?.contains(event.target as Node)) close(); }
function escape(event: KeyboardEvent) { if (open.value && event.key === 'Escape') { event.preventDefault(); close(true); } }
onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape); });
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); });
</script>
<template>
  <span ref="root" class="rm-popover">
    <button ref="trigger" class="rm-control" type="button" :aria-expanded="open" :aria-controls="id" @click="show">{{ label }}</button>
    <div v-if="open" :id="id" ref="panel" popover="auto" class="rm-popover__panel" :data-rm-motion="componentMotion" :style="position" @toggle="toggle"><slot /></div>
  </span>
</template>
