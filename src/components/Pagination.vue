<script setup lang="ts">
import { computed } from 'vue';
import Button from '../Button.vue';
const props = defineProps<{ pages: number }>();
const page = defineModel<number>({ required: true });
const total = computed(() => Number.isFinite(props.pages) ? Math.max(1, Math.floor(props.pages)) : 1);
const current = computed(() => Math.min(total.value, Math.max(1, Math.floor(page.value) || 1)));
</script>
<template><nav class="rm-pagination" aria-label="Paginación"><Button :disabled="current <= 1" aria-label="Página anterior" @click="page = current - 1">←</Button><span aria-live="polite">{{ current }} / {{ total }}</span><Button :disabled="current >= total" aria-label="Página siguiente" @click="page = current + 1">→</Button></nav></template>
