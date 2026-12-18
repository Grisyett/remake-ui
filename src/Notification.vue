<script setup lang="ts">
import { computed } from 'vue';
import { usePresentation } from './presentation';

const props = withDefaults(defineProps<{
  message: string;
  title?: string;
  tone?: 'info' | 'ok' | 'warning' | 'error';
  actionLabel?: string;
  actions?: { id: string; label: string }[];
  dismissLabel: string;
}>(), { tone: 'info', title: undefined, actionLabel: undefined, actions: undefined });

const emit = defineEmits<{ action: [id: string]; dismiss: [] }>();
const visual = usePresentation(props, { title: 'text' });
const buttons = computed(() => props.actions?.length ? props.actions : props.actionLabel ? [{ id: 'default', label: props.actionLabel }] : []);
</script>

<template>
  <div class="rm-notification" :class="`rm-notification--${tone}`">
    <span class="rm-notification__icon" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="10" cy="10" r="7.5" />
        <path v-if="tone === 'ok'" d="m6.7 10 2.2 2.2 4.5-4.5" />
        <path v-else-if="tone === 'error'" d="m7.3 7.3 5.4 5.4m0-5.4-5.4 5.4" />
        <path v-else-if="tone === 'warning'" d="M10 6.1v4.6m0 3h.01" />
        <path v-else d="M10 9.1v4.2m0-7h.01" />
      </svg>
    </span>
    <div class="rm-notification__content">
      <div :role="tone === 'error' ? 'alert' : 'status'">
        <p v-if="visual.title" class="rm-notification__title">{{ visual.title }}</p>
        <p class="rm-notification__message">{{ message }}</p>
      </div>
      <div v-if="buttons.length" class="rm-notification__actions">
        <button v-for="action in buttons" :key="action.id" type="button" @click="emit('action', action.id)">{{ action.label }}</button>
      </div>
    </div>
    <button class="rm-notification__close" type="button" :aria-label="dismissLabel" @click="emit('dismiss')">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m6 6 8 8M14 6l-8 8" /></svg>
    </button>
  </div>
</template>
