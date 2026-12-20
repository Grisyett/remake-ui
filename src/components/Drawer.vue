<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { nextTick, ref, useId, watch } from 'vue';
import Button from '../Button.vue';
withDefaults(defineProps<{ title: string; side?: 'left' | 'right' }>(), { side: 'right' });
const open = defineModel<boolean>({ required: true });
const dialog = ref<HTMLDialogElement | null>(null);
const id = useId();
let previous: HTMLElement | null = null;
watch(open, async value => {
  if (value) {
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    await nextTick();
    if (open.value && dialog.value && !dialog.value.open) dialog.value.showModal();
  } else if (dialog.value?.open) dialog.value.close();
}, { immediate: true });
function closed() { open.value = false; void nextTick(() => previous?.focus()); }
</script>
<template>
  <dialog ref="dialog" class="rm-drawer" :data-rm-motion="componentMotion" :class="`rm-drawer--${side}`" :aria-labelledby="id" @close="closed">
    <header class="rm-drawer__header"><h2 :id="id">{{ title }}</h2><Button aria-label="Cerrar" @click="open = false">×</Button></header>
    <div class="rm-drawer__body"><slot /></div>
  </dialog>
</template>
