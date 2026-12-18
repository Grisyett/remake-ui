<script setup lang="ts">defineProps<{ label: string }>();</script>
<template><span class="rm-spinner" role="status"><span class="rm-spinner__wheel" aria-hidden="true"></span><span>{{ label }}</span></span></template>
