<script setup lang="ts">
import { computed, useId, watch } from 'vue';
import { useUiLocale } from '../../locale';
import BaseButton from '../../../Button.vue';
import { useSplitAttrs } from '../../../fields/use-split-attrs';
import BaseIconButton from '../button/BaseIconButton.vue';
import IconCheck from '../../../../packages/icons/icons/IconCheck.vue';
import IconCopy from '../../../../packages/icons/icons/IconCopy.vue';
import JsonEditor from '../../../JsonEditor.vue';
import BaseJsonView from './BaseJsonView.vue';
import { prettyJson } from './json-tokens';
import { useJsonCopy } from './use-json-copy';
import { DEFAULT_EDITOR_MAX_CHARS, useJsonEditor, type JsonEditorValidation } from './use-json-editor';

defineOptions({ inheritAttrs: false });

/**
 * Edit a JSON object as text. Validation and preview never rewrite the source.
 */
const props = withDefaults(defineProps<{
  label?: string;
  rows?: number;
  maxChars?: number;
  placeholder?: string;
  highlight?: boolean;
  disabled?: boolean;
  readonly?: boolean;
}>(), { rows: 10, maxChars: DEFAULT_EDITOR_MAX_CHARS, highlight: true, label: undefined, placeholder: undefined });

const text = defineModel<string>({ default: '' });
const emit = defineEmits<{
  validation: [result: JsonEditorValidation];
  copy: [text: string];
}>();
const { t } = useUiLocale();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const errorId = useId();
const { mode, validation, canPreview, oversized } = useJsonEditor(text, props, t);
const describedBy = computed(() => [
  controlAttrs.value['aria-describedby'], validation.value.error && errorId,
].filter(Boolean).join(' ') || undefined);
watch(validation, ({ value, error }) => emit('validation', { value, error }), { immediate: true });

// The two modes share one clipboard writer so native writes stay ordered.
const { copied, failed, copy, cancel } = useJsonCopy(
  () => mode.value === 'preview' ? prettyJson(validation.value.value) : text.value,
  source => emit('copy', source),
);
watch([mode, text, () => props.disabled], cancel);
</script>

<template>
  <div v-bind="rootAttrs" class="base-json-editor">
    <div class="base-json-editor__toolbar">
      <BaseButton
        size="sm"
        :variant="mode === 'edit' ? 'primary' : 'default'"
        :pressed="mode === 'edit'"
        :disabled="disabled"
        @click="mode = 'edit'"
      >
        {{ t('jsonView.editor.edit') }}
      </BaseButton>
      <BaseButton
        size="sm"
        :variant="mode === 'preview' ? 'primary' : 'default'"
        :pressed="mode === 'preview'"
        :disabled="!canPreview"
        @click="mode = 'preview'"
      >
        {{ t('jsonView.editor.preview') }}
      </BaseButton>
      <BaseIconButton
        :label="t(mode === 'preview' ? 'jsonView.copyFormatted' : 'jsonView.copySource')"
        size="sm"
        :disabled="disabled || !text"
        @click="copy"
      >
        <IconCheck v-if="copied" />
        <IconCopy v-else />
      </BaseIconButton>
      <span :class="failed ? 'base-json-editor__error' : 'base-json__status'" role="status">
        {{ failed ? t('jsonView.copyFailed') : copied ? t('jsonView.copied') : '' }}
      </span>
    </div>

    <JsonEditor
      v-show="mode === 'edit'"
      v-bind="controlAttrs"
      v-model="text"
      :rows="rows"
      :highlight="highlight && mode === 'edit' && !oversized"
      :disabled="disabled"
      :readonly="readonly"
      :invalid="Boolean(validation.error)"
      :label="label ?? t('jsonView.editor.label')"
      :aria-describedby="describedBy"
      :placeholder="placeholder"
    />
    <BaseJsonView
      v-if="mode === 'preview'"
      :value="validation.value"
      :label="label ?? t('jsonView.editor.label')"
      :copyable="false"
      max-height="40vh"
      line-numbers
      switchable
      :max-lines="500"
      :max-chars="DEFAULT_EDITOR_MAX_CHARS"
    />

    <p
      v-if="validation.error"
      :id="errorId"
      class="base-json-editor__error"
      role="status"
    >
      {{ validation.error }}
    </p>
  </div>
</template>
