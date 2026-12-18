<script setup lang="ts">
import { computed, ref } from 'vue';
const props = defineProps<{ columns: { key: string; label: string }[]; rows: Record<string, string | number>[] }>();
const sort = ref('');
const ascending = ref(true);
const sorted = computed(() => {
  if (!sort.value) return props.rows;
  return props.rows.map((row, index) => ({ row, index })).sort((a, b) => {
    const left = a.row[sort.value]; const right = b.row[sort.value];
    const order = typeof left === 'number' && typeof right === 'number' ? left - right : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true });
    return order ? order * (ascending.value ? 1 : -1) : a.index - b.index;
  }).map(item => item.row);
});
function change(key: string) { if (sort.value === key) ascending.value = !ascending.value; else { sort.value = key; ascending.value = true; } }
</script>
<template><div class="rm-table-scroll"><table class="rm-table"><thead><tr><th v-for="column in columns" :key="column.key" scope="col" :aria-sort="sort === column.key ? (ascending ? 'ascending' : 'descending') : 'none'"><button type="button" @click="change(column.key)">{{ column.label }} <span aria-hidden="true">{{ sort === column.key ? (ascending ? '↑' : '↓') : '↕' }}</span></button></th></tr></thead><tbody><tr v-for="(row, index) in sorted" :key="index"><td v-for="column in columns" :key="column.key">{{ row[column.key] }}</td></tr><tr v-if="!sorted.length"><td :colspan="Math.max(1, columns.length)">Sin datos</td></tr></tbody></table></div></template>
