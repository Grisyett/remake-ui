<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch, type Component } from 'vue';
import TextField from '../../../fields/TextField.vue';
import TextArea from '../../../fields/TextArea.vue';
import { useAnchoredPosition } from '../../../fields/use-anchored-position';
import { useSplitAttrs } from '../../../fields/use-split-attrs';
import { useCodeHistory, type EditorSnapshot } from '../code/code-history';
import { useUiLocale } from '../../locale';
import { completionAt, preview, templateParts, validPath } from './lib/template-path';
import { useTemplateMirror } from './lib/use-template-mirror';
import type { TemplateSuggestion } from './lib/schema-suggestion';

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  suggestions: readonly TemplateSuggestion[];
  multiline?: boolean;
  rows?: number;
  monospace?: boolean;
  icon?: Component;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  maxLength?: number;
  acceptOnTab?: boolean;
}>();
const text = defineModel<string>({ required: true });
const { t } = useUiLocale();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const root = useTemplateRef('root');
const mirror = useTemplateRef('mirror');
const popup = useTemplateRef('popup');
const id = useId();
const composing = ref(false);
const caret = ref(-1);
const { record, move, clear } = useCodeHistory();
let localValue = text.value;
let before: EditorSnapshot | undefined;
let inputType = '';
let wasFocused = false;
const { field, sync, scroll, hover, hovered } = useTemplateMirror(root, mirror);
const active = ref(0);
const searching = ref(false);
const editable = computed(() => !props.disabled && !props.readonly);
const locked = computed(() => composing.value || !editable.value);
watch(editable, () => dismiss());
const source = computed(() => text.value.replace(/\r\n?/g, '\n'));
const parts = computed(() => templateParts(source.value));
const paths = computed(() => {
  const map = new Map<string, TemplateSuggestion>();
  for (const item of props.suggestions) {
    if (validPath(item.value) && (!map.has(item.value) || item.sensitive)) map.set(item.value, item);
  }
  return map;
});
const context = computed(() => searching.value && !locked.value ? completionAt(source.value, caret.value) : undefined);
const matches = computed(() => {
  const range = context.value;
  const result: TemplateSuggestion[] = [];
  if (range) {
    for (const item of paths.value.values()) {
      if (item.value.startsWith(range.prefix)) result.push(item);
      if (result.length === 50) break;
    }
  }
  return result;
});
const token = computed(() => {
  if (composing.value || props.disabled) return;
  const pos = hovered.value ?? caret.value;
  return parts.value.find(part => part.path && pos >= part.start && pos < part.start + part.text.length)?.path;
});
const details = computed(() => token.value && !matches.value.length
  ? token.value + ' · ' + preview(paths.value.get(token.value), t) : '');
const open = computed(() => Boolean(details.value || matches.value.length));
const { style, update } = useAnchoredPosition(root, popup, open, {
  offset: 4,
  get placement(): 'bottom-start' | 'top-start' { return matches.value.length ? 'bottom-start' : 'top-start'; },
});

onMounted(() => document.addEventListener('selectionchange', selectionChanged));
onBeforeUnmount(() => document.removeEventListener('selectionchange', selectionChanged));
watch([() => props.disabled, () => props.readonly, () => props.multiline], dismiss);
watch([source, composing, () => props.multiline], sync, { flush: 'post' });
watch(matches, () => {
  active.value = 0;
  if (popup.value) popup.value.scrollTop = 0;
});
watch([open, details, matches], () => {
  const panel = popup.value;
  if (!panel) return;
  if (panel.showPopover && !panel.matches(':popover-open')) panel.showPopover();
  update();
}, { flush: 'post' });

function dismiss() {
  searching.value = false;
  hovered.value = undefined;
  caret.value = -1;
}
function selectionChanged() {
  if (!root.value?.contains(document.activeElement)) return;
  const input = field();
  if (!input || document.activeElement !== input) return;
  wasFocused = true;
  const pos = input.selectionStart === input.selectionEnd ? input.selectionStart ?? -1 : -1;
  if (pos !== caret.value) {
    searching.value = false;
    caret.value = pos;
  }
  scroll();
}
function snapshot(value = localValue): EditorSnapshot {
  const input = field();
  return { value, start: input?.selectionStart ?? value.length, end: input?.selectionEnd ?? value.length,
    direction: input?.selectionDirection ?? undefined };
}

function write(value: string) {
  localValue = value;
  text.value = value;
  before = undefined;
  inputType = '';
}
watch(text, value => {
  if (value === localValue) return;
  // A different parent document also invalidates any in-flight composition.
  wasFocused = false;
  inputType = '';
  localValue = value;
  before = undefined;
  clear();
  dismiss();
});

function history(redo: boolean) {
  const input = field();
  if (!input || locked.value) return;
  const target = move(snapshot(), redo);
  if (!target) return;
  input.value = target.value;
  input.setSelectionRange(target.start, target.end, target.direction);
  write(target.value);
  dismiss();
}

function beforeInput(event: InputEvent) {
  if (locked.value || event.defaultPrevented) return;
  if (event.cancelable && (event.inputType === 'historyUndo' || event.inputType === 'historyRedo')) {
    event.preventDefault();
    history(event.inputType === 'historyRedo');
    return;
  }
  before = snapshot();
  inputType = event.inputType;
}

