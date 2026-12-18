<script setup lang="ts">
import { usePresentation } from '../../../presentation';
import type { StatusTone } from './status-types';
const props = withDefaults(defineProps<{ label: string; tone?: StatusTone }>(), { tone: 'neutral' });

const visual = usePresentation(props, { tone: ['neutral', 'info', 'success', 'warning', 'error'] });
</script>
<template>
  <span
    class="base-status"
    :class="`base-status--${visual.tone}`"
  >
    <span
      class="base-status__mark"
      aria-hidden="true"
    ></span>
    <span class="base-status__label">{{ label }}</span>
  </span>
</template>
