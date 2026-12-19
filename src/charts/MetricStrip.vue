<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { chartColor, chartScale, chartValueFormatter, finite, height, lineGeometry, numberFormatter, width } from './geometry';
import type { MetricItem } from './types';

const props = withDefaults(defineProps<{
  items: readonly MetricItem[];
  label?: string;
  locale?: string;
  formatValue?: (value: number) => string;
  compareLabel?: string;
  averageLabel?: string;
  peakLabel?: string;
  newLabel?: string;
}>(), {
  label: 'Metrics',
  compareLabel: 'Previous',
  averageLabel: 'Average',
  peakLabel: 'Peak',
  newLabel: 'New',
});

const id = useId();
const preview = ref<number | null>(null);
const pinned = ref<number | null>(null);
const format = computed(() => props.formatValue ?? chartValueFormatter(props.locale));
const percent = computed(() => numberFormatter(props.locale, {
  style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1,
}));
const cards = computed(() => props.items.map(({ label, value, previous, color, values = [] }, i) => {
  const samples = values.filter(finite);
  const peak = samples.reduce((max, v) => Math.max(max, v), -Infinity);
  const scale = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  const average = scale ? samples.reduce((sum, v) => sum + v / scale, 0) / samples.length * scale : 0;
  const { y } = chartScale([values], values.length);
  const chart = samples.length ? lineGeometry(values, values.length, y) : null;
  const reference = finite(previous) && finite(value);
  const delta = reference && previous !== 0 ? value / Math.abs(previous) - Math.sign(previous) : null;
  const current = finite(value) ? format.value(value) : '—';
  const baseline = finite(previous) ? format.value(previous) : null;
  const change = finite(delta) ? percent.value(delta) : reference && previous === 0 && value !== 0 ? props.newLabel : '';
  return {
    label,
    value: current,
    color: color ?? chartColor(i),
    previous: baseline,
    change,
    accessibleName: chart ? [
      label, current, change, baseline !== null ? props.compareLabel + ' ' + baseline : '',
    ].filter(Boolean).join(', ') : undefined,
    direction: reference ? Math.sign(value - previous) : 0,
    chart,
    peak: chart ? format.value(peak) : '',
    average: chart ? format.value(average) : '',
  };
}));

// An index may be reused for a different metric or lose its samples after a refresh.
watch(cards, (next, previous) => {
  const stale = (index: number | null) => index !== null
    && (!next[index]?.chart || next[index].label !== previous[index]?.label);
  if (stale(pinned.value)) pinned.value = null;
  if (stale(preview.value)) preview.value = pinned.value;
});

function toggle(i: number) {
  pinned.value = pinned.value === i ? null : i;
  preview.value = pinned.value;
}

function close() {
  pinned.value = null;
  preview.value = null;
}
</script>

<template>
  <div class="rm-metrics" role="list" :aria-label="label">
    <div v-for="(card, i) in cards" :key="i" role="listitem">
      <component
        :is="card.chart ? 'button' : 'div'" :type="card.chart ? 'button' : undefined"
        class="rm-metrics__card" :style="{ '--metric-color': card.color }"
        :aria-pressed="card.chart ? pinned === i : undefined"
        :aria-expanded="card.chart ? preview === i : undefined"
        :aria-controls="card.chart ? `${id}-stats-${i}` : undefined"
        :aria-describedby="card.chart && preview === i ? `${id}-stats-${i}` : undefined"
        :aria-label="card.accessibleName"
        @pointerenter="card.chart && $event.pointerType === 'mouse' && (preview = i)"
        @pointerleave="$event.pointerType === 'mouse' && (preview = pinned)"
        @focus="preview = i"
        @blur="close"
        @click="card.chart && toggle(i)"
        @keydown.esc="close"
      >
        <span class="rm-metrics__label"><span class="rm-chart__swatch" />{{ card.label }}</span>
        <span class="rm-metrics__value">
          <strong>{{ card.value }}</strong>
          <span v-if="card.change" class="rm-metrics__change" :data-direction="card.direction">{{ card.change }}</span>
        </span>
        <span v-if="card.previous !== null" class="rm-metrics__reference">{{ compareLabel }} · {{ card.previous }}</span>
        <span v-if="card.chart" class="rm-metrics__preview">
          <svg v-show="preview !== i" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
            <path class="rm-chart__line" :d="card.chart.path" />
            <path class="rm-chart__dots" :d="card.chart.dots" />
          </svg>
          <span v-show="preview === i" :id="`${id}-stats-${i}`" class="rm-metrics__stats">
            <span>{{ averageLabel }} <b>{{ card.average }}</b></span>
            <span>{{ peakLabel }} <b>{{ card.peak }}</b></span>
          </span>
        </span>
      </component>
    </div>
  </div>
</template>
