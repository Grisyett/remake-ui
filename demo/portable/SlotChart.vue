<script setup lang="ts">
import { SlotChart } from '@remakelive/ui/charts';

const labels = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
const series = [
  { label: 'Móvil', values: [22, 37, 62, 55, 43, 72, 54] },
  { label: 'Escritorio', values: [17, 29, 40, 33, 27, 38, 21] },
];
</script>

<template>
  <SlotChart label="Sesiones por hora" :labels="labels" :series="series" locale="es" empty-label="Sin sesiones" />
</template>
