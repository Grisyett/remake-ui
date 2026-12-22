<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { NodeItem } from './types';
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
const props = defineProps<{ items: NodeItem[] }>();
const emit = defineEmits<{ select: [id: string] }>();
const expanded = ref(new Set<string>());
const selected = ref('');
const focused = ref('');
const root = ref<HTMLElement | null>(null);
const visible = computed(() => {
  const result: { item: NodeItem; level: number; parent?: string }[] = [];
  function visit(items: NodeItem[], level: number, parent?: string) {
    for (const item of items) { result.push({ item, level, parent }); if (item.children?.length && expanded.value.has(item.id)) visit(item.children, level + 1, item.id); }
  }
  visit(props.items, 1);
  return result;
});
watch(visible, rows => {
  if (focused.value && !rows.some(row => row.item.id === focused.value)) {
    const wasFocused = typeof document !== 'undefined' && root.value?.contains(document.activeElement);
    focused.value = rows[0]?.item.id ?? '';
    if (wasFocused && rows.length) void nextTick(() => root.value?.querySelector<HTMLElement>('[role="treeitem"]')?.focus());
  }
});
function toggle(id: string, state: boolean) { const next = new Set(expanded.value); if (state) next.add(id); else next.delete(id); expanded.value = next; }
function focusIndex(index: number) {
  const row = visible.value[index];
  if (!row) return;
  focused.value = row.item.id;
  void nextTick(() => root.value?.querySelectorAll<HTMLElement>('[role="treeitem"]')[index]?.focus());
}
function choose(item: NodeItem) { if (!item.disabled) { selected.value = item.id; emit('select', item.id); } }
function click(item: NodeItem) { focused.value = item.id; if (item.disabled) return; choose(item); if (item.children?.length) toggle(item.id, !expanded.value.has(item.id)); }
function key(event: KeyboardEvent, index: number) {
  const row = visible.value[index];
  if (!row) return;
  if (event.key === 'ArrowDown') focusIndex(Math.min(index + 1, visible.value.length - 1));
  else if (event.key === 'ArrowUp') focusIndex(Math.max(index - 1, 0));
  else if (event.key === 'Home') focusIndex(0);
  else if (event.key === 'End') focusIndex(visible.value.length - 1);
  else if (event.key === 'ArrowRight' && !row.item.disabled && row.item.children?.length) { if (!expanded.value.has(row.item.id)) toggle(row.item.id, true); else focusIndex(index + 1); }
  else if (event.key === 'ArrowLeft') { if (!row.item.disabled && expanded.value.has(row.item.id)) toggle(row.item.id, false); else if (row.parent) focusIndex(visible.value.findIndex(item => item.item.id === row.parent)); }
  else if (event.key === 'Enter' || event.key === ' ') choose(row.item);
  else return;
  event.preventDefault();
}
</script>
<template>
  <ul ref="root" class="rm-tree" :data-rm-motion="componentMotion" role="tree" aria-label="Árbol">
    <li v-for="(row, index) in visible" :key="row.item.id" role="treeitem" :aria-level="row.level" :aria-expanded="row.item.children?.length ? expanded.has(row.item.id) : undefined" :aria-selected="selected === row.item.id" :aria-disabled="row.item.disabled || undefined" :tabindex="focused ? (focused === row.item.id ? 0 : -1) : (index === 0 ? 0 : -1)" :style="{ paddingInlineStart: `${(row.level - 1) * 18 + 8}px` }" @focus="focused = row.item.id" @click="click(row.item)" @keydown="key($event, index)"><svg class="rm-tree__mark" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-if="row.item.children?.length" d="M6.25 4.5 9.75 8l-3.5 3.5" /><circle v-else cx="8" cy="8" r="1" fill="currentColor" /></svg>{{ row.item.label }}</li>
  </ul>
</template>
