<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { useId } from 'vue';
import type { Item } from './types';
import { useMenu } from './useMenu';
defineProps<{ label: string; items: Item[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const id = useId();
const { open, root, menu, trigger, show, close, key } = useMenu();
function select(item: Item) { if (!item.disabled) { emit('select', item.id); close(true); } }
function hideLeavingMenu(element: Element) { element.setAttribute('inert', ''); element.setAttribute('aria-hidden', 'true'); }
function restoreMenu(element: Element) { element.removeAttribute('inert'); element.removeAttribute('aria-hidden'); }
</script>
<template>
  <div ref="root" class="rm-menu-root" :data-rm-motion="componentMotion">
    <button ref="trigger" class="rm-control" type="button" aria-haspopup="menu" :aria-expanded="open" :aria-controls="id" @click="open ? close() : show()" @keydown.down.prevent="show">{{ label }} <svg class="rm-control__caret" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.25 8 9.75l3.5-3.5" /></svg></button>
    <Transition name="rm-menu-motion" :css="Boolean(componentMotion)" @before-leave="hideLeavingMenu" @enter-cancelled="restoreMenu" @before-enter="restoreMenu">
    <div v-if="open" :id="id" ref="menu" class="rm-menu" :data-rm-motion="componentMotion" role="menu" :aria-label="label" @keydown="key">
      <button v-for="item in items" :key="item.id" type="button" role="menuitem" :disabled="item.disabled" tabindex="-1" @click="select(item)">{{ item.label }}</button>
    </div>
    </Transition>
  </div>
</template>
