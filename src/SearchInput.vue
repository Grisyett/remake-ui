<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { usePresentation } from './presentation';

const props = withDefaults(defineProps<{ label: string; clearLabel: string; placeholder?: string; disabled?: boolean; shortcut?: string; inputAttrs?: Record<string, string | boolean | undefined> }>(), {
  placeholder: '', disabled: false, shortcut: undefined,
});
const visual = usePresentation(props, { placeholder: 'text' });
const model = defineModel<string>({ required: true });
const emit = defineEmits<{ clear: [] }>();
const input = ref<HTMLInputElement | null>(null);
function focus() { input.value?.focus(); }
function clear() {
  if (props.disabled || !model.value) return;
  model.value = '';
  emit('clear');
  void nextTick(focus);
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.isComposing && model.value) {
    event.preventDefault();
    event.stopPropagation();
    clear();
  }
}
defineExpose({ focus });
</script>

<template>
  <div class="rm-search" :class="{ 'rm-search--disabled': disabled }">
    <svg class="rm-search__icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
    <input ref="input" v-model="model" v-bind="inputAttrs" class="rm-search__input" type="search" :aria-label="label" :placeholder="visual.placeholder" :disabled="disabled" @keydown="onKey" />
    <button v-if="model && !disabled" class="rm-search__clear" type="button" :aria-label="clearLabel" @click="clear">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 8 8M14 6l-8 8" /></svg>
    </button>
    <kbd v-else-if="shortcut && !model" class="rm-search__shortcut">{{ shortcut }}</kbd>
  </div>
</template>
