<script setup lang="ts">
import { chartColor } from './geometry';
import type { ChartTooltipRow } from './types';

withDefaults(defineProps<{
  title: string;
  rows: readonly ChartTooltipRow[];
  compareLabel?: string;
}>(), { compareLabel: 'Previous' });
</script>

<template>
  <div class="rm-chart-tooltip" role="tooltip">
    <strong>{{ title }}</strong>
    <div v-for="(row, index) in rows" :key="index" class="rm-chart-tooltip__row">
      <span class="rm-chart__swatch" :style="{ color: row.color ?? chartColor(index) }" />
      <span>{{ row.label }}</span>
      <b>{{ row.value }}</b>
      <span v-if="row.before != null" class="rm-chart-tooltip__before">{{ compareLabel }} · {{ row.before }}</span>
    </div>
  </div>
</template>
