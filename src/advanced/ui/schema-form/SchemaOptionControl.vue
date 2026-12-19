<script setup lang="ts">
import { computed } from 'vue';
import type { JsonValue } from '../../types';
import BaseSearchSelect from '../search-select/BaseSearchSelect.vue';
import BaseComboBox from '../../../fields/ComboBox.vue';
import { acceptsValue, textValue } from './lib/schema-fields';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
import { useFieldLock } from './lib/use-field-lock';

const props = defineProps<Pick<SchemaFieldControlProps,
  'field' | 'value' | 'controlId' | 'invalid' | 'disabled' | 'icon' | 'required' | 'describedBy'
>>();
const emit = defineEmits<{ update: [value: JsonValue] }>();
const locked = useFieldLock(props);
const selected = computed(() => {
  const value = props.value === undefined ? props.field.defaultValue : props.value;
  return value == null ? undefined : textValue(value);
});
const searchOptions = computed(() =>
  props.field.options.map((option) => ({
    value: option.value,
    label: option.label,
    disabled: option.disabled,
    iconUrl: option.meta?.iconUrl,
    detail: option.meta?.detail,
  })),
);

function select(value: string | undefined): void {
  if (locked.value) return;
  if (!props.field.numericOptions) {
    emit('update', value ?? '');
    return;
  }
  if (!value?.trim()) return;
  const number = Number(value);
  if (acceptsValue(props.field, number)) emit('update', number);
}
</script>

<template>
  <BaseSearchSelect
    v-if="field.kind === 'custom-search' || field.kind === 'search'"
    :id="controlId"
    :model-value="selected ?? ''"
    :options="searchOptions"
    :placeholder="field.placeholder"
    :allow-custom="field.kind === 'custom-search'"
    :invalid="invalid"
    :aria-invalid="invalid || undefined"
    :aria-describedby="describedBy"
    :aria-required="required || undefined"
    :disabled="locked"
    @update:model-value="select"
  >
    <template
      v-if="icon"
      #prefix
    >
      <component
        :is="icon"
        :size="14"
      />
    </template>
  </BaseSearchSelect>

  <BaseComboBox
    v-else
    :id="controlId"
    popup-class="popup-list"
    :model-value="selected"
    :options="field.options"
    :placeholder="field.placeholder"
    :aria-invalid="invalid || undefined"
    :aria-describedby="describedBy"
    :aria-required="required || undefined"
    :disabled="locked"
    @update:model-value="select"
  >
    <template
      v-if="icon"
      #prefix
    >
      <component
        :is="icon"
        :size="14"
      />
    </template>
  </BaseComboBox>
</template>
