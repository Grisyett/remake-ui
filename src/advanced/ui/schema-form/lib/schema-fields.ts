import type { JsonObject, JsonValue } from '../../../types';
import { parseJsonInput } from '../../json/json-input';
import { editableJsonText } from '../../json/json-tokens';
import { ownField } from './own-field';

export type SchemaControlKind =
  | 'custom-search'
  | 'media'
  | 'boolean'
  | 'keyvalue'
  | 'date'
  | 'time'
  | 'color'
  | 'secret'
  | 'range'
  | 'rating'
  | 'multiselect'
  | 'tags'
  | 'textarea'
  | 'select'
  | 'search'
  | 'json'
  | 'number'
  | 'text';

export interface SchemaOption {
  value: string;
  label: string;
  disabled?: boolean;
  meta?: { detail?: string; iconUrl?: string };
}

export interface SchemaFieldDescriptor {
  key: string;
  kind: SchemaControlKind;
  label: string;
  hint: string;
  placeholder?: string;
  options: SchemaOption[];
  defaultValue?: JsonValue;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  arrayJson: boolean;
  objectJson?: boolean;
  numericOptions?: boolean;
  integer?: boolean;
  required?: boolean;
  readOnly?: boolean;
  monospace: boolean;
  template: boolean;
  advanced: boolean;
  media?: { mode: 'file' | 'directory'; kind: 'audio' | 'video' | 'image' | 'other'; extensions?: string[] };
}

type Localize = (value: unknown) => string;

function isObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function objectProperties(value: JsonValue | undefined): Record<string, JsonObject> {
  if (!isObject(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, JsonObject] => isObject(entry[1])));
}

export function fieldHints(uiHints: JsonObject | undefined): Record<string, JsonObject> {
  return objectProperties(uiHints?.fields);
}

