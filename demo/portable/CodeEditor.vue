<script setup lang="ts">
import { computed, ref } from 'vue';
import { CodeEditor, type CodeEditorDiagnostic } from '@remakelive/ui/advanced';

const source = ref('Hola, {{ nombre }}.\nEl proyecto {{ proyecto }} ya está listo.');
const values = new Map([['nombre', 'Marta'], ['proyecto', 'Norte']]);
const variables = /\{\{\s*(\w+)\s*\}\}/g;
const diagnostic = computed<CodeEditorDiagnostic | null>(() => {
  for (const match of source.value.matchAll(variables)) {
    const name = match[1];
    if (values.has(name)) continue;
    const start = match.index + match[0].indexOf(name);
    const lines = source.value.slice(0, start).split('\n');
    return { line: lines.length, column: lines.at(-1)!.length + 1, message: 'Variable desconocida. Usa nombre o proyecto.' };
  }
  return null;
});
const preview = computed(() => source.value.replace(variables, (text, name) => values.get(name) ?? text));
</script>

<template>
  <CodeEditor v-model="source" aria-label="Plantilla de bienvenida" :rows="5" :error-mark="diagnostic" />
  <p>Prueba a cambiar «nombre» por una variable desconocida.</p>
  <output style="white-space: pre-wrap; overflow-wrap: anywhere">{{ preview }}</output>
</template>
