<script setup lang="ts">
import { computed } from 'vue';
const props = defineProps<{ steps: readonly string[]; label: string; interactive?: boolean }>();
const current = defineModel<number>({ default: 0 });
const active = computed(() => Math.max(0, Math.min(props.steps.length - 1, Math.trunc(current.value) || 0)));
function navigate(event: KeyboardEvent, index: number) {
  if (!props.interactive || event.altKey || event.ctrlKey || event.metaKey) return;
  const keys: Record<string, number> = {
    ArrowLeft: index - 1, ArrowUp: index - 1, ArrowRight: index + 1, ArrowDown: index + 1,
    Home: 0, End: props.steps.length - 1,
  };
  if (!Object.hasOwn(keys, event.key)) return;
  event.preventDefault();
  const next = Math.max(0, Math.min(props.steps.length - 1, keys[event.key]));
  current.value = next;
  const target = event.currentTarget;
  if (target instanceof HTMLElement) target.closest('ol')?.querySelectorAll('button')[next]?.focus();
}
</script>

<template>
  <div class="rm-tutorial-steps">
    <div class="rm-tutorial-steps__header">
      <strong>{{ label }}</strong>
      <span v-if="interactive && steps.length" role="status">{{ active + 1 }} / {{ steps.length }}</span>
    </div>
    <progress v-if="interactive && steps.length" :aria-label="label" :value="active + 1" :max="steps.length" />
    <ol :aria-label="label">
      <li v-for="(step, index) in steps" :key="index">
        <component :is="interactive ? 'button' : 'div'" class="rm-tutorial-steps__row"
          :type="interactive ? 'button' : undefined"
          :aria-current="interactive && index === active ? 'step' : undefined"
          @keydown="navigate($event, index)"
          @click="interactive && (current = index)">
          <span aria-hidden="true">{{ index + 1 }}</span>
          <span>{{ step }}</span>
        </component>
      </li>
    </ol>
  </div>
</template>
