<script setup lang="ts">
import { computed } from 'vue';
import type { JsonValue } from '../../types';
import BaseCheckbox from '../../../fields/Checkbox.vue';
import BaseSwitch from '../../../fields/Switch.vue';
import BaseColorField from '../../../primitives/ColorField.vue';
import BaseDateField from '../../../primitives/DateField.vue';
import BaseKeyValueEditor from '../key-value/BaseKeyValueEditor.vue';
import BaseSlider from '../../../fields/Slider.vue';
import BaseSpinBox from '../spin-box/BaseSpinBox.vue';
import BaseTagsInput from '../tags-input/BaseTagsInput.vue';
import BasePasswordField from '../text-field/BasePasswordField.vue';
import { numericValue, stringList, stringRecord, type SchemaOption } from './lib/schema-fields';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
import { useSchemaFieldInput } from './lib/use-schema-field-input';
import SchemaOptionControl from './SchemaOptionControl.vue';
import SchemaMediaControl from './SchemaMediaControl.vue';
import SchemaTextControl from './SchemaTextControl.vue';

const props = defineProps<SchemaFieldControlProps>();
const emit = defineEmits<{ update: [value: JsonValue]; draftError: [message: string] }>();
const input = useSchemaFieldInput(props, (value) => emit('update', value));
const { text, locked } = input;
const controlAttrs = computed(() => ({
  id: props.controlId,
  'aria-describedby': props.describedBy,
  'aria-invalid': props.invalid || undefined,
}));
const selected = computed(() => new Set(stringList(props.value)));
const numberValue = computed(() => numericValue(props.value, props.field));

function toggleOption(option: SchemaOption, checked: boolean): void {
  if (locked.value || option.disabled || selected.value.has(option.value) === checked) return;
  const next = new Set(selected.value);
  if (checked) next.add(option.value);
  else next.delete(option.value);
  emit('update', [...next]);
}
</script>

<template>
  <component
    :is="switches ? BaseSwitch : BaseCheckbox"
    v-if="field.kind === 'boolean'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :model-value="value === true || value === 'true'"
    :disabled="locked"
    @update:model-value="emit('update', $event)"
  >
    <template v-if="!bare">{{ field.label }}</template>
  </component>

  <SchemaOptionControl
    v-else-if="field.kind === 'custom-search' || field.kind === 'search' || field.kind === 'select'"
    :field="field"
    :value="value"
    :control-id="controlId"
    :described-by="describedBy"
    :required="required"
    :invalid="invalid"
    :disabled="disabled"
    :icon="icon"
    @update="emit('update', $event)"
  />

  <BaseKeyValueEditor
    v-else-if="field.kind === 'keyvalue'"
    v-bind="controlAttrs"
    role="group"
    :aria-label="field.label"
    :model-value="stringRecord(value)"
    :disabled="locked"
    @update:model-value="emit('update', $event)"
  />

  <BaseDateField
    v-else-if="field.kind === 'date' || field.kind === 'time'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :type="field.kind"
    :model-value="text"
    :disabled="locked"
    @update:model-value="emit('update', $event)"
  />

  <BaseColorField
    v-else-if="field.kind === 'color'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :model-value="text || '#000000'"
    :disabled="locked"
    @update:model-value="emit('update', $event)"
  />

  <BasePasswordField
    v-else-if="field.kind === 'secret'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :model-value="text"
    :placeholder="field.placeholder"
    :maxlength="field.maxLength"
    autocomplete="current-password"
    :invalid="invalid"
    :disabled="locked"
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
  </BasePasswordField>

  <span
    v-else-if="field.kind === 'range'"
    class="schema-control__range"
  >
    <BaseSlider
      v-bind="controlAttrs"
      :model-value="numberValue"
      :min="field.min ?? 0"
      :max="field.max ?? 100"
      :step="field.step ?? 1"
      :disabled="locked"
      @update:model-value="emit('update', $event)"
    />
    <span class="schema-control__range-value">{{ numberValue }}</span>
  </span>

  <BaseSpinBox
    v-else-if="field.kind === 'number' || field.kind === 'rating'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :model-value="numberValue"
    :min="field.min ?? (field.kind === 'rating' ? 0 : undefined)"
    :max="field.kind === 'rating' ? (field.max ?? 5) : field.max"
    :step="field.step ?? 1"
    :precision="field.kind === 'number' && !field.integer && field.step === undefined ? 'auto' : undefined"
    :orientation="compact ? 'horizontal' : undefined"
    :disabled="locked"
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
  </BaseSpinBox>

  <span
    v-else-if="field.kind === 'multiselect'"
    v-bind="controlAttrs"
    :aria-label="field.label"
    class="schema-control__choices"
    role="group"
  >
    <component
      :is="switches ? BaseSwitch : BaseCheckbox"
      v-for="option in field.options"
      :key="option.value"
      :model-value="selected.has(option.value)"
      :disabled="locked || option.disabled"
      @update:model-value="toggleOption(option, $event)"
    >
      {{ option.label }}
    </component>
  </span>

  <BaseTagsInput
    v-else-if="field.kind === 'tags'"
    v-bind="controlAttrs"
    :aria-required="required || undefined"
    :model-value="stringList(value)"
    :placeholder="field.placeholder"
    :disabled="locked"
    @update:model-value="emit('update', $event)"
  />

  <SchemaMediaControl
    v-else-if="field.kind === 'media'"
    :field="field"
    :value="value"
    :control-id="controlId"
    :described-by="describedBy"
    :required="required"
    :invalid="invalid"
    :disabled="disabled"
    :picker-error="input.pickerError.value"
    :can-pick="Boolean(openMediaPicker)"
    @update-path="input.updateMediaPath"
    @pick="input.pickMedia"
  />
  <SchemaTextControl
    v-else
    :field="field"
    :control-id="controlId"
    :described-by="describedBy"
    :required="required"
    :invalid="invalid"
    :disabled="disabled"
    :icon="icon"
    :text="text"
    :suggestions="suggestions"
    :variable-items="input.variableItems.value"
    :show-variables="input.showVariables.value"
    :variables-open="input.variablesOpen.value"
    :anchor="input.variablesAnchor"
    @update="emit('update', $event)"
    @draft-error="emit('draftError', $event)"
    @variables-open="input.variablesOpen.value = $event"
    @variable="input.insertVariable"
  />
</template>
