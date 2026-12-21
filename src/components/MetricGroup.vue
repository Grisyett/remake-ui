<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{
  label: string;
  items: readonly { id: string; icon: Component; value: string | number }[];
  itemClass?: string;
}>();
</script>

<template>
  <span class="rm-metric-group" role="group" :aria-label="label">
    <span v-for="item in items" :key="item.id" class="rm-metric-group__item" :class="itemClass">
      <component :is="item.icon" :size="12" aria-hidden="true" />
      <span>{{ item.value }}</span>
    </span>
  </span>
</template>
