<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { useUiLocale } from '../../locale';
import type { JsonObject, JsonValue } from '../../types';
import BaseDisclosure from '../disclosure/BaseDisclosure.vue';
import { ownField } from './lib/own-field';
import { acceptsValue, createFormResolver, type SchemaFieldDescriptor, type SchemaOption } from './lib/schema-fields';
import type { SchemaRowOptions, SchemaRowProps } from './lib/schema-rows-props';
import SchemaFormSections from './SchemaFormSections.vue';

const props = defineProps<SchemaRowOptions & {
  schema: JsonObject;
  uiHints?: JsonObject;
  fieldOptions?: Readonly<Record<string, readonly SchemaOption[]>>;
}>();

const model = defineModel<JsonObject>({ required: true });
const emit = defineEmits<{
  /** Structured JSON drafts which cannot yet be committed to the model. */
  draftErrors: [errors: Readonly<Record<string, string>>];
}>();
const { t, locale, localizedText } = useUiLocale();
const formId = useId();
const advancedOpen = ref(false);

const resolveForm = computed(() => {
  void locale.value;
  return createFormResolver(props.schema, props.uiHints, props.fieldOptions ?? {}, localizedText);
});
const groups = computed(() => resolveForm.value(model.value));
const rows = computed<SchemaRowProps>(() => ({
  formId,
  values: model.value,
  fieldErrors: props.fieldErrors,
  suggestionsFor: props.suggestionsFor,
  openMediaPicker: props.openMediaPicker,
  disabled: props.disabled,
  switches: props.switches,
  compact: props.compact,
  fieldIcons: props.fieldIcons,
}));

// Reveal new errors, but respect a user's decision to close a section while editing elsewhere.
watch(
  () => new Set(groups.value.advanced.filter(field => ownField(props.fieldErrors, field.key)).map(field => field.key)),
  (keys, previous) => {
    for (const key of keys) {
      if (!previous?.has(key)) {
        advancedOpen.value = true;
        break;
      }
    }
  },
  { immediate: true },
);

const draftErrors = new Map<string, string>();
function setDraftError(key: string, message: string): void {
  if (message) draftErrors.set(key, message);
  else if (!draftErrors.delete(key)) return;
  emit('draftErrors', Object.fromEntries(draftErrors));
}

function update(field: SchemaFieldDescriptor, value: JsonValue): void {
  if (props.disabled || !acceptsValue(field, value) || Object.is(ownField(model.value, field.key), value)) return;
  model.value = { ...model.value, [field.key]: value };
}
</script>

<template>
  <div class="base-schema-form" :class="{ 'base-schema-form--compact': compact }" data-schema-form>
    <SchemaFormSections
      :sections="groups.basicSections"
      :rows="rows"
      @update="update"
      @draft-error="setDraftError"
    />
    <BaseDisclosure
      v-if="groups.advanced.length"
      v-model:open="advancedOpen"
      :title="t('schemaForm.advanced')"
      :count="groups.advanced.length"
    >
      <SchemaFormSections
        :sections="groups.advancedSections"
        :rows="rows"
        @update="update"
        @draft-error="setDraftError"
      />
    </BaseDisclosure>
  </div>
</template>
