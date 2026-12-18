<script setup lang="ts">
import { usePresentation } from './presentation';

const props = withDefaults(defineProps<{ as?: 'article' | 'section' | 'div'; flush?: boolean }>(), { as: 'article', flush: false });
const visual = usePresentation(props, { flush: 'switch' });
</script>

<template>
  <component :is="as" class="rm-card" :class="{ 'rm-card--flush': visual.flush }">
    <header v-if="$slots.header" class="rm-card__header"><slot name="header" /></header>
    <div class="rm-card__body"><slot /></div>
    <footer v-if="$slots.footer" class="rm-card__footer"><slot name="footer" /></footer>
  </component>
</template>
