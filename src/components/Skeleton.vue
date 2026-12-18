<script setup lang="ts">
import { computed } from 'vue';
const props = withDefaults(defineProps<{ lines?: number }>(), { lines: 3 });
const count = computed(() => Math.min(20, Math.max(1, Math.floor(props.lines) || 1)));
</script>
<template><div class="rm-skeleton" aria-hidden="true"><span v-for="n in count" :key="n"></span></div></template>
