<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { computed, ref, useId } from 'vue';

const props = withDefaults(defineProps<{
  title?: string; count?: number; initiallyOpen?: boolean; open?: boolean;
  inline?: boolean; dense?: boolean; toggleClass?: string; disabled?: boolean;
}>(), { open: undefined, initiallyOpen: false });
const emit = defineEmits<{ 'update:open': [value: boolean] }>();
const localOpen = ref(props.initiallyOpen);
const expanded = computed(() => props.open ?? localOpen.value);
const id = useId();
function toggle() {
  const next = !expanded.value;
  localOpen.value = next;
  emit('update:open', next);
}
</script>

<template>
  <component :is="inline ? 'span' : 'section'" class="rm-disclosure" :data-rm-motion="componentMotion" :class="{ 'rm-disclosure--inline': inline, 'rm-disclosure--dense': dense }">
    <button :id="`${id}-toggle`" type="button" class="rm-disclosure__toggle" :class="toggleClass" :aria-expanded="expanded" :aria-controls="id" :disabled="disabled" @click="toggle">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg>
      <span class="rm-disclosure__label"><slot name="summary">{{ title }}</slot></span><span v-if="count !== undefined" class="rm-disclosure__count">{{ count }}</span>
    </button>
    <component :is="inline ? 'span' : 'div'" :id="id" class="rm-disclosure__body" role="region" :aria-labelledby="`${id}-toggle`" :hidden="!expanded" :inert="!expanded"><slot /></component>
  </component>
</template>
