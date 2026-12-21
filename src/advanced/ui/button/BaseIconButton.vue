<script setup lang="ts">
import { usePresentation } from '../../../presentation';
import { useComponentMotion } from '../../../component-motion';
import { vTooltip } from '../tooltip/v-tooltip';
import type { ControlSize } from '../../../fields/types';

const props = withDefaults(
  defineProps<{
    label: string;
    /** Longer explanation shown as the tooltip (and described to assistive tech) instead of the label. */
    hint?: string;
    variant?: 'default' | 'ghost' | 'primary' | 'danger';
    size?: ControlSize;
    disabled?: boolean;
    pressed?: boolean;
  }>(),
  { variant: 'ghost', size: 'md', hint: undefined, pressed: undefined },
);

const componentMotion = useComponentMotion();
const visual = usePresentation(props, { variant: ['default', 'primary', 'ghost', 'danger'], size: ['sm', 'md'] });
</script>

<template>
  <button
    v-tooltip="hint ?? label"
    class="base-icon-button"
    :data-rm-motion="componentMotion"
    :class="[`base-icon-button--${visual.variant}`, `base-icon-button--${visual.size}`]"
    type="button"
    :aria-label="label"
    :aria-description="hint"
    :disabled="disabled"
    :aria-pressed="pressed"
  >
    <slot />
  </button>
</template>
