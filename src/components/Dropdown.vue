<script setup lang="ts">
import { useId } from 'vue';
import type { Item } from './types';
import { useMenu } from './useMenu';
defineProps<{ label: string; items: Item[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const id = useId();
const { open, root, menu, trigger, show, close, key } = useMenu();
function select(item: Item) { if (!item.disabled) { emit('select', item.id); close(true); } }
</script>
<template>
  <div ref="root" class="rm-menu-root">
    <button ref="trigger" class="rm-control" type="button" aria-haspopup="menu" :aria-expanded="open" :aria-controls="id" @click="open ? close() : show()" @keydown.down.prevent="show">{{ label }} <span aria-hidden="true">▾</span></button>
    <div v-if="open" :id="id" ref="menu" class="rm-menu" role="menu" :aria-label="label" @keydown="key">
      <button v-for="item in items" :key="item.id" type="button" role="menuitem" :disabled="item.disabled" tabindex="-1" @click="select(item)">{{ item.label }}</button>
    </div>
  </div>
</template>
