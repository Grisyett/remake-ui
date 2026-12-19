<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button } from '@remakelive/ui';
import { SessionRecoveryDialog, type SessionRecoveryState } from '@remakelive/ui/advanced';

const open = ref(false);
const state = ref<SessionRecoveryState>('unavailable');
const busy = ref(false);
const result = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;

function show(reason: SessionRecoveryState) {
  state.value = reason;
  result.value = '';
  open.value = true;
}

function retry() {
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    open.value = false;
    result.value = 'Conexión restablecida.';
  }, 1200);
}

function pair() {
  open.value = false;
  result.value = 'Se solicitó un nuevo inicio de sesión.';
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div style="display: flex; gap: var(--space-4); flex-wrap: wrap; align-items: center">
    <Button :disabled="busy" @click="show('unavailable')">Conexión perdida</Button>
    <Button :disabled="busy" @click="show('expired')">Sesión caducada</Button>
    <output>{{ result }}</output>
    <SessionRecoveryDialog v-model:open="open" :state="state" :busy="busy" @retry="retry" @pair="pair" />
  </div>
</template>
