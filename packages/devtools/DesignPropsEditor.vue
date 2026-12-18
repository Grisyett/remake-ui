<script setup lang="ts">
import { useDesignAdapter } from './adapter';
import type { DesignField, DesignValue } from './design-props';

defineProps<{ fields: DesignField[]; draft?: Map<DesignField | string, DesignValue> }>();
defineEmits<{ edit: [key: DesignField, value: DesignValue] }>();
const { t, components } = useDesignAdapter();
const { BaseCompactSelect, BaseSwitch, BaseTextField } = components;
</script>

<template>
  <div class="grid min-w-0 gap-[var(--space-3)]">
    <div
      v-for="field in fields"
      :key="field.name"
      class="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-[var(--space-4)]"
    >
      <span :class="draft?.has(field) ? 'text-[color:var(--color-text-accent)]' : ''" :title="field.name">
        {{ t(`designDevtools.fields.${field.name}`) }}
      </span>
      <BaseTextField
        v-if="field.kind === 'text'"
        :model-value="String(draft?.get(field) ?? field.original())"
        :aria-label="t(`designDevtools.fields.${field.name}`)"
        @update:model-value="$emit('edit', field, $event)"
      />
      <BaseSwitch
        v-else-if="field.kind === 'switch'"
        :model-value="Boolean(draft?.get(field) ?? field.original())"
        :aria-label="t(`designDevtools.fields.${field.name}`)"
        @update:model-value="$emit('edit', field, $event)"
      />
      <BaseCompactSelect
        v-else
        class="justify-between"
        :model-value="String(draft?.get(field) ?? field.original())"
        :aria-label="t(`designDevtools.fields.${field.name}`)"
        :options="field.kind.map(value => ({ value, label: t(`designDevtools.choices.${value}`) }))"
        @update:model-value="$emit('edit', field, $event)"
      />
    </div>
  </div>
</template>
