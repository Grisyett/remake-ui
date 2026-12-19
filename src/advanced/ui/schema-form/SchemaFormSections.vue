<script setup lang="ts">
import type { SchemaSection } from './lib/schema-fields';
import type { SchemaRowEvents, SchemaRowProps } from './lib/schema-rows-props';
import SchemaFieldRows from './SchemaFieldRows.vue';

defineProps<{ sections: readonly SchemaSection[]; rows: SchemaRowProps }>();
const emit = defineEmits<SchemaRowEvents>();
</script>

<template>
  <section
    v-for="section in sections"
    :key="section.id ?? 0"
    class="base-schema-form__section"
    :aria-label="section.label || undefined"
  >
    <header v-if="section.label || section.hint" class="base-schema-form__header">
      <span v-if="section.label" class="base-schema-form__section-label">{{ section.label }}</span>
      <span v-if="section.hint" class="base-schema-form__section-hint">{{ section.hint }}</span>
    </header>
    <SchemaFieldRows
      v-bind="rows"
      :fields="section.fields"
      @update="(field, value) => emit('update', field, value)"
      @draft-error="(key, message) => emit('draftError', key, message)"
    />
  </section>
</template>
