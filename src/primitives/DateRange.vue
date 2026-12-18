<script setup lang="ts">
import type { ControlSize } from '../fields/types';
import DateField from './DateField.vue';

/**
 * Paired start/end date fields with the cross-constraints wired in:
 * start never passes end and vice versa. Inline on wide layouts,
 * stacked full-width on narrow ones.
 */
withDefaults(
  defineProps<{
    fromLabel: string;
    toLabel: string;
    size?: ControlSize;
    disabled?: boolean;
  }>(),
  { size: 'md', disabled: false },
);

const start = defineModel<string>('start', { required: true });
const end = defineModel<string>('end', { required: true });
</script>

<template>
  <div class="base-date-range">
    <label class="base-date-range__field">
      <span class="base-date-range__label">{{ fromLabel }}</span>
      <DateField
        v-model="start"
        :max="end"
        :size="size"
        :disabled="disabled"
      />
    </label>
    <label class="base-date-range__field">
      <span class="base-date-range__label">{{ toLabel }}</span>
      <DateField
        v-model="end"
        :min="start"
        :size="size"
        :disabled="disabled"
      />
    </label>
  </div>
</template>
