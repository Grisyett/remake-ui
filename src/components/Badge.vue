<script setup lang="ts">withDefaults(defineProps<{ tone?: 'info' | 'ok' | 'warning' | 'error' }>(), { tone: 'info' });</script>
<template><span class="rm-badge" :class="`rm-badge--${tone}`"><slot /></span></template>
