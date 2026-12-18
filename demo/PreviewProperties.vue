<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Button } from '../src';
import BaseTextField from '@catalog-ui/text-field/BaseTextField.vue';
import BaseSwitch from '@catalog-ui/switch/BaseSwitch.vue';
import BaseComboBox from '@catalog-ui/combo-box/BaseComboBox.vue';
import BaseSpinBox from '@catalog-ui/spin-box/BaseSpinBox.vue';
import { controlsFor, type Control, type PropValue } from './previewProps';

const props = defineProps<{ id: string; values: Record<string, PropValue>; defaults?: Record<string, PropValue>; compact?: boolean }>();
const emit = defineEmits<{ update: [key: string, value: PropValue] }>();
const controls = computed(() => controlsFor(props.id));
const hasChanges = computed(() => Object.keys(props.values).length > 0);
const copied = ref('');
watch(() => props.values, () => { copied.value = ''; });
function value(control: Control) { return props.values[control.key] ?? props.defaults?.[control.key] ?? control.defaultValue; }
async function copy() {
  if (!hasChanges.value) return;
  try { await navigator.clipboard.writeText(JSON.stringify(props.values, null, 2)); copied.value = 'Cambios copiados'; }
  catch { copied.value = 'No se pudo copiar'; }
}
</script>

<template>
  <section v-if="controls.length" class="preview-properties" aria-label="Propiedades de la muestra">
    <div v-if="!compact" class="preview-properties__heading"><h2>Propiedades</h2><Button size="sm" :disabled="!hasChanges" aria-label="Copiar cambios en JSON" @click="copy">Copiar cambios</Button></div>
    <div class="preview-properties__grid">
      <div v-for="control in controls" :key="control.key" class="preview-properties__row">
        <span>{{ control.label }}</span>
        <BaseTextField v-if="control.kind === 'text'" :model-value="String(value(control))" :aria-label="control.label" @update:model-value="emit('update', control.key, $event)" />
        <BaseSwitch v-else-if="control.kind === 'boolean'" :model-value="Boolean(value(control))" :aria-label="control.label" @update:model-value="emit('update', control.key, $event)" />
        <BaseComboBox v-else-if="control.kind === 'select'" :model-value="String(value(control))" :options="control.options ?? []" :aria-label="control.label" @update:model-value="emit('update', control.key, $event)" />
        <BaseSpinBox v-else :model-value="Number(value(control))" :min="control.min" :max="control.max" :aria-label="control.label" @update:model-value="emit('update', control.key, $event)" />
      </div>
    </div>
    <span v-if="!compact" class="preview-properties__status" role="status">{{ copied }}</span>
  </section>
</template>
