<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ControlSize } from '../types.ts';
import BaseTextField from './BaseTextField.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    size?: ControlSize;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
  }>(),
  { placeholder: undefined, size: 'md' },
);

const model = defineModel<string>({ default: '' });
const { t } = useI18n();
const field = useTemplateRef<InstanceType<typeof BaseTextField>>('field');

defineExpose({
  focus: () => field.value?.focus(),
  select: () => field.value?.select(),
});
</script>

<template>
  <BaseTextField
    ref="field"
    v-bind="$attrs"
    v-model="model"
    type="password"
    revealable
    :show-label="t('common.showValue')"
    :hide-label="t('common.hideValue')"
    :placeholder="props.placeholder"
    :size="props.size"
    :disabled="props.disabled"
    :readonly="props.readonly"
    :invalid="props.invalid"
  >
    <template
      v-if="$slots.prefix"
      #prefix
    >
      <slot name="prefix" />
    </template>
    <template
      v-if="$slots.suffix"
      #suffix
    >
      <slot name="suffix" />
    </template>
  </BaseTextField>
</template>
