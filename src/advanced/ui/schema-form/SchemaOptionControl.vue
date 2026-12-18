<script setup lang="ts">
import { computed } from 'vue';
import type { JsonValue } from '../../types';
import BaseSearchSelect from '../search-select/BaseSearchSelect.vue';
import BaseComboBox from '../../../fields/ComboBox.vue';
import { textValue } from './lib/schema-fields';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
const props = defineProps<Pick<SchemaFieldControlProps, 'field' | 'value' | 'controlId' | 'invalid' | 'disabled' | 'icon'>>();
const emit = defineEmits<{ update: [value: JsonValue] }>();
const text = computed(() => textValue(props.value));
const comboOptions = computed(() => props.field.options.map(({ value, label, disabled }) => ({ value, label, disabled })));
const searchOptions = computed(() =>
  props.field.options.map((option) => ({
    value: option.value,
    label: option.label,
    disabled: option.disabled,
    iconUrl: option.meta?.iconUrl,
    detail: option.meta?.detail,
  })),
);
</script>

<template>
  <BaseSearchSelect
    v-if="field.kind === 'custom-search' || field.kind === 'search'"
    :id="controlId"
    :model-value="text"
    :options="searchOptions"
    :placeholder="field.placeholder"
    :allow-custom="field.kind === 'custom-search'"
    :invalid="invalid"
    :disabled="disabled"
    @update:model-value="emit('update', $event)"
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
    popup-class="popup-list"
    :id="controlId"
    :model-value="text || (typeof field.defaultValue === 'string' ? field.defaultValue : undefined)"
    :options="comboOptions"
    :placeholder="field.placeholder"
    :disabled="disabled"
    @update:model-value="emit('update', $event ?? '')"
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
