<script setup lang="ts">
import Disclosure from './Disclosure.vue';
import type { Item } from './types';
defineProps<{ items: (Item & { content: string })[] }>();
</script>
<template><div class="rm-accordion"><Disclosure v-for="item in items" :key="item.id" :title="item.label" :disabled="item.disabled"><p>{{ item.content }}</p></Disclosure></div></template>
