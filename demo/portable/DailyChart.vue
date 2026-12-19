<script setup lang="ts">
import { DailyChart } from '@remakelive/ui/charts';

const labels = ['9 jun', '10 jun', '11 jun', '12 jun', '13 jun', '14 jun', '15 jun'];
const series = [
  { label: 'Visitas', values: [112, 148, 123, 196, 180, 238, 213], previous: [92, 88, 102, 142, 136, 162, 144] },
];
</script>

<template>
  <DailyChart
    label="Tráfico diario" :labels="labels" :series="series"
    locale="es" compare-label="Semana anterior" empty-label="Sin visitas"
  />
</template>
