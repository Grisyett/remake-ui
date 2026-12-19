import { computed, markRaw, onScopeDispose, ref, watch } from 'vue';
import type { JsonValue, MediaSelection } from '../../../types';
import IconFlow from '../../../../../packages/icons/icons/IconFlow.vue';
import type { MenuAction, MenuEntry } from '../../menu/menu-types';
import { textValue } from './schema-fields';
import type { SchemaFieldControlProps } from './schema-control-props';
import { useFieldLock } from './use-field-lock';

const AUDIO_EXTENSIONS = ['aac', 'flac', 'm4a', 'mp3', 'mp4', 'oga', 'ogg', 'opus', 'wav', 'webm'];

/** Keep transient menu and picker state scoped to the current field. */
export function useSchemaFieldInput(props: Readonly<SchemaFieldControlProps>, update: (value: JsonValue) => void) {
  const locked = useFieldLock(props);
  const pickerError = ref('');
  const variablesAnchor = ref<HTMLElement | null>(null);
  const variablesOpen = ref(false);
  const text = computed(() => textValue(props.value));
  const variableItems = computed<MenuEntry[]>(() =>
    (props.suggestions ?? []).map((suggestion) => ({
      id: suggestion.value,
      label: suggestion.label,
      detail: suggestion.detail,
      icon: markRaw(IconFlow),
    })),
  );
  const showVariables = computed(() => props.field.template && variableItems.value.length > 0);

  function insertVariable(action: MenuAction, insert?: (token: string) => void): void {
    if (locked.value || action.disabled) return;
    const token = `{{ ${action.id} }}`;
    if (insert) insert(token);
    else update(text.value + token);
  }

  // An old picker may reply after a manual edit, a second request or unmount.
  let request = 0;
  function resetPicker(): void {
    request++;
    pickerError.value = '';
  }
  watch([() => props.field.key, () => props.field.kind, locked, showVariables], () => {
    variablesOpen.value = false;
  });
  // The host may disable the form while its picker is open. Only a change to
  // the target, its value or its edit policy makes the outstanding reply stale.
  watch([
    () => props.field.key,
    () => props.field.kind,
    () => Boolean(props.field.readOnly),
    () => props.field.media?.mode,
    () => props.field.media?.kind,
    () => props.value,
  ], resetPicker, { flush: 'sync' });
  onScopeDispose(resetPicker, true);

  function pickMedia(): void {
    const media = props.field.media;
    if (!media || !props.openMediaPicker || locked.value) return;
    resetPicker();
    const current = request;
    props.openMediaPicker(
      {
        mode: media.mode,
        kind: media.kind,
        extensions: media.extensions ?? (media.kind === 'audio' ? AUDIO_EXTENSIONS : undefined),
        title: props.field.label,
      },
      (selection: MediaSelection | null, error?: string) => {
        if (current !== request) return;
        request++;
        if (locked.value) return;
        if (error) pickerError.value = error;
        else if (selection?.type === 'file') update(selection.file);
        else if (selection?.type === 'directory') update(selection.directory);
      },
    );
  }

  function updateMediaPath(path: string): void {
    if (locked.value) return;
    resetPicker();
    update(path);
  }

  return { locked, pickerError, variablesAnchor, variablesOpen, text, variableItems, showVariables, insertVariable, pickMedia, updateMediaPath };
}
