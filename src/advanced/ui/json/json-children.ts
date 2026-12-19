import { toRaw } from 'vue';
import type { JsonTokenKind } from './json-tokens';

export type JsonLeaf = { type: 'leaf'; kind: JsonTokenKind; text: string };
export type JsonContainer = { type: 'container'; array: boolean; source: object };
export type Resolved = JsonLeaf | JsonContainer | { type: 'skip' };

/** Applies `toJSON` and maps a value to what JSON.stringify would print (or skip). */
export function resolveJsonValue(input: unknown): Resolved {
  return resolveValue(input, '');
}

/** Apply per-property serialization before choosing the token or container representation. */
export function jsonMemberValue(input: unknown, key: string): unknown {
  let value = input;
  if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
    try {
      // Private fields and WeakMap lookups require the real instance. Plain
      // records keep the Vue receiver so reads inside toJSON remain reactive.
      const prototype = Object.getPrototypeOf(value);
      const receiver = prototype === Object.prototype || prototype === Array.prototype || prototype === null
        ? value : toRaw(value);
      const toJSON = Reflect.get(value, 'toJSON', receiver);
      if (typeof toJSON === 'function') value = Reflect.apply(toJSON, receiver, [key]);
      // Like JSON.stringify, unbox primitive wrappers after applying toJSON.
      if (value instanceof Number) value = Number(value);
      else if (value instanceof String) value = String(value);
      else if (value instanceof Boolean) value = Boolean.prototype.valueOf.call(value);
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

export interface JsonScanBudget {
  remaining: number;
  truncated: boolean;
}

export interface JsonObjectCursor {
  /** Ordered keys and the next key to inspect, including skipped members. */
  keys: string[];
  index: number;
  /** An optional local limit for a single branch of the tree. */
  limit?: number;
}

/** Share the allowance across all levels. Allow one lookahead per visible row
 * and a small minimum so a few omitted fields do not hide an otherwise tiny value. */
export function createJsonScanBudget(maxRows: number, maxChars: number): JsonScanBudget {
  const visible = Math.min(maxRows, maxChars);
  return { remaining: visible > 0 ? Math.max(8, 2 * visible) : 0, truncated: false };
}

function canRead(budget?: JsonScanBudget): boolean {
  if (!budget) return true;
  if (budget.remaining > 0) {
    budget.remaining--;
    return true;
  }
  // Only flag truncation if there actually is another member to read.
  budget.truncated = true;
  return false;
}

function resolveChild(source: object, key: string): Resolved {
  try { return resolveValue(Reflect.get(source, key), key); } catch { return { type: 'skip' }; }
}

/** Resolve members on demand so a short preview doesn't stringify the entire document. */
export function* childrenOf(
  container: JsonContainer,
  sortKeys = false,
  budget?: JsonScanBudget,
  cursor?: JsonObjectCursor,
): Generator<JsonChild> {
  if (container.array) {
    const { length } = container.source as unknown[];
    for (let index = 0; index < length; index += 1) {
      if (!canRead(budget)) return;
      const resolved = resolveChild(container.source, String(index));
      yield { key: null, value: resolved.type === 'skip' ? { type: 'leaf', kind: 'null', text: 'null' } : resolved };
    }
    return;
  }
  const members = cursor ?? { keys: Object.keys(container.source), index: 0 };
  if (sortKeys && !cursor) members.keys.sort();
  const limit = Math.min(members.keys.length, cursor?.limit ?? Infinity);
  while (members.index < limit) {
    if (!canRead(budget)) return;
    const key = members.keys[members.index++];
    const resolved = resolveChild(container.source, key);
    if (resolved.type !== 'skip') yield { key, value: resolved };
  }
}
