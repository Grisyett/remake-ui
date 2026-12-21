<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ readonly?: boolean; labels?: Record<string, string> }>();
const value = defineModel<Record<string, string | number | boolean>>({ required: true });
const id = useId();
function update(key: string, current: string | number | boolean, event: Event) {
  const input = event.target as HTMLInputElement;
  const next = typeof current === 'boolean' ? input.checked : typeof current === 'number' ? input.valueAsNumber : input.value;
  if (typeof next === 'number' && !Number.isFinite(next)) return;
  value.value = { ...value.value, [key]: next };
}
</script>
<template>
  <dl v-if="readonly" class="rm-property-grid">
    <div v-for="(current, key) in value" :key="key" class="rm-property-grid__row">
      <dt>{{ labels?.[key] ?? key }}</dt>
      <dd><slot name="value" :field="key" :value="current">{{ current }}</slot></dd>
    </div>
  </dl>
  <div v-else class="rm-property-grid"><div v-for="(current, key, index) in value" :key="key" class="rm-property-grid__row"><label :for="`${id}-${index}`">{{ labels?.[key] ?? key }}</label><input :id="`${id}-${index}`" class="rm-input" :type="typeof current === 'boolean' ? 'checkbox' : typeof current === 'number' ? 'number' : 'text'" :checked="typeof current === 'boolean' ? current : undefined" :value="typeof current !== 'boolean' ? current : undefined" @input="update(String(key), current, $event)" /></div></div></template>
