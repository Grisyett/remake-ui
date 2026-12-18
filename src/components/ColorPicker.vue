<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
const props = withDefaults(defineProps<{ label: string; swatches?: string[] }>(), { swatches: () => [] });
const value = defineModel<string>({ required: true });
const draft = ref(value.value);
const id = useId();
const valid = computed(() => /^#[\da-f]{6}$/i.test(draft.value));
const swatches = computed(() => props.swatches.filter(color => /^#[\da-f]{6}$/i.test(color)));
watch(value, next => { draft.value = next; });
function update(event: Event) { draft.value = (event.target as HTMLInputElement).value; if (valid.value) value.value = draft.value; }
function choose(color: string) { value.value = color; draft.value = color; }
</script>
<template><div class="rm-field"><label :for="id">{{ label }}</label><div class="rm-input-group"><input :id="id" :value="draft" class="rm-input" type="text" maxlength="7" :aria-invalid="!valid || undefined" :aria-describedby="!valid ? `${id}-error` : undefined" @input="update" /><input type="color" :value="valid ? draft : '#000000'" :aria-label="`${label}: selector`" @input="choose(($event.target as HTMLInputElement).value)" /></div><small v-if="!valid" :id="`${id}-error`" class="rm-form-field__error">Usa un color hexadecimal, por ejemplo #123456.</small><div class="rm-color-swatches"><button v-for="color in swatches" :key="color" type="button" :style="{ background: color }" :aria-label="color" :aria-pressed="value.toLowerCase() === color.toLowerCase()" @click="choose(color)"></button></div></div></template>
