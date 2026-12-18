<script setup lang="ts">
import { ref, useId } from 'vue';
withDefaults(defineProps<{ label: string; disabled?: boolean; placeholder?: string }>(), { disabled: false, placeholder: '' });
const value = defineModel<string>({ required: true });
const visible = ref(false);
const id = useId();
</script>
<template>
  <div class="rm-field"><label :for="id">{{ label }}</label><div class="rm-input-group"><input :id="id" v-model="value" class="rm-input" :type="visible ? 'text' : 'password'" :disabled="disabled" :placeholder="placeholder" /><button type="button" class="rm-control" :disabled="disabled" :aria-label="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="visible" @click="visible = !visible">{{ visible ? 'Ocultar' : 'Mostrar' }}</button></div></div>
</template>
