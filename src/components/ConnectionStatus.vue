<script setup lang="ts">
withDefaults(defineProps<{
  label: string;
  tone?: 'online' | 'busy' | 'offline' | 'error';
}>(), { tone: 'offline' });
</script>

<template>
  <span class="rm-connection connection-indicator" :class="'connection-indicator--' + tone" role="status">
    <span class="connection-indicator__dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>
