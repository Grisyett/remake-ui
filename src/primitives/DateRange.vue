<script setup lang="ts">
import { nextTick } from 'vue';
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

function syncInput(event: Event, side: 'start' | 'end'): void {
  const input = event.target;
  if (input instanceof HTMLInputElement && (input.validity.rangeOverflow || input.validity.rangeUnderflow)) {
    void nextTick(() => { input.value = side === 'start' ? start.value : end.value; });
  }
}
</script>

<template>
  <div class="base-date-range">
    <label class="base-date-range__field">
      <span class="base-date-range__label">{{ fromLabel }}</span>
      <DateField
        :model-value="start"
        @update:model-value="value => start = value && end && value > end ? end : value"
        @input="syncInput($event, 'start')"
        :max="end"
        :size="size"
        :disabled="disabled"
      />
    </label>
    <label class="base-date-range__field">
      <span class="base-date-range__label">{{ toLabel }}</span>
      <DateField
        :model-value="end"
        @update:model-value="value => end = value && start && value < start ? start : value"
        @input="syncInput($event, 'end')"
        :min="start"
        :size="size"
        :disabled="disabled"
      />
    </label>
  </div>
</template>
