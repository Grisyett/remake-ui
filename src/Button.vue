<script setup lang="ts">
import { usePresentation } from './presentation';
import { useComponentMotion } from './component-motion';
type ControlSize = 'sm' | 'md';

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'primary' | 'danger' | 'ghost';
    size?: ControlSize;
    type?: 'button' | 'submit' | 'reset';
    block?: boolean;
    disabled?: boolean;
    pressed?: boolean;
  }>(),
  { variant: 'default', size: 'md', type: 'button', pressed: undefined },
);

const componentMotion = useComponentMotion();
const visual = usePresentation(props, { variant: ['default', 'primary', 'ghost', 'danger'], size: ['sm', 'md'], block: 'switch' });
</script>

<template>
  <button
    class="base-button"
    :data-rm-motion="componentMotion"
    :class="[`base-button--${visual.variant}`, `base-button--${visual.size}`, { 'base-button--block': visual.block }]"
    :type="type"
    :disabled="disabled"
    :aria-pressed="pressed"
  >
    <slot name="icon" />
    <span
      v-if="$slots.default"
      class="base-button__label"
    ><slot /></span>
  </button>
</template>
