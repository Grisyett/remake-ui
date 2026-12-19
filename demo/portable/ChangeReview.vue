<script setup lang="ts">
import { ref } from 'vue';
import { ChangeReview, type ChangeReviewItem } from '@remakelive/ui/advanced';

const items = ref<ChangeReviewItem[]>([
  {
    id: 'welcome', title: 'Mensaje de bienvenida', subtitle: 'Primer contacto',
    before: { canal: 'Chat', mensaje: 'Hola', demora: 5, activo: true },
    after: { canal: 'Chat', mensaje: '¡Bienvenido!', demora: 2, activo: true },
  },
  {
    id: 'thanks', title: 'Agradecimiento', editable: true,
    after: { canal: 'Chat', mensaje: '¡Gracias por participar!' },
  },
  { id: 'reminder', title: 'Recordatorio anterior', before: { intervalo: 30 } },
  { id: 'close', title: 'Despedida', before: { activo: true }, after: { activo: true } },
]);

function rename(id: string, name: string) {
  const item = items.value.find(entry => entry.id === id);
  if (item) item.title = name;
}
</script>

<template>
  <ChangeReview :items="items" :initially-open="['welcome']" @rename="rename" />
</template>
