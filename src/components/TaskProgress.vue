<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{
  label: string;
  value?: number | null;
  max?: number;
  state?: 'running' | 'queued' | 'succeeded' | 'failed' | 'cancelled';
  status?: string;
  progressLabel?: string;
  compact?: boolean;
  showProgress?: boolean;
  as?: 'div' | 'li';
}>(), {
  max: 100, state: 'running', status: '', as: 'div', showProgress: undefined,
});

const liveRole = computed(() => props.state === 'failed' ? 'alert' : 'status');
const maximum = computed(() => Number.isFinite(props.max) && props.max > 0 ? props.max : 100);
const current = computed(() => typeof props.value === 'number' && Number.isFinite(props.value)
  ? Math.min(maximum.value, Math.max(0, props.value)) : undefined);
const active = computed(() => props.state === 'running' || props.state === 'queued');
const visibleProgress = computed(() => props.showProgress ?? active.value);
</script>

<template>
  <component :is="as" class="rm-task-progress" :class="[
    `rm-task-progress--${state}`, { 'rm-task-progress--compact': compact },
  ]" :role="as === 'li' ? undefined : liveRole">
    <span v-if="$slots.icon" class="rm-task-progress__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="rm-task-progress__label" :role="as === 'li' && !status && !$slots.status ? liveRole : undefined"><slot name="label">{{ label }}</slot></span>
    <progress v-if="visibleProgress" class="rm-task-progress__bar"
      :value="current" :max="maximum" :aria-label="progressLabel || label" />
    <span v-if="status || $slots.status" class="rm-task-progress__status"
      :role="as === 'li' ? liveRole : undefined">
      <slot name="status">{{ status }}</slot>
    </span>
    <div v-if="$slots.actions" class="rm-task-progress__actions"><slot name="actions" /></div>
  </component>
</template>
