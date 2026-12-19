<script setup lang="ts">
import IconArrowUpRight from '../../../../packages/icons/icons/IconArrowUpRight.vue';
import BaseStatus from '../status/BaseStatus.vue';
import type { StatusTone } from '../status/status-types';
import { vTooltip } from '../tooltip/v-tooltip';
import { deactivateSpotlight, vSpotlight } from './v-spotlight';

defineProps<{
  label: string;
  actionLabel: string;
  tone?: StatusTone;
  disabled?: boolean;
  detail?: string;
  /** Opt in to dimming the rest of the page until the action is acknowledged. */
  spotlight?: boolean;
}>();
</script>

<template>
  <button
    v-tooltip="detail"
    v-spotlight="Boolean(spotlight && !disabled)"
    type="button"
    class="rm-status-action"
    :disabled="disabled"
    :aria-label="`${label}. ${actionLabel}`"
    :aria-description="detail"
    @click="spotlight && deactivateSpotlight($event.currentTarget as HTMLElement)"
  >
    <BaseStatus :label="label" :tone="tone" />
    <span class="rm-status-action__hint">
      {{ actionLabel }}
      <IconArrowUpRight :size="12" />
    </span>
  </button>
</template>
