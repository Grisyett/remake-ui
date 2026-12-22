<script setup lang="ts" generic="T extends string | number">
import { useSplitAttrs } from './use-split-attrs';
import { useComponentMotion } from '../component-motion';

defineOptions({ inheritAttrs: false });

defineProps<{
  value: T;
  disabled?: boolean;
}>();

const model = defineModel<T>();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const componentMotion = useComponentMotion();
</script>

<template>
  <label
    v-bind="rootAttrs"
    class="base-radio"
    :data-rm-motion="componentMotion"
    :class="{ 'base-radio--disabled': disabled }"
  >
    <input
      v-bind="controlAttrs"
      v-model="model"
      class="base-radio__input"
      type="radio"
      :value="value"
      :disabled="disabled"
    >
    <span
      v-if="$slots.default"
      class="base-radio__label"
    ><slot /></span>
  </label>
</template>
