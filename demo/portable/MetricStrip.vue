<script setup lang="ts">
import { MetricStrip } from '@remakelive/ui/charts';

const items = [
  { label: 'Visitas', value: 1260, previous: 1050, values: [102, 154, 142, 201, 185, 248, 228] },
  { label: 'Descargas', value: 315, previous: 350, values: [53, 45, 58, 41, 46, 33, 39] },
  { label: 'Registros', value: 84, previous: 0, values: [3, 7, 6, 11, 17, 18, 22] },
];
</script>

<template>
  <MetricStrip
    :items="items" label="Resumen semanal" locale="es" compare-label="Anterior"
    average-label="Media" peak-label="Máximo" new-label="Nuevo"
  />
</template>
