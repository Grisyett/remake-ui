<script setup lang="ts">
import ChartPlot from './ChartPlot.vue';
import type { ChartProps } from './types';

defineProps<ChartProps>();
const emit = defineEmits<{ inspect: [index: number | null] }>();
</script>

<template>
  <ChartPlot v-bind="$props" :bars="false" @inspect="emit('inspect', $event)" />
</template>
