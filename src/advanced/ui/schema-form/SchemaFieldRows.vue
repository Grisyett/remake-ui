<script setup lang="ts">
import { computed } from 'vue';
import { ownField } from './lib/own-field';
import type { SchemaFieldDescriptor } from './lib/schema-fields';
import type { SchemaRowEvents, SchemaRowProps } from './lib/schema-rows-props';
import SchemaFieldControl from './SchemaFieldControl.vue';

const props = defineProps<SchemaRowProps & { fields: readonly SchemaFieldDescriptor[] }>();
const emit = defineEmits<SchemaRowEvents>();

const rows = computed(() => props.fields.map(field => {
  // Encode each non-alphanumeric code unit, including the escape character itself.
  // This keeps "a.b", "a b" and "a-b" distinct and reserves "-hint" and "-error".
  const key = field.key.replace(/[^a-zA-Z0-9]/g, char => `_${char.charCodeAt(0).toString(16)}_`);
  const id = `${props.formId}-${key}`;
  const error = ownField(props.fieldErrors, field.key);
  const describedBy = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const value = ownField(props.values, field.key);
  const group = field.kind === 'multiselect' || field.kind === 'keyvalue';
  return { field, id, error, describedBy, group, value: value === undefined ? field.defaultValue : value };
}));
</script>

<template>
  <div class="schema-field-rows" :class="{ 'schema-field-rows--compact': compact }">
    <template v-for="{ field, id, value, error, describedBy, group } in rows" :key="field.key">
      <component
        :is="group ? 'span' : 'label'"
        v-if="field.kind !== 'boolean'"
        :class="compact ? 'schema-field-rows__sr' : 'schema-field-rows__label'"
        :for="group ? undefined : id"
        :data-required="field.required || undefined"
      >{{ field.label }}</component>
      <span v-else-if="!compact" aria-hidden="true" />
      <div
        class="schema-field-rows__control"
        :class="{ 'schema-field-rows__control--boolean': field.kind === 'boolean' && !compact }"
        :data-guide="`action-field:${field.key}`"
      >
        <label
          v-if="field.kind === 'boolean' && !compact"
          class="schema-field-rows__boolean-label"
          :for="id"
          :data-required="field.required || undefined"
        >{{ field.label }}</label>
        <SchemaFieldControl
          :field="field"
          :value="value"
          :control-id="id"
          :described-by="describedBy"
          :required="field.required"
          :invalid="Boolean(error)"
          :disabled="disabled || field.readOnly"
          :bare="field.kind === 'boolean' && !compact"
          :switches="switches"
          :compact="compact"
          :icon="compact ? ownField(fieldIcons, field.key) : undefined"
          :suggestions="field.template ? suggestionsFor?.(field.key) : undefined"
          :open-media-picker="openMediaPicker"
          @update="next => emit('update', field, next)"
          @draft-error="message => emit('draftError', field.key, message)"
        />
        <p v-if="field.hint" :id="`${id}-hint`" :class="compact ? 'schema-field-rows__sr' : 'schema-field-rows__hint'">
          {{ field.hint }}
        </p>
        <p v-if="error" :id="`${id}-error`" class="schema-field-rows__error" role="alert">
          {{ error }}
        </p>
      </div>
    </template>
  </div>
</template>
