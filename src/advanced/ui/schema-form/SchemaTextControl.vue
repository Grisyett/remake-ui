<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, useId, watch, type Ref } from 'vue';
import { useUiLocale } from '../../locale';
import type { JsonValue } from '../../types';
import JsonEditor from '../../../JsonEditor.vue';
import BaseTextArea from '../../../fields/TextArea.vue';
import BaseTextField from '../../../fields/TextField.vue';
import BaseIconButton from '../button/BaseIconButton.vue';
import BaseMenu from '../menu/BaseMenu.vue';
import type { MenuAction, MenuEntry } from '../menu/menu-types';
import IconPlus from '../../../../packages/icons/icons/IconPlus.vue';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
import { useJsonFieldDraft } from './lib/use-json-field-draft';

const props = defineProps<Pick<SchemaFieldControlProps,
  'field' | 'controlId' | 'invalid' | 'disabled' | 'icon' | 'required' | 'describedBy'
> & {
  text: string;
  variableItems: MenuEntry[];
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
const { text: source, error, invalid: invalidJson, edit } = useJsonFieldDraft(props, value => emit('update', value));

const draftError = computed(() => {
  if (!error.value) return '';
  if (error.value === 'numberRange') return t('jsonView.editor.numberRange');
  return t(props.field.arrayJson ? 'schemaForm.invalidArray' : 'schemaForm.invalidObject');
});
watch(draftError, message => emit('draftError', message));
onBeforeUnmount(() => {
  if (draftError.value) emit('draftError', '');
});

const control = computed(() => ({
  id: props.controlId,
  class: 'schema-control__grow',
  modelValue: source.value,
  placeholder: props.field.placeholder,
  invalid: props.invalid || invalidJson.value,
  disabled: props.disabled,
  'aria-describedby': invalidJson.value ? [props.describedBy, errorId].filter(Boolean).join(' ') : props.describedBy,
  'aria-required': props.required || undefined,
  onFocus: rememberEditor,
}));

let editor: HTMLInputElement | HTMLTextAreaElement | null = null;

function rememberEditor(event: FocusEvent): void {
  editor = event.target as HTMLInputElement | HTMLTextAreaElement;
}

function insert(token: string): void {
  if (props.disabled) return;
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
        :aria-expanded="variablesOpen && !disabled"
        :disabled="disabled"
        @click="emit('variablesOpen', !variablesOpen)"
      >
        <IconPlus />
      </BaseIconButton>
    </span>
    <BaseMenu
      v-if="showVariables"
      :open="variablesOpen && !disabled"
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
