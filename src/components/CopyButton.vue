<script setup lang="ts">
import { ref } from 'vue';
import Button from '../Button.vue';
const props = withDefaults(defineProps<{ text: string; label?: string }>(), { label: 'Copiar' });
const status = ref('');
async function copy() { try { await navigator.clipboard.writeText(props.text); status.value = 'Copiado'; } catch { status.value = 'No se pudo copiar'; } }
</script>
<template><span class="rm-copy"><Button @click="copy">{{ label }}</Button><span role="status">{{ status }}</span></span></template>
