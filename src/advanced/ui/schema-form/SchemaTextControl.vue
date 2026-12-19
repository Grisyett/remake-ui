<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef, type Ref } from 'vue';
import { useUiLocale } from '../../locale';
import type { JsonValue } from '../../types';
import TemplateEditor from './TemplateEditor.vue';
import type { TemplateSuggestion } from './lib/schema-suggestion';
import JsonEditor from '../../../JsonEditor.vue';
import BaseTextArea from '../../../fields/TextArea.vue';
import BaseTextField from '../../../fields/TextField.vue';
import BaseIconButton from '../button/BaseIconButton.vue';
import BaseMenu from '../menu/BaseMenu.vue';
import type { MenuAction, MenuEntry } from '../menu/menu-types';
import IconPlus from '../../../../packages/icons/icons/IconPlus.vue';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
import { watchDraftError } from './lib/schema-draft-errors';
import { useJsonFieldDraft } from './lib/use-json-field-draft';

const props = defineProps<Pick<SchemaFieldControlProps,
  'field' | 'controlId' | 'invalid' | 'disabled' | 'icon' | 'required' | 'describedBy'
> & {
  text: string;
  variableItems: MenuEntry[];
  suggestions?: readonly TemplateSuggestion[];
  showVariables: boolean;
  variablesOpen: boolean;
  anchor: Ref<HTMLElement | null>;
}>();
const emit = defineEmits<{
  update: [value: JsonValue];
  draftError: [message: string];
  variablesOpen: [value: boolean];
  variable: [action: MenuAction, insert: (token: string) => void];
}>();
const { t } = useUiLocale();
const errorId = useId();
const { text: source, error, invalid: invalidJson, edit, locked } = useJsonFieldDraft(props, value => emit('update', value));

const draftError = computed(() => {
  if (!error.value) return '';
  if (error.value === 'numberRange') return t('jsonView.editor.numberRange');
  return t(props.field.arrayJson ? 'schemaForm.invalidArray' : 'schemaForm.invalidObject');
});
watchDraftError(draftError, message => emit('draftError', message));

const control = computed(() => ({
  id: props.controlId,
  class: 'schema-control__grow',
  modelValue: source.value,
  placeholder: props.field.placeholder,
  invalid: props.invalid || invalidJson.value,
  disabled: locked.value,
  'aria-describedby': invalidJson.value ? [props.describedBy, errorId].filter(Boolean).join(' ') : props.describedBy,
  'aria-required': props.required || undefined,
  onFocus: rememberEditor,
}));

const templateEditor = useTemplateRef('templateEditor');
const suggestions = computed(() => props.suggestions ?? props.variableItems.flatMap(item =>
  item.type === 'separator' || item.disabled || item.children ? [] : [{ value: item.id, label: item.label }]));

let editor: HTMLInputElement | HTMLTextAreaElement | null = null;

function rememberEditor(event: FocusEvent): void {
  editor = event.target as HTMLInputElement | HTMLTextAreaElement;
}

function insert(token: string): void {
  if (locked.value) return;
  if (templateEditor.value) return templateEditor.value.insert(token);
  const input = editor?.isConnected ? editor : null;
  const value = input?.value ?? source.value;
  const start = input?.selectionStart ?? value.length;
  const end = input?.selectionEnd ?? start;
  const next = value.slice(0, start) + token + value.slice(end);
  if (props.field.maxLength !== undefined && next.length > props.field.maxLength) return;
  edit(next);
  if (!input) return;
  void nextTick(() => {
    input.focus();
    input.setSelectionRange(start + token.length, start + token.length);
  });
}
</script>

<template>
  <div class="schema-control__text">
    <JsonEditor
      v-if="field.kind === 'json'"
      v-bind="control"
      :label="field.label"
      :rows="8"
      :max-length="field.maxLength"
      @update:model-value="edit"
    />
    <TemplateEditor
      v-else-if="field.template && (field.kind === 'text' || field.kind === 'textarea')"
      ref="templateEditor"
      :key="field.key"
      v-bind="control"
      :suggestions="suggestions"
      :multiline="field.kind === 'textarea'"
      :rows="field.monospace ? 8 : 5"
      :monospace="field.monospace"
      :icon="icon"
      :max-length="field.maxLength"
      @update:model-value="edit"
    />
    <BaseTextArea
      v-else-if="field.kind === 'textarea'"
      v-bind="control"
      :rows="field.monospace ? 8 : 5"
      :monospace="field.monospace"
      :max-length="field.maxLength"
      @update:model-value="edit"
    />
    <BaseTextField
      v-else
      v-bind="control"
      :maxlength="field.maxLength"
      @update:model-value="edit"
    >
      <template
        v-if="icon"
        #prefix
      >
        <component
          :is="icon"
          :size="14"
        />
      </template>
    </BaseTextField>
    <span
      v-if="showVariables"
      :ref="anchor"
    >
      <BaseIconButton
        :label="t('schemaForm.insertVariable')"
        variant="default"
        aria-haspopup="menu"
        :aria-expanded="variablesOpen && !locked"
        :disabled="locked"
        @click="emit('variablesOpen', !variablesOpen)"
      >
        <IconPlus />
      </BaseIconButton>
    </span>
    <BaseMenu
      v-if="showVariables"
      :open="variablesOpen && !locked"
      :items="variableItems"
      :anchor="anchor.value"
      placement="bottom-end"
      focus-first
      @update:open="emit('variablesOpen', $event)"
      @select="emit('variable', $event, insert)"
    />
    <span
      v-if="invalidJson"
      :id="errorId"
      class="schema-control__error"
      role="status"
    >{{ draftError }}</span>
  </div>
</template>
