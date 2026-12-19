<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { chartColor, chartGeometry, finite, height, nearestSlot, numberFormatter, slotPosition, width } from './geometry';
import ChartHoverTooltip from './ChartHoverTooltip.vue';
import type { ChartProps } from './types';

const props = withDefaults(defineProps<ChartProps & { bars: boolean }>(), {
  compareLabel: 'Previous',
  emptyLabel: 'No data',
});
const emit = defineEmits<{ inspect: [index: number | null] }>();

const count = computed(() => props.labels.length);
const plot = computed(() => chartGeometry(props.series, count.value, props.bars));
const compare = computed(() => props.series.some(item => item.previous));
const format = computed(() => props.formatValue ?? numberFormatter(props.locale));
const display = (value: unknown) => finite(value) ? format.value(value) : '—';
const ticks = computed(() => {
  const last = count.value - 1;
  const slots = last <= 0 ? [0] : last === 1 ? [0, last] : [0, Math.round(last / 2), last];
  return slots.map(i => ({ i, style: position(slotPosition(i, count.value, props.bars)) }));
});

// The fractional offset also aligns the tooltip to the plot's nearest edge.
function position(x: number) {
  const percent = x / width * 100;
  return { left: percent + '%', transform: `translateX(-${percent}%)` };
}

const selected = ref<number | null>(null);
watch([count, () => plot.value.empty], () => {
  if (plot.value.empty || (selected.value !== null && selected.value >= count.value)) selected.value = null;
});
watch(selected, index => emit('inspect', index));
const index = computed(() => selected.value ?? 0);
const x = computed(() => slotPosition(index.value, count.value, props.bars));
const tooltipStyle = computed(() => {
  const values = props.series.flatMap(item => [item.values[index.value], item.previous?.[index.value]]).filter(finite);
  const averageY = values.reduce((sum, value) => sum + plot.value.y(value), 0) / Math.max(1, values.length);
  const side = averageY < height / 2 ? 'bottom' : 'top';
  return { ...position(x.value), [side]: 'var(--space-3)' };
});
const rows = computed(() => props.series.map((item, i) => ({
  label: item.label,
  color: item.color ?? chartColor(i),
  value: display(item.values[index.value]),
  before: item.previous ? display(item.previous[index.value]) : null,
})));
const description = computed(() => [
  props.labels[index.value],
  ...rows.value.map(row => `${row.label} ${row.value}${row.before === null ? '' : ', ' + props.compareLabel + ' ' + row.before}`),
].join(', '));

function inspect(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  if (rect.width) selected.value = nearestSlot((event.clientX - rect.left) / rect.width, count.value, props.bars);
}

function onKey(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown': selected.value = Math.max(0, index.value - 1); break;
    case 'ArrowRight':
    case 'ArrowUp': selected.value = Math.min(count.value - 1, index.value + 1); break;
    case 'Home': selected.value = 0; break;
    case 'End': selected.value = count.value - 1; break;
    case 'Escape': selected.value = null; break;
    default: return;
  }
  event.preventDefault();
}
</script>

<template>
  <div class="rm-chart" role="group" :aria-label="label">
    <div class="rm-chart__heading">
      <strong>{{ label }}</strong>
      <template v-if="!plot.empty">
        <span v-for="(item, i) in series" :key="i">
          <i class="rm-chart__swatch" :style="{ color: item.color ?? chartColor(i) }" />{{ item.label }}
        </span>
        <span v-if="compare"><i class="rm-chart__reference" />{{ compareLabel }}</span>
      </template>
    </div>
    <div v-if="plot.empty" class="rm-chart__empty">{{ emptyLabel }}</div>
    <div v-else class="rm-chart__graph">
      <div class="rm-chart__scale" aria-hidden="true">
        <span v-for="tick in plot.ticks" :key="tick" :style="{ top: plot.y(tick) / height * 100 + '%' }" :title="display(tick)">
          {{ display(tick) }}
        </span>
      </div>
      <div
        class="rm-chart__plot"
        role="slider"
        tabindex="0"
        :aria-label="label"
        aria-valuemin="1"
        :aria-valuemax="count"
        :aria-valuenow="index + 1"
        :aria-valuetext="description"
        @keydown="onKey"
        @focus="selected ??= 0"
        @blur="selected = null"
        @pointerdown="inspect"
        @pointermove="inspect"
        @pointercancel="selected = null"
        @pointerleave="$event.pointerType === 'mouse' && (selected = null)"
      >
        <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
          <line
            v-for="tick in plot.ticks" :key="tick" class="rm-chart__grid"
            x1="0" :x2="width" :y1="plot.y(tick)" :y2="plot.y(tick)"
          />
          <g
            v-for="(shape, lane) in plot.shapes" :key="lane"
            :class="{ 'rm-chart__previous': shape.comparison }" :style="{ color: shape.color }"
          >
            <template v-if="shape.line">
              <path class="rm-chart__line" :d="shape.line.path" />
              <path class="rm-chart__dots" :d="shape.line.dots" />
            </template>
            <rect
              v-for="bar in shape.columns" :key="bar.i"
              :x="bar.x" :y="bar.y" :width="plot.barWidth" :height="bar.height" rx="2"
              :opacity="selected === null || selected === bar.i ? 1 : 0.45"
            />
          </g>
          <line v-if="selected !== null" class="rm-chart__guide" :x1="x" :x2="x" y1="0" :y2="height" />
        </svg>
        <ChartHoverTooltip
          v-if="selected !== null" aria-hidden="true"
          :title="labels[index]" :rows="rows" :compare-label="compareLabel"
          :style="tooltipStyle"
        />
      </div>
      <div class="rm-chart__ticks" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick.i" :style="tick.style" :title="labels[tick.i]">{{ labels[tick.i] }}</span>
      </div>
    </div>
  </div>
</template>
