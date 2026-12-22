<script setup lang="ts">
import { useSplitAttrs } from './use-split-attrs';
import { useComponentMotion } from '../component-motion';

defineOptions({ inheritAttrs: false });
defineProps<{ disabled?: boolean }>();
const model = defineModel<boolean>({ default: false });
const { rootAttrs, controlAttrs } = useSplitAttrs();
const componentMotion = useComponentMotion();
</script>

<template>
  <label
    v-bind="rootAttrs"
    class="base-switch"
    :data-rm-motion="componentMotion"
    :class="{ 'base-switch--disabled': disabled }"
  >
    <input
      v-bind="controlAttrs"
      v-model="model"
      class="base-switch__input"
      type="checkbox"
      role="switch"
      :disabled="disabled"
    >
    <span
      class="base-switch__track"
      aria-hidden="true"
    ><span class="base-switch__thumb" /></span>
    <span v-if="$slots.default"><slot /></span>
  </label>
</template>
