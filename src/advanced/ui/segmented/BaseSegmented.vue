<script setup lang="ts" generic="T extends string | number">
import { usePresentation } from '../../../presentation';
import { computed, ref, toRef } from 'vue';
import { useComponentMotion } from '../../../component-motion';
import { useSelectionIndicator } from '../../lib/use-selection-indicator';
import { useRovingSelection } from '../../lib/use-roving-selection';
import type { ControlSize, SelectOption } from '../../../fields/types';

const props = withDefaults(
  defineProps<{
    options: readonly SelectOption<T>[];
    size?: ControlSize;
    disabled?: boolean;
  }>(),
  { size: 'md' },
);

const visual = usePresentation(props, { size: ['sm', 'md'] });

const model = defineModel<T>({ required: true });
const selectedIndex = computed(() => props.options.findIndex((option) => option.value === model.value));
const { elements, focusIndex, select, onKeydown, setElement } = useRovingSelection(toRef(props, 'options'), selectedIndex, (index) => {
  const option = props.options[index];
  if (!props.disabled && option !== undefined) model.value = option.value;
});

const componentMotion = useComponentMotion();
const root = ref<HTMLElement | null>(null);
const { rect, ready } = useSelectionIndicator(root, () => elements.value[selectedIndex.value],
  [
    () => selectedIndex.value,
    () => props.options.map(option => option.label),
    () => props.options.map(option => option.icon),
    () => visual.size,
  ], () => elements.value.slice(0, props.options.length));
const indicator = computed(() => componentMotion.value ? rect.value : null);
</script>

<template>
  <div
    ref="root"
    class="base-segmented"
    :data-rm-motion="componentMotion"
    :data-indicator="indicator ? (ready ? 'animated' : 'placed') : undefined"
    :class="`base-segmented--${visual.size}`"
    role="radiogroup"
    :aria-disabled="disabled || undefined"
    @keydown="onKeydown"
  >
    <button
      v-for="(option, index) in options"
      :key="String(option.value)"
      :ref="(element) => setElement(index, element)"
      class="base-segmented__option"
      type="button"
      role="radio"
      :aria-checked="index === selectedIndex"
      :tabindex="index === focusIndex ? 0 : -1"
      :disabled="disabled || option.disabled"
      :title="option.label"
      :aria-label="option.label"
      @click="select(index)"
    >
      <component
        :is="option.icon"
        v-if="option.icon"
        :size="14"
        class="base-segmented__icon"
        :style="option.color ? { color: option.color } : undefined"
        aria-hidden="true"
      />
      <span class="base-segmented__label">{{ option.label }}</span>
    </button>
    <span
      v-if="indicator"
      class="base-segmented__indicator"
      aria-hidden="true"
      :style="{ transform: `translateX(${indicator.x}px)`, width: `${indicator.width}px` }"
    />
  </div>
</template>
