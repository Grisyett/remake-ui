<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useSplitAttrs } from './fields/use-split-attrs';
import { highlightJson } from './jsonTokens';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  label: string;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  highlight?: boolean;
}>(), { rows: 10, placeholder: '', invalid: false, highlight: true });
const model = defineModel<string>({ required: true });
const { rootAttrs, controlAttrs } = useSplitAttrs();
const textarea = useTemplateRef('textarea');
const pre = useTemplateRef('pre');
const compositionStart = ref<string | null>(null);
const composing = computed(() => compositionStart.value !== null);
const draft = computed({
  get: () => model.value,
  set(value: string) {
    // Vue delays textarea updates during IME composition. An external replacement takes priority.
    if (props.disabled || props.readonly || (composing.value && compositionStart.value !== model.value)) {
      if (textarea.value) textarea.value.value = model.value;
      return;
    }
    model.value = value;
  },
});
const tokens = computed(() => {
  if (!props.highlight || composing.value || !model.value) return null;
  const highlighted = highlightJson(model.value);
  // Native textareas display CR and CRLF as LF. Match them in the overlay only.
  if (highlighted && model.value.includes('\r')) {
    for (const token of highlighted) token.text = token.text.replace(/\r\n?/g, '\n');
  }
  return highlighted;
});

defineExpose({
  focus: () => textarea.value?.focus(),
  select: () => textarea.value?.select(),
  selection: () => textarea.value ? { start: textarea.value.selectionStart, end: textarea.value.selectionEnd } : null,
  setSelection: (start: number, end: number = start) => textarea.value?.setSelectionRange(start, end),
});

let resizeObserver: ResizeObserver | undefined;
function syncScroll() {
  if (!textarea.value || !pre.value) return;
  pre.value.style.width = `${textarea.value.clientWidth}px`;
  pre.value.style.height = `${textarea.value.clientHeight}px`;
  pre.value.scrollTop = textarea.value.scrollTop;
  pre.value.scrollLeft = textarea.value.scrollLeft;
}
watch([tokens, () => props.rows], syncScroll, { flush: 'post' });
onMounted(() => {
  if (textarea.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncScroll);
    resizeObserver.observe(textarea.value);
  }
  syncScroll();
});
onBeforeUnmount(() => resizeObserver?.disconnect());
</script>

<template>
  <div
    v-bind="rootAttrs"
    class="rm-json-editor"
    :class="{ 'rm-json-editor--highlighted': tokens, 'rm-json-editor--invalid': invalid, 'rm-json-editor--disabled': disabled }"
  >
    <pre v-if="tokens" ref="pre" class="rm-json-editor__highlight" aria-hidden="true"><span v-for="(token, index) in tokens" :key="index" :class="`rm-json-token--${token.kind}`">{{ token.text }}</span></pre>
    <textarea
      ref="textarea"
      v-model="draft"
      class="rm-json-editor__input"
      :aria-label="label"
      :aria-invalid="invalid || undefined"
      :rows="rows"
      :placeholder="placeholder"
      :maxlength="maxLength"
      :disabled="disabled"
      :readonly="readonly"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
      v-bind="controlAttrs"
      wrap="off"
      @scroll="syncScroll"
      @compositionstart="compositionStart = model"
      @compositionend="compositionStart = null"
      @change="compositionStart = null"
    />
  </div>
</template>
