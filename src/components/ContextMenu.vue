<script setup lang="ts">
import { useId } from 'vue';
import type { Item } from './types';
import { useMenu } from './useMenu';
defineProps<{ items: Item[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const id = useId();
const { open, root, menu, trigger, show, close, key } = useMenu();
function select(item: Item) { if (!item.disabled) { emit('select', item.id); close(true); } }
function triggerKey(event: KeyboardEvent) { if (event.shiftKey && event.key === 'F10') { event.preventDefault(); void show(); } }
</script>
<template>
  <div ref="root" class="rm-menu-root">
    <button ref="trigger" type="button" class="rm-control" aria-haspopup="menu" :aria-expanded="open" :aria-controls="id" @click="open ? close() : show()" @contextmenu.prevent="show" @keydown="triggerKey"><slot>Menú contextual</slot></button>
    <div v-if="open" :id="id" ref="menu" role="menu" class="rm-menu" aria-label="Menú contextual" @keydown="key"><button v-for="item in items" :key="item.id" type="button" role="menuitem" tabindex="-1" :disabled="item.disabled" @click="select(item)">{{ item.label }}</button></div>
  </div>
</template>
