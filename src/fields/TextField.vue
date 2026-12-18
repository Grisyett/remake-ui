<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { usePresentation } from '../presentation';
import { useSplitAttrs } from './use-split-attrs';
import type { ControlSize } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    type?: 'text' | 'password' | 'search' | 'email' | 'url';
    placeholder?: string;
    size?: ControlSize;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    revealable?: boolean;
    showLabel?: string;
    hideLabel?: string;
  }>(),
  { type: 'text', placeholder: undefined, size: 'md', showLabel: 'Show value', hideLabel: 'Hide value' },
);

const visual = usePresentation(props, { size: ['sm', 'md'], placeholder: 'text' });

const model = defineModel<string>({ default: '' });
const { rootAttrs, controlAttrs } = useSplitAttrs();
const input = useTemplateRef('input');
const revealed = ref(false);
const inputType = computed(() => (props.type === 'password' && revealed.value ? 'text' : props.type));

defineExpose({
  focus: () => input.value?.focus(),
  select: () => input.value?.select(),
});
</script>

<template>
  <span
    v-bind="rootAttrs"
    class="base-text-field"
    :class="[`base-text-field--${visual.size}`, { 'base-text-field--invalid': invalid, 'base-text-field--disabled': disabled }]"
  >
    <span
      v-if="$slots.prefix"
      class="base-text-field__adornment"
    ><slot name="prefix" /></span>
    <input
      ref="input"
      v-bind="controlAttrs"
      v-model="model"
      class="base-text-field__input"
      :type="inputType"
      :placeholder="visual.placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :aria-invalid="invalid || undefined"
    >
    <span
      v-if="$slots.suffix"
      class="base-text-field__adornment"
    ><slot name="suffix" /></span>
    <button
      v-if="revealable && type === 'password'"
      class="base-text-field__reveal"
      type="button"
      :aria-label="revealed ? hideLabel : showLabel"
      :aria-pressed="revealed"
      :disabled="disabled"
      @click="revealed = !revealed"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path v-if="revealed" d="M6.6 3.65A6 6 0 0 1 8 3.5C11.75 3.5 14.25 8 14.25 8a11 11 0 0 1-1.6 2.15M9.4 9.45A2 2 0 0 1 6.55 6.6M4.15 4.9A11 11 0 0 0 1.75 8S4.25 12.5 8 12.5a6 6 0 0 0 3.15-.9M2.5 2.5l11 11" />
        <template v-else><path d="M1.75 8S4.25 3.5 8 3.5 14.25 8 14.25 8 11.75 12.5 8 12.5 1.75 8 1.75 8z" /><circle cx="8" cy="8" r="2" /></template>
      </svg>
    </button>
  </span>
</template>
