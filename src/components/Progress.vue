<script setup lang="ts">
import { computed, useId } from 'vue';
const props = withDefaults(defineProps<{ label: string; value: number; max?: number }>(), { max: 100 });
const id = useId();
const maximum = computed(() => Number.isFinite(props.max) && props.max > 0 ? props.max : 100);
const current = computed(() => Number.isFinite(props.value) ? Math.min(maximum.value, Math.max(0, props.value)) : 0);
</script>
<template><div class="rm-progress"><label :for="id">{{ label }}</label><progress :id="id" :value="current" :max="maximum">{{ current }} / {{ maximum }}</progress></div></template>
