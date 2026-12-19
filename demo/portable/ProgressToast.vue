<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@remakelive/ui';
import { ProgressToast } from '@remakelive/ui/advanced';

const visible = ref(true);
const done = ref(3);
const total = 5;

function restart() {
  visible.value = true;
  done.value = 0;
}
</script>

<template>
  <div style="display: grid; gap: var(--space-5); justify-items: start; width: 100%">
    <ProgressToast
      v-if="visible"
      label="Exportar proyecto"
      :progress="done / total"
      :state="done === total ? 'success' : 'running'"
      :message="`${done} de ${total} archivos exportados`"
      @dismiss="visible = false"
    />
    <Button v-if="visible && done < total" @click="done++">Exportar siguiente</Button>
    <Button v-else @click="restart">Reiniciar exportación</Button>
  </div>
</template>