function terms(value: JsonValue | undefined): string[] {
  const entries = Array.isArray(value) ? value : [value];
  return entries.filter(entry => typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean').map(String);
}

export function applies(condition: JsonValue | undefined, values: JsonObject, defaults?: JsonObject): boolean {
  if (!isObject(condition)) return true;
  const key = typeof condition.key === 'string' ? condition.key : '';
  if (!key) return true;
  const value = ownField(values, key);
  const current = textValue(value === undefined ? ownField(defaults, key) : value);
  const equals = terms(condition.equals);
  const prefixes = terms(condition.hasPrefix);
  return (!equals.length || equals.includes(current))
    && !terms(condition.notEquals).includes(current)
    && (!prefixes.length || prefixes.some(prefix => current.startsWith(prefix)))
    && !terms(condition.lacksPrefix).some(prefix => current.startsWith(prefix));
}

function numberOf(...candidates: (JsonValue | undefined)[]): number | undefined {
  return candidates.find((candidate): candidate is number => typeof candidate === 'number' && Number.isFinite(candidate));
}

function staticOptions(schema: JsonObject, hint: JsonObject | undefined, localize: Localize): SchemaOption[] {
  const hinted = new Map<string, SchemaOption>();
  for (const entry of Array.isArray(hint?.options) ? hint.options : []) {
    if (!isObject(entry) || (typeof entry.value !== 'string' && typeof entry.value !== 'number')) continue;
    const value = String(entry.value);
    const option: SchemaOption = { value, label: localize(entry.label) || value };
    if (entry.disabled === true) option.disabled = true;
    hinted.set(value, option);
  }
  if (!Array.isArray(schema.enum)) return [...hinted.values()];
  const numeric = schema.enum.every(value => typeof value === 'number' && Number.isFinite(value));
  const values = schema.enum.filter(value => numeric || typeof value === 'string').map(String);
  return [...new Set(values)].map(value => hinted.get(value) ?? { value, label: value });
}

function isSecret(schema: JsonObject, hint?: JsonObject): boolean {
  return schema.format === 'password' || schema.secret === true || hint?.secret === true
    || hint?.kind === 'password' || hint?.kind === 'secret';
}

function controlKind(
  schema: JsonObject,
  hint: JsonObject | undefined,
  options: SchemaOption[],
  dynamic: boolean,
  template: boolean,
): SchemaControlKind {
  const kind = typeof hint?.kind === 'string' ? hint.kind : undefined;
  const items = isObject(schema.items) ? schema.items : undefined;
  if (isSecret(schema, hint)) return 'secret';
  if (hint?.picker === 'custom-search' || kind === 'custom-search') return 'custom-search';
  if (kind === 'media') return 'media';
  if (kind === 'boolean' || schema.type === 'boolean') return 'boolean';
  if (kind === 'json' || kind === 'code' || schema.format === 'json') return 'json';
  if (kind === 'keyvalue') return 'keyvalue';
  if (schema.type === 'object') {
    // Editing a nested object as a string map would stringify all its values.
    const hasDeclaredFields = [schema.properties, schema.patternProperties]
      .some(properties => isObject(properties) && Object.keys(properties).length > 0);
    return !hasDeclaredFields && isObject(schema.additionalProperties) && schema.additionalProperties.type === 'string'
      ? 'keyvalue' : 'json';
  }
  if (schema.format === 'date' || kind === 'date') return 'date';
  if (schema.format === 'time' || kind === 'time') return 'time';
  if (schema.format === 'color' || kind === 'color') return 'color';
  if (kind === 'range' && (schema.type === 'number' || schema.type === 'integer')) return 'range';
  if (kind === 'rating') return 'rating';
  if (schema.type === 'array' && Array.isArray(items?.enum)) {
    return items.enum.length && items.enum.every(value => typeof value === 'string') ? 'multiselect' : 'json';
  }
  if (schema.type === 'array' && (kind === 'tags' || items?.type === 'string')) return 'tags';
  if (schema.type === 'array') return 'json';
  if (dynamic) return 'search';
  if (options.length > 0) return 'select';
  if ((kind === 'textarea' || schema.format === 'multiline') && schema.type === 'string') return 'textarea';
  if (kind === 'textarea' && !template) return 'textarea';
  if (kind === 'number' || schema.type === 'number' || schema.type === 'integer') return 'number';
  return 'text';
}

export function describeField(
  key: string,
  schema: JsonObject,
  hint: JsonObject | undefined,
  dynamicOptions: readonly SchemaOption[] | undefined,
  localize: Localize,
): SchemaFieldDescriptor {
  const fixed = staticOptions(schema, hint, localize);
  // A supplied but empty list still represents a search control while options load.
  const dynamic = fixed.length === 0 && dynamicOptions !== undefined;
  const options = fixed.length > 0 ? fixed : [...(dynamicOptions ?? [])];
  const template = hint?.template === true;
  const kind = controlKind(schema, hint, options, dynamic, template);
  const items = isObject(schema.items) ? schema.items : undefined;
  const descriptor: SchemaFieldDescriptor = {
    key,
    kind,
    label: localize(schema.title) || key,
    hint: localize(hint?.hint) || localize(schema.description),
    placeholder: localize(hint?.placeholder) || undefined,
    options: kind === 'multiselect' && items ? staticOptions(items, hint, localize) : options,
    defaultValue: kind === 'secret' ? undefined : schema.default,
    min: numberOf(schema.minimum, schema.min),
    max: numberOf(schema.maximum, schema.max),
    step: [schema.multipleOf, hint?.step].find((step): step is number =>
      typeof step === 'number' && Number.isFinite(step) && step > 0 && (schema.type !== 'integer' || Number.isInteger(step))),
    maxLength: typeof schema.maxLength === 'number' && Number.isSafeInteger(schema.maxLength) && schema.maxLength >= 0
      ? schema.maxLength : undefined,
    arrayJson: schema.type === 'array',
    objectJson: schema.type === 'object' && kind === 'json',
    integer: schema.type === 'integer',
    numericOptions: (kind === 'select' || kind === 'search' || kind === 'custom-search') && (
      schema.type === 'number' || schema.type === 'integer'
      || (Array.isArray(schema.enum) && schema.enum.length > 0 && schema.enum.every(value => typeof value === 'number'))
    ),
    readOnly: schema.readOnly === true || hint?.disabled === true,
    monospace: kind === 'json' || hint?.kind === 'code',
    template,
    advanced: hint?.advanced === true,
  };
  if (kind === 'media') {
    const mediaKind = hint?.mediaKind;
    descriptor.media = {
      mode: hint?.mode === 'directory' ? 'directory' : 'file',
      kind: mediaKind === 'video' || mediaKind === 'image' || mediaKind === 'other' ? mediaKind : 'audio',
      extensions: Array.isArray(hint?.extensions)
        ? hint.extensions.filter((entry): entry is string => typeof entry === 'string')
        : undefined,
    };
  }
  return descriptor;
}

export interface SchemaSection {
  /** Null for the ungrouped remainder that renders first without a header. */
  id: string | null;
  label: string;
  hint: string;
  fields: SchemaFieldDescriptor[];
}

interface GroupHint {
  id: string;
  label: string;
  hint: string;
  advanced: boolean;
  fields: string[];
}

function groupHints(uiHints: JsonObject | undefined, localize: Localize): GroupHint[] {
  const raw = uiHints?.groups;
  if (!Array.isArray(raw)) return [];
  const groups = new Map<string, GroupHint>();
  for (const entry of raw) {
    if (!isObject(entry) || typeof entry.id !== 'string' || !Array.isArray(entry.fields)) continue;
    const fields = entry.fields.filter((key): key is string => typeof key === 'string');
    const existing = groups.get(entry.id);
    if (existing) {
      existing.fields.push(...fields);
      continue;
    }
    groups.set(entry.id, {
      id: entry.id,
      label: localize(entry.label),
      hint: localize(entry.hint),
      advanced: entry.advanced === true,
      fields,
    });
  }
  return [...groups.values()];
}

export interface SchemaFormLayout {
  basic: SchemaFieldDescriptor[];
  advanced: SchemaFieldDescriptor[];
  basicSections: SchemaSection[];
  advancedSections: SchemaSection[];
}

/** Prepare static descriptors once. Only field visibility depends on the current model. */
export function createFormResolver(
  schema: JsonObject,
  uiHints: JsonObject | undefined,
  fieldOptions: Readonly<Record<string, readonly SchemaOption[]>>,
  localize: Localize,
): (values: JsonObject) => SchemaFormLayout {
  const hints = fieldHints(uiHints);
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const conditions = new Map<string, JsonObject>();
  const fields = Object.entries(objectProperties(schema.properties)).map(([key, property]) => {
    const hint = ownField(hints, key);
    if (isObject(hint?.showIf)) conditions.set(key, hint.showIf);
    const field = describeField(key, property, hint, ownField(fieldOptions, key), localize);
    field.required = required.has(key);
    if (schema.readOnly === true) field.readOnly = true;
    return field;
  });

  // The first group to claim a key owns its order and advanced flag.
  // Ungrouped fields keep schema order in a headerless first section.
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const basicSections: SchemaSection[] = [];
  const advancedSections: SchemaSection[] = [];
  for (const group of groupHints(uiHints, localize)) {
    const members: SchemaFieldDescriptor[] = [];
    for (const key of group.fields) {
      const field = byKey.get(key);
      if (!field) continue;
      byKey.delete(key);
      field.advanced = group.advanced;
      members.push(field);
    }
    if (members.length === 0) continue;
    const sections = group.advanced ? advancedSections : basicSections;
    sections.push({ id: group.id, label: group.label, hint: group.hint, fields: members });
  }
  const ungrouped = [...byKey.values()];
  const remainderBasic = ungrouped.filter((field) => !field.advanced);
  const remainderAdvanced = ungrouped.filter((field) => field.advanced);
  if (remainderBasic.length > 0) basicSections.unshift({ id: null, label: '', hint: '', fields: remainderBasic });
  if (remainderAdvanced.length > 0) advancedSections.unshift({ id: null, label: '', hint: '', fields: remainderAdvanced });

  function layout(basicSections: SchemaSection[], advancedSections: SchemaSection[]): SchemaFormLayout {
    return {
      basic: basicSections.flatMap(section => section.fields),
      advanced: advancedSections.flatMap(section => section.fields),
      basicSections,
      advancedSections,
    };
  }
  if (!conditions.size) {
    const result = layout(basicSections, advancedSections);
    return () => result;
  }
  const defaults = Object.fromEntries(fields.map(field => [field.key, field.defaultValue]));
  return values => {
    const visible = (field: SchemaFieldDescriptor) => applies(conditions.get(field.key), values, defaults);
    const filter = (sections: SchemaSection[]) => sections
      .map(section => ({ ...section, fields: section.fields.filter(visible) }))
      .filter(section => section.fields.length);
    return layout(filter(basicSections), filter(advancedSections));
  };
}

export function describeForm(
  schema: JsonObject,
  uiHints: JsonObject | undefined,
  values: JsonObject,
  fieldOptions: Readonly<Record<string, readonly SchemaOption[]>>,
  localize: Localize,
): SchemaFormLayout {
  return createFormResolver(schema, uiHints, fieldOptions, localize)(values);
}

export function acceptsValue(field: SchemaFieldDescriptor, value: unknown): value is JsonValue {
  if (field.readOnly || (typeof Event !== 'undefined' && value instanceof Event)) return false;
  if (field.kind === 'boolean') return typeof value === 'boolean';
  if (field.kind === 'number' || field.kind === 'range' || field.kind === 'rating' || field.numericOptions) {
    return typeof value === 'number' && Number.isFinite(value) && (!field.integer || Number.isSafeInteger(value));
  }
  if (field.kind === 'tags' || field.kind === 'multiselect') return Array.isArray(value) && value.every(item => typeof item === 'string');
  if (field.arrayJson) return Array.isArray(value);
  if (field.objectJson || field.kind === 'keyvalue') return isObject(value);
  if (field.kind === 'media' && isObject(value)) return typeof value.path === 'string';
  return typeof value === 'string';
}

export function textValue(value: JsonValue | undefined): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return editableJsonText(value);
}

