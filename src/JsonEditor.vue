<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { highlightJson } from './jsonTokens';

const props = withDefaults(defineProps<{
  label: string;
  rows?: number;
  placeholder?: string;
  invalid?: boolean;
  highlight?: boolean;
}>(), { rows: 10, placeholder: '', invalid: false, highlight: true });
const model = defineModel<string>({ required: true });
const textarea = ref<HTMLTextAreaElement | null>(null);
const pre = ref<HTMLPreElement | null>(null);
const composing = ref(false);
const tokens = computed(() => props.highlight && !composing.value ? highlightJson(model.value) : null);
let resizeObserver: ResizeObserver | undefined;
function syncScroll() {
  if (!textarea.value || !pre.value) return;
  pre.value.style.width = `${textarea.value.clientWidth}px`;
  pre.value.style.height = `${textarea.value.clientHeight}px`;
  pre.value.scrollTop = textarea.value.scrollTop;
  pre.value.scrollLeft = textarea.value.scrollLeft;
}
watch([model, tokens], () => { void nextTick(syncScroll); });
onMounted(() => {
  if (textarea.value) {
    resizeObserver = new ResizeObserver(syncScroll);
    resizeObserver.observe(textarea.value);
  }
  syncScroll();
});
onBeforeUnmount(() => resizeObserver?.disconnect());
</script>

<template>
  <div class="rm-json-editor" :class="{ 'rm-json-editor--highlighted': tokens, 'rm-json-editor--invalid': invalid }">
    <pre v-if="tokens" ref="pre" class="rm-json-editor__highlight" aria-hidden="true"><span v-for="(token, index) in tokens" :key="index" :class="`rm-json-token--${token.kind}`">{{ token.text }}</span></pre>
    <textarea ref="textarea" v-model="model" class="rm-json-editor__input" :aria-label="label" :aria-invalid="invalid || undefined" :rows="rows" :placeholder="placeholder" wrap="off" spellcheck="false" @scroll="syncScroll" @compositionstart="composing = true" @compositionend="composing = false" />
  </div>
</template>