function startComposition() {
  before = snapshot();
  inputType = 'composition';
  composing.value = true;
  dismiss();
}

function onInput(value: string) {
  const input = field();
  // Vue dispatches the final input event before compositionend bubbles.
  if (props.disabled || props.readonly || (composing.value && !before)) {
    if (input) input.value = text.value;
    return;
  }
  record(before ?? snapshot(), snapshot(value), inputType);
  write(value);
  hovered.value = undefined;
  caret.value = field()?.selectionStart ?? -1;
  searching.value = !locked.value;
}
// Replacements form a single undo step, including in WebViews without execCommand.
function insert(value: string, range?: { start: number; end: number }) {
  const input = field();
  if (!input || locked.value || !input.isConnected) return;
  const previous = snapshot();
  const start = range?.start ?? (wasFocused ? previous.start : input.value.length);
  const end = range?.end ?? (wasFocused ? previous.end : input.value.length);
  if (props.maxLength !== undefined && input.value.length - (end - start) + value.length > props.maxLength) return;
  input.focus();
  input.setRangeText(value, start, end, 'end');
  record(previous, snapshot(input.value), 'insertReplacementText');
  write(input.value);
  dismiss();
  void nextTick(sync);
}
defineExpose({ insert, focus: () => field()?.focus() });

function accept(item: TemplateSuggestion) {
  const input = field();
  const range = context.value;
  if (!input || !range || input.value !== source.value || input.selectionStart !== caret.value
    || input.selectionEnd !== caret.value || !matches.value.includes(item)) return;
  insert(range.insert(item.value), range);
}
function keydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || composing.value || props.disabled) return;
  if (event.key !== 'Escape') hovered.value = undefined;
  const key = event.key.toLowerCase();
  if (!props.readonly && !event.altKey && (event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
    event.preventDefault();
    history(key === 'y' || event.shiftKey);
    return;
  }
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
    return;
  }
  if (props.readonly) return;
  if (event.key === 'Tab' && (!props.acceptOnTab || event.shiftKey)) {
    dismiss();
    return;
  }
  if (event.ctrlKey && event.code === 'Space') {
    selectionChanged();
    searching.value = true;
    event.preventDefault();
    return;
  }
  const count = matches.value.length;
  if (!count || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    active.value = (active.value + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
    popup.value?.children[active.value]?.scrollIntoView({ block: 'nearest' });
  } else if (event.key === 'Enter' || (event.key === 'Tab' && props.acceptOnTab)) {
    accept(matches.value[active.value]);
  } else return;
  event.preventDefault();
  event.stopPropagation();
}
const bindings = computed(() => ({
  ...controlAttrs.value, invalid: props.invalid, disabled: props.disabled, readonly: props.readonly,
  modelValue: text.value, 'onUpdate:modelValue': onInput,
  // A textarea retains its native multiline textbox role and keyboard behavior.
  role: editable.value && !props.multiline ? 'combobox' : undefined,
  'aria-expanded': editable.value && !props.multiline ? matches.value.length > 0 : undefined,
  'aria-autocomplete': editable.value ? 'list' : undefined,
  'aria-haspopup': editable.value ? 'listbox' : undefined,
  'aria-controls': matches.value.length ? id : undefined,
  'aria-activedescendant': matches.value.length ? id + '-' + active.value : undefined,
  'aria-describedby': [controlAttrs.value['aria-describedby'], details.value && id].filter(Boolean).join(' ') || undefined,
  onScroll: scroll,
  onBeforeinput: beforeInput,
}));
</script>

<template>
  <div ref="root" class="rm-template" v-bind="rootAttrs" @keydown="keydown"
    @pointermove="hover" @pointerleave="hovered = undefined" @click="selectionChanged"
    @focusin="selectionChanged" @focusout="dismiss"
    @compositionstart.capture="startComposition" @compositionend="composing = false">
    <TextArea v-if="multiline" v-bind="bindings" :max-length="maxLength" :rows="rows" :monospace="monospace" />
    <TextField v-else v-bind="bindings" :maxlength="maxLength">
      <template v-if="icon" #prefix><component :is="icon" :size="14" /></template>
    </TextField>
    <pre ref="mirror" class="rm-template__mirror" aria-hidden="true" :hidden="composing"><template v-for="part in parts" :key="part.start"><mark
      v-if="part.path" :data-start="part.start" :class="{ 'is-unknown': !paths.has(part.path) }"
    >{{ part.text }}</mark><template v-else>{{ part.text }}</template></template>{{ '\n' }}</pre>
    <div v-if="open" :id="id" ref="popup" class="rm-template__popup" tabindex="-1" popover="manual" :style="style"
      :role="matches.length ? 'listbox' : 'status'" :aria-label="matches.length ? t('schemaForm.insertVariable') : undefined">
      <div v-for="(item, i) in matches" :id="id + '-' + i" :key="item.value" role="option"
        :aria-selected="i === active" @mousedown.prevent @click.stop="accept(item)">
        <span><strong>{{ item.label }}</strong> <code>{{ item.value }}</code></span>
        <span>{{ preview(item, t) }}</span>
      </div>
      {{ details }}
    </div>
  </div>
</template>