export function numericValue(value: JsonValue | undefined, field: SchemaFieldDescriptor): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  if (typeof field.defaultValue === 'number' && Number.isFinite(field.defaultValue)) return field.defaultValue;
  return field.min ?? 0;
}

export function stringList(value: JsonValue | undefined): string[] {
  if (Array.isArray(value)) return value.filter((entry): entry is string => typeof entry === 'string');
  if (typeof value === 'string') return value.split(',').map((entry) => entry.trim()).filter(Boolean);
  return [];
}

export function stringRecord(value: JsonValue | undefined): Record<string, string> {
  if (!isObject(value)) return {};
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, typeof entry === 'string' ? entry : textValue(entry)]));
}

export function mediaPath(value: JsonValue | undefined): string {
  if (isObject(value) && typeof value.path === 'string') return value.path;
  return textValue(value);
}

export function parseJsonField(text: string, field: SchemaFieldDescriptor): JsonValue {
  if (!field.arrayJson && !field.objectJson) return text;
  return parseJsonInput(text, field.arrayJson ? 'array' : 'object').value ?? text;
}

export function withSchemaDefaults(values: JsonObject, schema: JsonObject | undefined, uiHints?: JsonObject): JsonObject {
  const hints = fieldHints(uiHints);
  const missing: [string, JsonValue][] = [];
  for (const [key, field] of Object.entries(objectProperties(schema?.properties))) {
    if (ownField(values, key) !== undefined || isSecret(field, ownField(hints, key))) continue;
    const fallback = field.default;
    if (fallback === undefined) continue;
    // JSON round-trip also accepts Vue proxies, unlike structuredClone.
    missing.push([key, fallback && typeof fallback === 'object' ? JSON.parse(editableJsonText(fallback)) : fallback]);
  }
  return missing.length ? { ...values, ...Object.fromEntries(missing) } : values;
}
