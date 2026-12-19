<script setup lang="ts">
import { ref } from 'vue';
import { SchemaRenderer, type JsonObject, type SchemaNode } from '@remakelive/ui/advanced';

const values = ref<JsonObject>({ name: 'Norte', notifications: true, limit: 12 });
const message = ref('');
const schema: SchemaNode = {
  type: 'card', title: 'Preferencias del proyecto',
  children: [
    { type: 'form', schema: { properties: { name: { type: 'string', title: 'Proyecto' } } } },
    { type: 'checkbox', label: 'Recibir avisos', bind: 'notifications' },
    { type: 'range', label: 'Avisos por día', bind: 'limit', min: 1, max: 50,
      disabledWhen: { bind: 'notifications', values: [false] } },
    { type: 'button', label: 'Guardar', variant: 'primary', action: 'save' },
  ],
};
function handleAction(name: string, current: JsonObject) {
  if (name === 'save') message.value = 'Preferencias guardadas para ' + current.name;
}
</script>

<template>
  <SchemaRenderer v-model="values" :schema="schema" @action="handleAction" @update:model-value="message = ''" />
  <p v-if="message" role="status">{{ message }}</p>
</template>
