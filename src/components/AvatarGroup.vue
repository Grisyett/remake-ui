<script setup lang="ts">
import { computed } from 'vue';
import Avatar from './Avatar.vue';
const props = withDefaults(defineProps<{ items: { name: string; src?: string }[]; limit?: number }>(), { limit: 4 });
const count = computed(() => Number.isFinite(props.limit) ? Math.max(0, Math.floor(props.limit)) : 4);
</script>
<template><div class="rm-avatar-group"><Avatar v-for="(item, index) in items.slice(0, count)" :key="index" :name="item.name" :src="item.src" /><span v-if="items.length > count" class="rm-avatar-group__more" :aria-label="`${items.length - count} personas más`">+{{ items.length - count }}</span></div></template>
