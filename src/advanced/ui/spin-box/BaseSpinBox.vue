<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import { useUiLocale } from '../../locale';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import IconChevronUp from '../../../../packages/icons/icons/IconChevronUp.vue';
import IconMinus from '../../../../packages/icons/icons/IconMinus.vue';
import IconPlus from '../../../../packages/icons/icons/IconPlus.vue';
import { useSplitAttrs } from '../../../fields/use-split-attrs';
import type { ControlSize } from '../../../fields/types';
import {
  formatSpinValue,
  normalizeSpinValue,
  parseSpinValue,
  precisionOf,
  stepSpinValue,
  type SpinRange,
} from './spin-value';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    min?: number;
    max?: number;
    step?: number;
    /** Use 'auto' to accept fractional input independently of the step size. */
    precision?: number | 'auto';
    suffix?: string;
    size?: ControlSize;
    /** Vertical arrows inside the field (default) or flat −/+ buttons at the trailing edge. */
    orientation?: 'vertical' | 'horizontal';
    disabled?: boolean;
    readonly?: boolean;
  }>(),
  { min: undefined, max: undefined, step: 1, precision: undefined, suffix: undefined, size: 'md', orientation: 'vertical' },
);

const model = defineModel<number>({ default: 0 });
const { t } = useUiLocale();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const input = useTemplateRef('input');
const draft = ref<string | null>(null);

const range = computed<SpinRange>(() => ({
  min: props.min,
  max: props.max,
  step: props.step,
  precision: props.precision === 'auto'
    ? Math.max(precisionOf(currentValue()), precisionOf(props.step), precisionOf(props.min ?? 0), precisionOf(props.max ?? 0))
    : props.precision ?? precisionOf(props.step),
}));

const text = computed(() => draft.value ?? (
  props.precision === 'auto' ? String(model.value) : formatSpinValue(model.value, range.value.precision)
));
const editable = computed(() => !props.disabled && !props.readonly);
const atMin = computed(() => props.min !== undefined && model.value <= props.min);
const atMax = computed(() => props.max !== undefined && model.value >= props.max);

function currentValue(): number {
  return (draft.value === null ? null : parseSpinValue(draft.value)) ?? model.value;
}

function commit(): void {
  const parsed = draft.value === null ? null : parseSpinValue(draft.value);
  if (editable.value && parsed !== null) model.value = normalizeSpinValue(parsed, range.value);
  draft.value = null;
}

function stepBy(direction: number): boolean {
  if (!editable.value) return false;
  const previous = model.value;
  model.value = stepSpinValue(currentValue(), direction, range.value);
  draft.value = null;
  return model.value !== previous;
}

function setTo(value: number | undefined): void {
  if (value === undefined || !editable.value) return;
  model.value = normalizeSpinValue(value, range.value);
  draft.value = null;
}

const keyActions: Record<string, () => void> = {
  ArrowUp: () => void stepBy(1),
  ArrowDown: () => void stepBy(-1),
  PageUp: () => void stepBy(10),
  PageDown: () => void stepBy(-10),
  Home: () => setTo(props.min),
  End: () => setTo(props.max),
  Enter: commit,
  Escape: () => {
    draft.value = null;
  },
};

function onKeydown(event: KeyboardEvent): void {
  const action = keyActions[event.key];
  if (!action) return;
  event.preventDefault();
  action();
}

function onWheel(event: WheelEvent): void {
  if (document.activeElement !== input.value || event.deltaY === 0) return;
  event.preventDefault();
  stepBy(event.deltaY < 0 ? 1 : -1);
}

let repeatTimer: ReturnType<typeof setTimeout> | undefined;

function stopRepeat(): void {
  clearTimeout(repeatTimer);
  repeatTimer = undefined;
}

function startRepeat(direction: number): void {
  stopRepeat();
  input.value?.focus();
  if (!stepBy(direction)) return;
  const repeat = (delay: number): void => {
    repeatTimer = setTimeout(() => {
      if (stepBy(direction)) repeat(50);
    }, delay);
  };
  repeat(400);
}

onBeforeUnmount(stopRepeat);

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <span
    v-bind="rootAttrs"
    class="base-spin-box"
    :class="[`base-spin-box--${size}`, { 'base-spin-box--disabled': disabled, 'base-spin-box--horizontal': orientation === 'horizontal' }]"
  >
    <span
      v-if="$slots.prefix"
      class="base-spin-box__prefix"
    ><slot name="prefix" /></span>
    <input
      ref="input"
      v-bind="controlAttrs"
      class="base-spin-box__input"
      type="text"
      inputmode="decimal"
      role="spinbutton"
      autocomplete="off"
      :value="text"
      :disabled="disabled"
      :readonly="readonly"
      :aria-valuenow="model"
      :aria-valuemin="min"
      :aria-valuemax="max"
      @input="draft = ($event.target as HTMLInputElement).value"
      @blur="commit"
      @keydown="onKeydown"
      @wheel="onWheel"
    >
    <span
      v-if="suffix"
      class="base-spin-box__suffix"
    >{{ suffix }}</span>
    <span
      v-if="orientation === 'horizontal'"
      class="base-spin-box__steppers"
    >
      <button
        class="base-spin-box__step"
        type="button"
        tabindex="-1"
        :aria-label="t('common.decrease')"
        :disabled="!editable || atMin"
        @pointerdown.prevent="startRepeat(-1)"
        @pointerup="stopRepeat"
        @pointerleave="stopRepeat"
        @pointercancel="stopRepeat"
      >
        <IconMinus :size="12" />
      </button>
      <button
        class="base-spin-box__step"
        type="button"
        tabindex="-1"
        :aria-label="t('common.increase')"
        :disabled="!editable || atMax"
        @pointerdown.prevent="startRepeat(1)"
        @pointerup="stopRepeat"
        @pointerleave="stopRepeat"
        @pointercancel="stopRepeat"
      >
        <IconPlus :size="12" />
      </button>
    </span>
    <span
      v-else
      class="base-spin-box__arrows"
    >
      <button
        class="base-spin-box__arrow"
        type="button"
        tabindex="-1"
        :aria-label="t('common.increase')"
        :disabled="!editable || atMax"
        @pointerdown.prevent="startRepeat(1)"
        @pointerup="stopRepeat"
        @pointerleave="stopRepeat"
        @pointercancel="stopRepeat"
      >
        <IconChevronUp :size="10" />
      </button>
      <button
        class="base-spin-box__arrow"
        type="button"
        tabindex="-1"
        :aria-label="t('common.decrease')"
        :disabled="!editable || atMin"
        @pointerdown.prevent="startRepeat(-1)"
        @pointerup="stopRepeat"
        @pointerleave="stopRepeat"
        @pointercancel="stopRepeat"
      >
        <IconChevronDown :size="10" />
      </button>
    </span>
  </span>
</template>
