<script setup lang="ts">
import { ref } from 'vue';
import { TemplateEditor, type TemplateSuggestion } from '@remakelive/ui/advanced';

const single = ref('');
const locked = ref(false);
const multi = ref('');
const record = ref('A');
const suggestions = ref<TemplateSuggestion[]>([
  ...Array.from({ length: 65 }, (_, i) => ({ value: 'other.' + i, label: 'Other ' + i })),
  { value: 'event.name', label: 'Name', sample: 'Alice', sampleAllowed: true, example: 'Example' },
  { value: 'event.total', label: 'Total', sample: 0, sampleAllowed: true, example: 5 },
  { value: 'event.flag', label: 'Flag', sample: false, sampleAllowed: true },
  { value: 'event.code', label: 'Private', sample: 'hidden-value', sensitive: true, sampleAllowed: true },
  { value: 'event.type', label: 'Type', sample: 'not-authorized', type: 'string' },
  { value: 'event.empty', label: 'Empty' },
]);
</script>

<template>
  <div style="max-width: 320px">
    <button type="button" @mousedown.prevent @click="record = 'B'; suggestions = [{ value: 'event.b', label: 'Record B' }]">Switch</button>
    <button type="button" @mousedown.prevent @click="locked = !locked">Toggle readonly</button>
    <TemplateEditor :key="record" v-model="single" :readonly="locked" aria-label="Single line" :suggestions="suggestions" :max-length="120" />
    <TemplateEditor v-model="multi" aria-label="Message" :suggestions="suggestions" multiline :rows="3" accept-on-tab />
    <button type="button" @mousedown.prevent @click="suggestions = suggestions.map(s => ({ ...s, sampleAllowed: false }))">Revoke</button>
    <button type="button" @mousedown.prevent @click="multi = 'New document'">Replace</button>
    <output>{{ single }}</output>
  </div>
</template>
