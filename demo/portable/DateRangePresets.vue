<script setup lang="ts">
import { computed, ref } from 'vue';
import { DateRangePresets, Slider } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'dataTools.' + key, default: fallback });
const width = ref(560);
const range = ref('week');
const start = ref('2026-12-01');
const end = ref('2026-12-21');
const options = computed(() => [
  { value: 'today', label: text('today', 'Today') },
  { value: 'week', label: text('week', '7 days') },
  { value: 'month', label: text('month', '30 days') },
  { value: 'custom', label: text('custom', 'Custom') },
]);
</script>

<template>
  <div style="display:grid; gap:var(--space-3); width:100%; min-width:0; grid-template-columns:minmax(0,1fr)">
    <label>{{ text('width', 'Available width') }} · {{ n(width) }} px
      <Slider v-model="width" :min="180" :max="720" />
    </label>
    <div :style="{ width: width + 'px', maxWidth: '100%' }">
      <DateRangePresets
        v-model="range"
        v-model:start="start"
        v-model:end="end"
        :options="options"
        custom-value="custom"
        :aria-label="text('range', 'Date range')"
        :custom-label="text('custom', 'Custom')"
        :from-label="text('from', 'From')"
        :to-label="text('to', 'To')"
      />
    </div>
  </div>
</template>
