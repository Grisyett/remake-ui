<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, ComboBox, DataFilterBar, TextField } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'dataTools.' + key, default: fallback });
const query = ref('');
const category = ref('all');
const options = computed(() => [
  { value: 'all', label: text('all', 'All viewers') },
  { value: 'subscriber', label: text('subscriber', 'Subscribers') },
]);
const viewers = [{ name: 'luna', subscriber: true }, { name: 'mango', subscriber: false }, { name: 'sol', subscriber: true }];
const rows = computed(() => viewers.filter(viewer => viewer.name.includes(query.value.toLowerCase()) && (category.value === 'all' || viewer.subscriber)));
function reset(): void { query.value = ''; category.value = 'all'; }
</script>

<template>
  <div style="display:grid; gap:var(--space-3); width:100%; min-width:0">
    <DataFilterBar :label="text('filters', 'Viewer filters')" :count="n(rows.length) + ' ' + text('matches', 'matches')">
      <template #search>
        <TextField v-model="query" type="search" :placeholder="text('search', 'Search viewers')" :aria-label="text('search', 'Search viewers')" />
      </template>
      <ComboBox v-model="category" :options="options" :aria-label="text('category', 'Category')" />
      <template #actions>
        <Button size="sm" @click="reset">{{ text('reset', 'Clear filters') }}</Button>
      </template>
    </DataFilterBar>
    <ul>
      <li v-for="viewer in rows" :key="viewer.name">@{{ viewer.name }}</li>
    </ul>
  </div>
</template>
