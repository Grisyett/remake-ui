import type { JsonObject, JsonPrimitive } from '../../types';
import type { StatusTone } from '../status/status-types';

type Choice = { label: string; value: string; disabled?: boolean };
type Choices = { options?: readonly Choice[]; optionsFrom?: string };
type Control = { bind: string; label: string };

export function rendererNodeKey(node: SchemaNode, index = 0) {
  // Rebind an editor to a different field without inheriting the previous field's local draft.
  return JSON.stringify([node.type, node.key ?? index, 'bind' in node && typeof node.bind === 'string' ? node.bind : undefined]);
}

/** A closed set of view nodes. Bindings are literal keys in the root object. */
export type SchemaNode = {
  key?: string;
  title?: string;
  disabled?: boolean;
  disabledWhen?: { bind: string; values: readonly JsonPrimitive[] };
} & (
  | { type: 'stack' | 'card'; children: readonly SchemaNode[] }
  | { type: 'text'; text: string }
  | { type: 'status'; text: string; tone?: StatusTone }
  | { type: 'separator' }
  | { type: 'form'; schema: JsonObject; uiHints?: JsonObject; bind?: string }
  | ({ type: 'list' } & Choices)
  | ({ type: 'select' } & Control & Choices)
  | ({ type: 'checkbox' | 'input' } & Control)
  | ({ type: 'range'; min?: number; max?: number; step?: number } & Control)
  | { type: 'button'; label: string; action: string; variant?: 'default' | 'primary' | 'ghost' | 'danger' }
);

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function name(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function choices(node: Record<string, unknown>): boolean {
  if (node.optionsFrom !== undefined && !name(node.optionsFrom)) return false;
  if (node.options === undefined) return true;
  if (!Array.isArray(node.options)) return false;
  const values = new Set<string>();
  for (const option of node.options) {
    if (!record(option) || !name(option.label) || typeof option.value !== 'string' || values.has(option.value)) return false;
    if (option.disabled !== undefined && typeof option.disabled !== 'boolean') return false;
    values.add(option.value);
  }
  return true;
}

/** Check a parsed JSON document before creating any controls. Never resolve tags or handlers from input. */
export function isRendererSchema(schema: unknown): schema is SchemaNode {
  let remaining = 500;
  function visit(node: unknown, depth: number): boolean {
    if (depth > 24 || --remaining < 0 || !record(node) || !Object.hasOwn(node, 'type')) return false;
    if (node.key !== undefined && !name(node.key)) return false;
    if (node.title !== undefined && typeof node.title !== 'string') return false;
    if (node.disabled !== undefined && typeof node.disabled !== 'boolean') return false;
    const condition = node.disabledWhen;
    if (condition !== undefined && !(record(condition) && name(condition.bind) && Array.isArray(condition.values)
      && condition.values.every(value => value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)))) return false;
    switch (node.type) {
      case 'stack':
      case 'card': {
        if (!Array.isArray(node.children) || node.children.length > remaining) return false;
        const keys = new Set<string>();
        for (const child of node.children) {
          if (!visit(child, depth + 1)) return false;
          if (child.key !== undefined) {
            if (keys.has(child.key)) return false;
            keys.add(child.key);
          }
        }
        return true;
      }
      case 'separator': return true;
      case 'text': return typeof node.text === 'string';
      case 'status': return name(node.text) && (node.tone === undefined
        || ['neutral', 'info', 'success', 'warning', 'error'].some(tone => tone === node.tone));
      case 'list': return choices(node);
      case 'form': {
        if (!record(node.schema) || (node.bind !== undefined && !name(node.bind))) return false;
        if (node.uiHints !== undefined && !record(node.uiHints)) return false;
        const { properties } = node.schema;
        return properties === undefined || (record(properties) && Object.values(properties).every(record));
      }
      case 'select': return name(node.label) && name(node.bind) && choices(node);
      case 'input':
      case 'checkbox': return name(node.label) && name(node.bind);
      case 'range': {
        const { min = 0, max = 100, step = 1 } = node;
        return name(node.label) && name(node.bind) && [min, max, step].every(Number.isFinite)
          && typeof min === 'number' && typeof max === 'number' && typeof step === 'number' && min < max && step > 0;
      }
      case 'button': return name(node.action) && name(node.label) && (node.variant === undefined
        || ['default', 'primary', 'ghost', 'danger'].some(variant => variant === node.variant));
      default: return false;
    }
  }
  return visit(schema, 1);
}
