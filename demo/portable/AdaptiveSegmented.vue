<script setup lang="ts">
import { computed, ref } from 'vue';
import { AdaptiveSegmented, Slider } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'collections.' + key, default: fallback });
const width = ref(560);
const range = ref('7');
const options = computed(() => [
  { value: 'today', label: text('today', 'Today') },
  ...[7, 30, 90].map(days => ({ value: String(days), label: n(days) + ' ' + text('days', 'days') })),
  { value: 'custom', label: text('custom', 'Custom') },
]);
</script>

<template>
  <div style="width:100%; min-width:0; display:grid; gap:var(--space-4); grid-template-columns:minmax(0,1fr)">
    <label>{{ text('width', 'Available width') }} · {{ n(width) }} px
      <Slider v-model="width" :min="140" :max="720" />
    </label>
    <div :style="{ width: width + 'px', maxWidth: '100%' }">
      <AdaptiveSegmented v-model="range" :options="options" :aria-label="text('range', 'Analytics period')" />
    </div>
  </div>
</template>
