<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@remakelive/ui';
import { LogViewer, type LogEntry } from '@remakelive/ui/advanced';

const example: LogEntry[] = [
  { id: 1, timestamp: '2026-04-24T09:15:00Z', level: 'info', source: 'Proyecto', message: 'Se abrió el proyecto Norte.' },
  { id: 2, timestamp: '2026-04-24T09:15:21Z', level: 'info', source: 'Medios', message: 'Se importaron 8 imágenes.', details: { carpeta: 'Portadas', archivos: 8 } },
  { id: 3, timestamp: '2026-04-24T09:15:35Z', level: 'warning', source: 'Medios', message: 'La portada supera los 2 MB.', code: 'IMG_SIZE', details: { archivo: 'norte.jpg', megabytes: 2.7 } },
  { id: 4, timestamp: '2026-04-24T09:15:49Z', level: 'info', source: 'Proyecto', message: 'Se guardó la versión 12.' },
  { id: 5, timestamp: '2026-04-24T09:16:02Z', level: 'error', source: 'Publicación', message: 'Se agotó el tiempo de espera.', repeatCount: 2, details: { estado: 504, reintento: true } },
  { id: 6, timestamp: '2026-04-24T09:16:09Z', level: 'success', source: 'Publicación', message: 'Se publicó la versión 12.', details: { proyecto: 'Norte', versión: 12 } },
];
const entries = ref(example);
</script>

<template>
  <LogViewer
    :key="entries.length ? 'sample' : 'empty'"
    :entries="entries"
    :page-size="4"
    label="Registro del proyecto Norte"
    filename="registro-norte.json"
    clearable
    @clear="entries = []"
  />
  <Button v-if="!entries.length" @click="entries = example">
    Restaurar eventos de ejemplo
  </Button>
</template>
