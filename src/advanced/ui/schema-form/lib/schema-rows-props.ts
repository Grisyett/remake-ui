import type { Component } from 'vue';
import type { JsonObject, JsonValue, OpenMediaPicker } from '../../../types';
import type { SchemaFieldDescriptor } from './schema-fields';
import type { SchemaSuggestion } from './schema-suggestion';

export interface SchemaRowOptions {
  fieldErrors?: Readonly<Record<string, string>>;
  suggestionsFor?: (key: string) => readonly SchemaSuggestion[];
  openMediaPicker?: OpenMediaPicker;
  disabled?: boolean;
  switches?: boolean;
  /** Dense layout with visually hidden labels and optional leading icons. */
  compact?: boolean;
  fieldIcons?: Readonly<Record<string, Component>>;
}

export interface SchemaRowProps extends SchemaRowOptions {
  values: JsonObject;
  formId: string;
}

export interface SchemaRowEvents {
  update: [field: SchemaFieldDescriptor, value: JsonValue];
  draftError: [key: string, message: string];
}
