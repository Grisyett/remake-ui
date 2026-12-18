<script setup lang="ts">withDefaults(defineProps<{ vertical?: boolean }>(), { vertical: false });</script>
<template><div class="rm-separator" :class="{ 'rm-separator--vertical': vertical }" role="separator" :aria-orientation="vertical ? 'vertical' : 'horizontal'"></div></template>
