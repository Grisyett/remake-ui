import type { JsonTokenKind } from './json-tokens';

export type JsonLeaf = { type: 'leaf'; kind: JsonTokenKind; text: string };
export type JsonContainer = { type: 'container'; array: boolean; source: object };
export type Resolved = JsonLeaf | JsonContainer | { type: 'skip' };

/** Applies `toJSON` and maps a value to what JSON.stringify would print (or skip). */
export function resolveJsonValue(input: unknown): Resolved {
  return resolveValue(input, '');
}

/** Keep field reviews and rendered JSON in sync, including the property key supplied to toJSON. */
export function jsonMemberValue(input: unknown, key: string): unknown {
  let value = input;
  if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
    try {
      const toJSON = (value as { toJSON?: unknown }).toJSON;
      if (typeof toJSON === 'function') value = Reflect.apply(toJSON, value, [key]);
    } catch { return undefined; }
  }
  return typeof value === 'function' || typeof value === 'symbol' ? undefined : value;
}

function resolveValue(input: unknown, key: string): Resolved {
  const value = jsonMemberValue(input, key);
  switch (typeof value) {
    case 'string': return { type: 'leaf', kind: 'string', text: JSON.stringify(value) };
    case 'number': return Number.isFinite(value) ? { type: 'leaf', kind: 'number', text: JSON.stringify(value) } : { type: 'leaf', kind: 'null', text: 'null' };
    case 'bigint': return { type: 'leaf', kind: 'number', text: value.toString() };
    case 'boolean': return { type: 'leaf', kind: 'boolean', text: value ? 'true' : 'false' };
    case 'object':
      if (value === null) return { type: 'leaf', kind: 'null', text: 'null' };
      return { type: 'container', array: Array.isArray(value), source: value };
    default: return { type: 'skip' };
  }
}

export interface JsonChild {
  /** Property name for objects, `null` for array items. */
  key: string | null;
  value: Resolved;
}

function resolveChild(source: object, key: string): Resolved {
  try { return resolveValue(Reflect.get(source, key), key); } catch { return { type: 'skip' }; }
}

/** Resolve members on demand so a short preview doesn't stringify the entire document. */
export function* childrenOf(container: JsonContainer, sortKeys = false): Generator<JsonChild> {
  if (container.array) {
    const { length } = container.source as unknown[];
    for (let index = 0; index < length; index += 1) {
      const resolved = resolveChild(container.source, String(index));
      yield { key: null, value: resolved.type === 'skip' ? { type: 'leaf', kind: 'null', text: 'null' } : resolved };
    }
    return;
  }
  const keys = Object.keys(container.source);
  if (sortKeys) keys.sort();
  for (const key of keys) {
    const resolved = resolveChild(container.source, key);
    if (resolved.type !== 'skip') yield { key, value: resolved };
  }
}
