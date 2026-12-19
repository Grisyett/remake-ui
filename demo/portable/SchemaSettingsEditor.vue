<script setup lang="ts">
import { ref } from 'vue';
import { SchemaSettingsEditor, type JsonObject } from '@remakelive/ui/advanced';

const settings = ref<JsonObject>({ channel: 'team', daily: true, limit: 5 });
const schema = {
  type: 'object',
  properties: {
    channel: { type: 'string', title: 'Canal', default: 'team' },
    daily: { type: 'boolean', title: 'Resumen diario', default: false },
    limit: { type: 'integer', title: 'Avisos por día', minimum: 1, maximum: 50, default: 10 },
    recipients: { type: 'array', title: 'Destinatarios', default: ['equipo'] },
  },
};
const uiHints = { fields: { recipients: { advanced: true } } };
const fieldOptions = { channel: [
  { value: 'team', label: 'Equipo' },
  { value: 'private', label: 'Personal' },
] };
const presets = [
  { id: 'quiet', label: 'Esencial', hint: 'Un solo resumen al día', values: { daily: true, limit: 1 } },
  { id: 'live', label: 'Al momento', hint: 'Hasta veinte avisos diarios', values: { daily: false, limit: 20 } },
];
</script>

<template>
  <div style="width: 100%">
    <SchemaSettingsEditor
      v-model="settings"
      :schema="schema"
      :ui-hints="uiHints"
      :field-options="fieldOptions"
      :presets="presets"
    />
    <p>Último límite guardado · {{ settings.limit }} avisos al día</p>
  </div>
</template>
