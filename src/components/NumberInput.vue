<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { normalizeNumber } from './numberValue';
const props = withDefaults(defineProps<{ label: string; min?: number; max?: number; step?: number; disabled?: boolean }>(), { min: -Infinity, max: Infinity, step: 1, disabled: false });
const value = defineModel<number>({ required: true });
const id = useId();
const draft = ref(String(value.value));
watch(value, next => { draft.value = String(next); });
const actualStep = computed(() => Number.isFinite(props.step) && props.step > 0 ? props.step : 1);
function commit(next: number) {
  if (!Number.isFinite(next)) { draft.value = String(value.value); return; }
  value.value = normalizeNumber(next, props.min, props.max, actualStep.value);
  draft.value = String(value.value);
}
function change(event: Event) { const text = (event.target as HTMLInputElement).value; if (text.trim()) commit(Number(text)); else draft.value = String(value.value); }
</script>
<template>
  <div class="rm-field"><label :for="id">{{ label }}</label><div class="rm-input-group">
    <button type="button" class="rm-control" :disabled="disabled || value <= min" :aria-label="`Reducir ${label}`" @click="commit(value - actualStep)">−</button>
    <input :id="id" v-model="draft" class="rm-input" type="number" :min="Number.isFinite(min) ? min : undefined" :max="Number.isFinite(max) ? max : undefined" :step="actualStep" :disabled="disabled" @change="change" />
    <button type="button" class="rm-control" :disabled="disabled || value >= max" :aria-label="`Aumentar ${label}`" @click="commit(value + actualStep)">+</button>
  </div></div>
</template>
