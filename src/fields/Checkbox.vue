<script setup lang="ts">
import { useSplitAttrs } from './use-split-attrs';
import { useComponentMotion } from '../component-motion';

defineOptions({ inheritAttrs: false });

defineProps<{
  disabled?: boolean;
  indeterminate?: boolean;
}>();

const model = defineModel<boolean>({ default: false });
const { rootAttrs, controlAttrs } = useSplitAttrs();
const componentMotion = useComponentMotion();
</script>

<template>
  <label
    v-bind="rootAttrs"
    class="base-checkbox"
    :data-rm-motion="componentMotion"
    :class="{ 'base-checkbox--disabled': disabled }"
  >
    <span class="base-checkbox__box">
      <input
        v-bind="controlAttrs"
        v-model="model"
        class="base-checkbox__input"
        type="checkbox"
        :disabled="disabled"
        :indeterminate="indeterminate"
      >
      <Transition name="rm-mark-motion" :css="Boolean(componentMotion)">
        <svg v-if="indeterminate || model" class="base-checkbox__mark" width="12" height="12" viewBox="0 0 16 16" fill="none"
          stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path pathLength="1" :d="indeterminate ? 'M3.5 8h9' : 'M3.5 8.5l3 3 6-7'" />
        </svg>
      </Transition>
    </span>
    <span
      v-if="$slots.default"
      class="base-checkbox__label"
    ><slot /></span>
  </label>
</template>
