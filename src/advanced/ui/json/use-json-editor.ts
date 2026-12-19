import { computed, ref, watch, type Ref } from 'vue';
import type { UiLocale } from '../../locale';
import { jsonLimit } from './json-limits';
import { parseJsonInput } from './json-input';

export const DEFAULT_EDITOR_MAX_CHARS = 200_000;

export interface JsonEditorValidation {
  value?: Record<string, unknown>;
  error: string;
}

export function useJsonEditor(
  text: Readonly<Ref<string>>,
  props: Readonly<{ maxChars: number; disabled: boolean }>,
  t: UiLocale['t'],
) {
  const mode = ref<'edit' | 'preview'>('edit');
  const oversized = computed(() => text.value.length > jsonLimit(props.maxChars, DEFAULT_EDITOR_MAX_CHARS));
  const validation = computed<JsonEditorValidation>(() => {
    const source = text.value;
    // Check the limit before trimming or parsing, including for external model updates.
    if (oversized.value) return { error: t('jsonView.editor.tooLarge') };
    if (!source.trim()) return { error: t('jsonView.editor.empty') };

    const { value, error } = parseJsonInput(source);
    if (error) return { error: t(`jsonView.editor.${error}`) };
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return { error: t('jsonView.editor.objectRequired') };
    }
    return { value, error: '' };
  });

  const canPreview = computed(() => !props.disabled && validation.value.value !== undefined);
  watch(canPreview, (available) => {
    if (!available) mode.value = 'edit';
  });

  return { mode, validation, canPreview, oversized };
}
