<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Item } from './types';
import { virtualRange } from './virtualRange';
const props = withDefaults(defineProps<{ items: Item[]; height?: number; rowHeight?: number }>(), { height: 240, rowHeight: 32 });
const scrollTop = ref(0);
const height = computed(() => Number.isFinite(props.height) ? Math.max(1, props.height) : 240);
const rowHeight = computed(() => Number.isFinite(props.rowHeight) ? Math.max(1, props.rowHeight) : 32);
const range = computed(() => virtualRange(props.items.length, scrollTop.value, height.value, rowHeight.value));
</script>
<template><div class="rm-virtual" :style="{ height: `${height}px` }" tabindex="0" role="list" aria-label="Lista" @scroll="scrollTop = ($event.target as HTMLElement).scrollTop"><div class="rm-virtual__spacer" :style="{ height: `${range.totalHeight}px` }"><div v-for="(item, index) in items.slice(range.start, range.end)" :key="item.id" class="rm-virtual__row" role="listitem" :aria-posinset="range.start + index + 1" :aria-setsize="items.length" :style="{ top: `${(range.start + index) * rowHeight}px`, height: `${rowHeight}px` }"><slot :item="item">{{ item.label }}</slot></div></div></div></template>
