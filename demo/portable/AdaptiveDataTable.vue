<script setup lang="ts">
import { computed, ref } from 'vue';
import { AdaptiveDataTable, Button, Slider } from '@remakelive/ui';
import { useUiLocale, type TableSort } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'dataTools.' + key, default: fallback });
const width = ref(620);
const selected = ref<string | null>(null);
const sort = ref<TableSort | null>(null);
const columns = computed(() => [
  { key: 'name', label: text('viewer', 'Viewer'), sortable: true },
  { key: 'level', label: text('level', 'Level'), width: '100px', compactWidth: '64px', sortable: true, align: 'end' as const },
  { key: 'points', label: text('points', 'Points'), width: '120px', compactWidth: '84px', sortable: true, align: 'end' as const },
  { key: 'actions', label: text('actions', 'Actions'), width: '100px', compactWidth: '80px' },
]);
const viewers = [
  { name: 'mango', level: 5, points: 340 },
  { name: 'luna', level: 12, points: 1290 },
  { name: 'sol', level: 8, points: 720 },
];
const rows = computed(() => {
  const order = sort.value;
  if (!order) return viewers;
  const direction = order.direction === 'asc' ? 1 : -1;
  return [...viewers].sort((left, right) => {
    if (order.key === 'name') return direction * left.name.localeCompare(right.name);
    return direction * (order.key === 'level' ? left.level - right.level : left.points - right.points);
  });
});
</script>

<template>
  <div style="width:100%; min-width:0; display:grid; gap:var(--space-3); grid-template-columns:minmax(0,1fr)">
    <label>{{ text('width', 'Available width') }} · {{ n(width) }} px
      <Slider v-model="width" :min="180" :max="720" />
    </label>
    <div :style="{ width: width + 'px', maxWidth: '100%' }">
      <AdaptiveDataTable
        v-model:sort="sort"
        v-model:selected="selected"
        :columns="columns"
        :rows="rows"
        :row-key="row => row.name"
        :compact-at="440"
        :aria-label="text('table', 'Points leaderboard')"
        selectable
        pin-last-column
      >
        <template #cell-points="{ row }">{{ n(row.points) }}</template>
        <template #cell-actions="{ row }">
          <Button size="sm" @click="selected = row.name">{{ text('select', 'Select') }}</Button>
        </template>
      </AdaptiveDataTable>
    </div>
  </div>
</template>
