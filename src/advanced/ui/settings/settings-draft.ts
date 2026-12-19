import { computed, ref, shallowRef, watch } from 'vue';
import type { JsonObject } from '../../types';
import { jsonEqual } from '../json/json-diff';
import { ownField } from '../schema-form/lib/own-field';
import {
  acceptsValue, describeField, fieldHints, objectProperties, withSchemaDefaults, type SchemaOption,
} from '../schema-form/lib/schema-fields';

export interface SettingsPreset {
  id: string;
  label: string;
  hint?: string;
  values: JsonObject;
}

export interface SettingsSource {
  modelValue: JsonObject;
  schema: JsonObject;
  uiHints?: JsonObject;
  presets?: readonly SettingsPreset[];
  fieldOptions?: Readonly<Record<string, readonly SchemaOption[]>>;
}

type Localize = (value: unknown) => string;
type FieldErrors = Readonly<Record<string, string>>;

function isRecord(value: unknown): value is JsonObject {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Manifest presets are untrusted JSON. Only apply typed, editable schema fields. */
export function settingsActions(source: SettingsSource, localize: Localize) {
  const { schema, uiHints, fieldOptions } = source;
  const hints = fieldHints(uiHints);
  const fields = new Map(Object.entries(objectProperties(schema.properties)).map(([key, property]) =>
    [key, describeField(key, property, ownField(hints, key), ownField(fieldOptions, key), localize)],
  ));
  function editable(values: JsonObject): JsonObject {
    return Object.fromEntries(Object.entries(values).filter(([key, value]) => {
      const field = fields.get(key);
      if (schema.readOnly || !field || field.kind === 'secret' || !acceptsValue(field, value)) return false;
      if (typeof value === 'number' && (value < (field.min ?? -Infinity) || value > (field.max ?? Infinity))) return false;
      if (typeof value === 'string' && value.length > (field.maxLength ?? Infinity)) return false;
      if (field.kind === 'select' || field.kind === 'multiselect' || field.kind === 'search') {
        const choices = new Set(field.options.filter(item => !item.disabled).map(item => item.value));
        return (Array.isArray(value) ? value : [value]).every(item => choices.has(String(item)));
      }
      return true;
    }));
  }
  const raw = source.presets ?? uiHints?.presets;
  const presets = new Map<string, SettingsPreset>();
  for (const preset of Array.isArray(raw) ? raw : []) {
    if (!isRecord(preset) || typeof preset.id !== 'string' || !preset.id || presets.has(preset.id)) continue;
    if (!isRecord(preset.values)) continue;
    const values = editable(preset.values);
    if (!Object.keys(values).length) continue;
    presets.set(preset.id, {
      id: preset.id,
      label: localize(preset.label) || preset.id,
      hint: localize(preset.hint),
      values,
    });
  }
  return { presets: [...presets.values()], defaults: editable(withSchemaDefaults({}, schema, uiHints)) };
}

export function matchesSettings(current: JsonObject, subset: JsonObject): boolean {
  return Object.entries(subset).every(([key, value]) => jsonEqual(ownField(current, key), value));
}

function changes(stored: JsonObject, values: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => {
    const original = ownField(stored, key);
    return original !== value && !jsonEqual(original, value);
  }));
}

/** Keep just the locally edited fields. Unrelated external updates flow through immediately. */
export function useSettingsDraft(source: SettingsSource) {
  const stored = computed(() => withSchemaDefaults(source.modelValue, source.schema, source.uiHints));
  const edits = shallowRef<JsonObject>({});
  const errors = shallowRef<FieldErrors>({});
  const revision = ref(0);
  const values = computed(() => ({ ...stored.value, ...edits.value }));
  const invalid = computed(() => Object.values(errors.value).some(Boolean));
  const dirty = computed(() => invalid.value || Object.keys(edits.value).length > 0);

  // A host can acknowledge a save later or update its model in place.
  watch(() => changes(stored.value, edits.value), remaining => {
    if (Object.keys(remaining).length !== Object.keys(edits.value).length) edits.value = remaining;
  });

  function edit(next: JsonObject): void {
    edits.value = changes(stored.value, next);
  }

  function discard(): void {
    edits.value = {};
    errors.value = {};
    // An invalid JSON draft has no committed value to reset via props.
    revision.value++;
  }
  return { values, dirty, invalid, errors, revision, edit, discard };
}
