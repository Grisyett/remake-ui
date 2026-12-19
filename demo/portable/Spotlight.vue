<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { Button } from '@remakelive/ui';
import { vSpotlight } from '@remakelive/ui/advanced';

const active = ref(false);
const saved = ref(false);

async function highlight() {
  // Escape and outside clicks can dismiss a highlight independently of its binding.
  active.value = false;
  saved.value = false;
  await nextTick();
  active.value = true;
}

function save() {
  active.value = false;
  saved.value = true;
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: var(--space-4); align-items: center">
    <Button @click="highlight">Destacar botón</Button>
    <Button v-spotlight="active" variant="primary" @click="save">Guardar</Button>
    <output>{{ saved ? 'Cambios guardados.' : 'Pulsa Esc para quitar el foco.' }}</output>
  </div>
</template>
