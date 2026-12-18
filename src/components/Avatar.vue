<script setup lang="ts">
import { computed, ref, watch } from 'vue';
const props = withDefaults(defineProps<{ name: string; src?: string; size?: number }>(), { src: '', size: 36 });
const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });
const initials = computed(() => props.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => [...part][0]?.toLocaleUpperCase()).join(''));
const dimension = computed(() => Number.isFinite(props.size) ? Math.max(16, Math.min(160, props.size)) : 36);
</script>
<template><span class="rm-avatar" :style="{ width: `${dimension}px`, height: `${dimension}px` }" :aria-label="name" role="img"><img v-if="src && !failed" :src="src" alt="" @error="failed = true" /><span v-else aria-hidden="true">{{ initials }}</span></span></template>
