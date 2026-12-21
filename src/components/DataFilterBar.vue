<script setup lang="ts">
import CollectionToolbar from '../primitives/CollectionToolbar.vue';

defineProps<{ label: string; count?: string }>();
</script>

<template>
  <CollectionToolbar :label="label" :count="count" class="rm-data-filter-bar">
    <template v-if="$slots.search" #search><slot name="search" /></template>
    <template v-if="$slots.default" #default><slot /></template>
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </CollectionToolbar>
</template>
