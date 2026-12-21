<script setup lang="ts" generic="T extends object, K extends string | number">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Table from '../advanced/ui/table/BaseTable.vue';
import type { TableColumn, TableSort } from '../advanced/ui/table/table-types';

const props = withDefaults(defineProps<{
  columns: readonly (TableColumn & { compactWidth?: string })[];
  rows: readonly T[];
  rowKey: (row: T) => K;
  selectable?: boolean;
  compactAt?: number;
  ariaLabel?: string;
  pinLastColumn?: boolean;
}>(), { compactAt: 720 });

const selected = defineModel<K | null>('selected', { default: null });
const sort = defineModel<TableSort | null>('sort', { default: null });
const emit = defineEmits<{ activate: [row: T] }>();
const root = ref<HTMLElement | null>(null);
const compact = ref(false);
const columns = computed(() => props.columns.map(column => ({
  ...column,
  width: compact.value ? column.compactWidth ?? column.width : column.width,
})));

function measure(): void {
  if (root.value?.clientWidth) compact.value = root.value.clientWidth < props.compactAt;
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  measure();
  if (root.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure);
    observer.observe(root.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());
watch(() => props.compactAt, measure);
</script>

<template>
  <div
    ref="root"
    class="rm-adaptive-data-table"
    :data-density="compact ? 'compact' : 'comfortable'"
    :data-pin-last="pinLastColumn || undefined"
  >
    <Table
      v-model:selected="selected"
      v-model:sort="sort"
      :columns="columns"
      :rows="rows"
      :row-key="rowKey"
      :selectable="selectable"
      :tabindex="0"
      :role="ariaLabel ? 'region' : undefined"
      :aria-label="ariaLabel"
      @activate="emit('activate', $event)"
    >
      <template
        v-for="column in columns.filter(column => $slots[`cell-${column.key}`])"
        #[`cell-${column.key}`]="{ row, value }"
      >
        <slot :name="`cell-${column.key}`" :row="row" :value="value" />
      </template>
      <template v-if="$slots.empty" #empty><slot name="empty" /></template>
    </Table>
  </div>
</template>
