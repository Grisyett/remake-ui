<script setup lang="ts">
import { computed } from 'vue';
import { usePresentation } from './presentation';

const props = withDefaults(
  defineProps<{
    tone?: 'error' | 'warning' | 'info' | 'ok';
    title: string;
    compact?: boolean;
  }>(),
  { tone: 'error', compact: false },
);

const role = computed(() => (props.tone === 'error' ? 'alert' : 'status'));
const visual = usePresentation(props, { title: 'text' });
</script>

<template>
  <div
    class="base-alert"
    :class="[`base-alert--${tone}`, { 'base-alert--compact': compact }]"
    :role="role"
  >
    <p class="base-alert__title">
      {{ visual.title }}
    </p>
    <div
      v-if="$slots.default"
      class="base-alert__body"
    >
      <slot />
    </div>
  </div>
</template>
