<script setup lang="ts">
defineProps<{ label?: string }>();
</script>

<template>
  <footer class="rm-status-bar" :aria-label="label">
    <slot name="leading" />
    <span class="rm-status-bar__spacer" aria-hidden="true" />
    <slot />
    <slot name="actions" />
  </footer>
</template>
