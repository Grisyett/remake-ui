<script setup lang="ts">
import { ref } from 'vue';
import { ChartHoverTooltip } from '@remakelive/ui/charts';

const comparison = ref(true);
</script>

<template>
  <div style="display: grid; gap: var(--space-4)">
    <ChartHoverTooltip
      title="Viernes, 12 de junio"
      :rows="[
        { label: 'Visitas', value: '201', before: comparison ? '178' : null },
        { label: 'Descargas', value: '41', before: comparison ? '45' : null },
      ]"
      compare-label="Semana anterior"
    />
    <label><input v-model="comparison" type="checkbox" /> Comparar semanas</label>
  </div>
</template>
