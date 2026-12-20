<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { computed, nextTick, ref, useId, watch } from 'vue';
import Button from '../Button.vue';
import SearchInput from '../SearchInput.vue';
import type { Item } from './types';
const props = defineProps<{ items: Item[]; label: string }>();
const emit = defineEmits<{ select: [id: string] }>();
const open = defineModel<boolean>({ required: true });
const dialog = ref<HTMLDialogElement | null>(null);
const input = ref<InstanceType<typeof SearchInput> | null>(null);
const query = ref('');
const index = ref(0);
const id = useId();
const filtered = computed(() => props.items.filter(item => item.label.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
const available = computed(() => filtered.value.filter(item => !item.disabled));
let previous: HTMLElement | null = null;
watch(query, () => { index.value = 0; });
watch(available, items => { index.value = Math.max(0, Math.min(index.value, items.length - 1)); });
watch(open, async value => {
  if (value) {
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    query.value = ''; index.value = 0;
    await nextTick();
    if (open.value && dialog.value && !dialog.value.open) { dialog.value.showModal(); input.value?.focus(); }
  } else if (dialog.value?.open) dialog.value.close();
}, { immediate: true });
function close() { open.value = false; void nextTick(() => previous?.focus()); }
function select(item?: Item) { if (item && !item.disabled) { emit('select', item.id); open.value = false; } }
function key(event: KeyboardEvent) {
  if (event.isComposing) return;
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); open.value = false; }
  else if (!(event.target instanceof HTMLInputElement)) return;
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (available.value.length) {
      index.value = (index.value + (event.key === 'ArrowDown' ? 1 : -1) + available.value.length) % available.value.length;
      void nextTick(() => document.getElementById(`${id}-option-${filtered.value.indexOf(available.value[index.value])}`)?.scrollIntoView({ block: 'nearest' }));
    }
  } else if (event.key === 'Enter') { event.preventDefault(); select(available.value[index.value]); }
}
</script>
<template>
  <dialog ref="dialog" class="rm-command" :data-rm-motion="componentMotion" :aria-labelledby="`${id}-title`" @close="close">
    <header><h2 :id="`${id}-title`">{{ label }}</h2><Button aria-label="Cerrar" @click="open = false">×</Button></header>
    <SearchInput ref="input" v-model="query" class="rm-command__search" :label="label" clear-label="Borrar búsqueda" :input-attrs="{ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'true', 'aria-controls': `${id}-list`, 'aria-activedescendant': available[index] ? `${id}-option-${filtered.indexOf(available[index])}` : undefined }" @keydown.capture="key" />
    <ul :id="`${id}-list`" role="listbox" :aria-label="label"><li v-for="(item, i) in filtered" :id="`${id}-option-${i}`" :key="item.id" role="option" :aria-selected="available[index]?.id === item.id" :aria-disabled="item.disabled || undefined" @click="select(item)">{{ item.label }}</li></ul>
    <p v-if="!filtered.length">Sin resultados</p>
  </dialog>
</template>
