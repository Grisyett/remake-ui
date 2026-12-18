<script setup lang="ts">
import { usePresentation } from './presentation';
const props = defineProps<{
  title: string;
  description?: string;
}>();

const visual = usePresentation(props, { title: 'text', description: 'text' });
</script>

<template>
  <div
    class="base-empty-state"
    role="status"
  >
    <span
      v-if="$slots.icon"
      class="base-empty-state__icon"
    ><slot name="icon" /></span>
    <p class="base-empty-state__title">
      {{ visual.title }}
    </p>
    <p
      v-if="visual.description"
      class="base-empty-state__description"
    >
      {{ visual.description }}
    </p>
    <slot />
  </div>
</template>
