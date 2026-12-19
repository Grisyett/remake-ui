<script setup lang="ts">
import { ref } from 'vue';
import { Button } from '@remakelive/ui';
import { JsonRecordInspector, type JsonInspectorRecord } from '@remakelive/ui/advanced';

const records: JsonInspectorRecord[] = [
  {
    label: 'Pedido recibido', source: 'Tienda · 10:12',
    value: { pedido: 4821, cliente: 'Ana', productos: ['Cuaderno', 'Lápiz'], cupones: [], notas: null },
  },
  {
    label: 'Pago confirmado', source: 'Pagos · 10:14',
    value: { pedido: 4821, importe: 18.5, moneda: 'EUR', reembolso: false },
  },
  { label: 'Envío pendiente', source: 'Logística · 10:16' },
];
const index = ref(0);
const open = ref(true);
</script>

<template>
  <JsonRecordInspector v-if="open" v-model:index="index" :records="records" @close="open = false" />
  <Button v-else @click="open = true">Ver registros</Button>
</template>
