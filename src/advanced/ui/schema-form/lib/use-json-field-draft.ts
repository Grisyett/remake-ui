import { computed, ref, watch } from 'vue';
import type { JsonValue } from '../../../types';
import { parseJsonInput } from '../../json/json-input';
import { parseJsonField, textValue, type SchemaFieldDescriptor } from './schema-fields';
import { useFieldLock } from './use-field-lock';

/** Preserve a structured field's source while the parent holds its parsed value. */
export function useJsonFieldDraft(
  props: Readonly<{ field: SchemaFieldDescriptor; text: string; disabled?: boolean }>,
  update: (value: JsonValue) => void,
) {
  const locked = useFieldLock(props);
  const draft = ref<string>();
  let pendingText: string | undefined;
  const shape = computed(() => {
    if (props.field.kind !== 'json') return;
    if (props.field.arrayJson) return 'array';
    if (props.field.objectJson) return 'object';
  });
  const text = computed(() => draft.value ?? props.text);
  const parsed = computed(() => draft.value === undefined ? undefined : parseJsonInput(draft.value, shape.value));
  const error = computed(() => parsed.value?.error);
  const invalid = computed(() => Boolean(error.value));

  function reset(): void {
    draft.value = undefined;
    pendingText = undefined;
  }

  // Vue may deliver a pretty-printed echo after typing has already resumed.
  // Only a different value from the parent should replace the working text.
  watch(() => props.text, (next) => {
    if (draft.value === undefined) return;
    const expected = pendingText;
    pendingText = undefined;
    if (expected === undefined || (next !== expected && textValue(parseJsonField(next, props.field)) !== expected)) {
      draft.value = undefined;
    }
  });
  // A disabled form may only be saving. A read-only field must show the committed value.
  watch([() => props.field.key, shape, () => Boolean(props.field.readOnly)], reset);

  function edit(value: string): void {
    if (locked.value) return;
    if (!shape.value) {
      update(value);
      return;
    }
    draft.value = value;
    const next = parsed.value?.value;
    if (next === undefined) return;
    pendingText = textValue(next);
    update(next);
  }

  return { text, invalid, error, edit, locked };
}
