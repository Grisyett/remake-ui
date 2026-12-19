import { clipJsonText, jsonLimit } from './json-limits';
import { parseJsonInput } from './json-input';

/**
 * Dependency-free JSON tokenizer and pretty-printer.
 *
 * The output is a list of lines, each a list of typed tokens, so views can colour them and diffs can
 * compare them. The concatenated text of all lines is byte-for-byte what `JSON.stringify(value, null, 2)`
 * prints for ordinary JSON values. Keys keep their original order unless `sortKeys` is set.
 * `maxLines` and `maxChars` bound the output. A token clipped to `maxLineChars` also sets `truncated`.
 */

export type JsonTokenKind = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punct' | 'ws' | 'text';

export interface JsonToken {
  kind: JsonTokenKind;
  text: string;
}

export type JsonLine = readonly JsonToken[];

export interface JsonLines {
  lines: JsonLine[];
  /** True when output stopped early or a token was clipped because of the limits. */
  truncated: boolean;
  /** True when the input was raw text that is not valid JSON and is shown verbatim (`text` tokens). */
  plain: boolean;
}

export interface TokenizeOptions {
  /** Maximum number of lines produced. Default 5000. */
  maxLines?: number;
  /** Maximum number of characters produced (indentation included). Default 1,000,000. */
  maxChars?: number;
  /** Longest single line token kept before it is clipped with an ellipsis. Default 20,000. */
  maxLineChars?: number;
  /** Order object keys by code unit so equal documents print identically. Default false. */
  sortKeys?: boolean;
}

export const DEFAULT_MAX_LINES = 5000;
export const DEFAULT_MAX_CHARS = 1_000_000;
export const DEFAULT_MAX_LINE_CHARS = 20_000;
const INDENT = '  ';

export function lineText(line: JsonLine): string {
  let text = '';
  for (const token of line) text += token.text;
  return text;
}

export function linesText(lines: readonly JsonLine[]): string {
  return lines.map(lineText).join('\n');
}

export type JsonLeaf = { type: 'leaf'; kind: JsonTokenKind; text: string };
export type JsonContainer = { type: 'container'; array: boolean; source: object };
export type Resolved = JsonLeaf | JsonContainer | { type: 'skip' };

/** Applies `toJSON` and maps a value to what JSON.stringify would print (or skip). */
export function resolveJsonValue(input: unknown): Resolved {
  return resolveValue(input, '');
}

function resolveValue(input: unknown, key: string): Resolved {
  let value = input;
  if (value !== null && typeof value === 'object') {
    try {
      const toJSON = (value as { toJSON?: unknown }).toJSON;
      if (typeof toJSON === 'function') value = toJSON.call(value, key);
    } catch { return { type: 'skip' }; }
  }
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
function* childrenOf(container: JsonContainer, sortKeys: boolean): Generator<JsonChild> {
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

/** Object members with unsupported values are dropped, array holes become null. */
export function jsonChildren(container: JsonContainer, sortKeys = false, maxChildren = Infinity): JsonChild[] {
  const out: JsonChild[] = [];
  const limit = jsonLimit(maxChildren, Infinity);
  if (!limit) return out;
  for (const child of childrenOf(container, sortKeys)) {
    out.push(child);
    if (out.length >= limit) break;
  }
  return out;
}

interface Frame {
  container: JsonContainer;
  children: Generator<JsonChild>;
  next: IteratorResult<JsonChild>;
  comma: boolean;
}

/** Tokenize any JSON-serializable value. `undefined` (nothing to print) yields no lines. */
export function tokenizeJson(value: unknown, options: TokenizeOptions = {}): JsonLines {
  return printJson(value, options, false);
}

function printJson(value: unknown, options: TokenizeOptions, compact: boolean): JsonLines {
  const maxLines = jsonLimit(options.maxLines, DEFAULT_MAX_LINES);
  const maxChars = jsonLimit(options.maxChars, DEFAULT_MAX_CHARS);
  const maxLineChars = jsonLimit(options.maxLineChars, DEFAULT_MAX_LINE_CHARS);
  const sortKeys = options.sortKeys ?? false;
  const lines: JsonToken[][] = [];
  const root = resolveJsonValue(value);
  if (root.type === 'skip') return { lines, truncated: false, plain: false };
  if (!maxLines || !maxChars) return { lines, truncated: true, plain: false };

  let line: JsonToken[] = [];
  let remaining = maxChars;
  let truncated = false;
  const ancestors = new Set<object>();
  const stack: Frame[] = [];

  const push = (kind: JsonTokenKind, text: string): void => {
    const kept = clipJsonText(text, Math.min(remaining, maxLineChars));
    if (kept !== text) truncated = true;
    if (kept) line.push({ kind, text: kept });
    remaining -= kept.length;
  };

  const endLine = (comma: boolean): void => {
    if (comma) push('punct', ',');
    lines.push(line);
    line = [];
    remaining -= 1; // Newline before the next row, if any.
  };
  const indent = (depth: number): void => { if (!compact && depth > 0) push('ws', INDENT.repeat(depth)); };

  const open = (resolved: Resolved, comma: boolean): void => {
    if (resolved.type === 'skip') return;
    if (resolved.type === 'leaf') {
      push(resolved.kind, resolved.text);
    } else if (ancestors.has(resolved.source)) {
      push('string', '"[Circular]"');
    } else {
      const children = childrenOf(resolved, sortKeys);
      const next = children.next();
      if (!next.done) {
        push('punct', resolved.array ? '[' : '{');
        endLine(false);
        ancestors.add(resolved.source);
        stack.push({ container: resolved, children, next, comma });
        return;
      }
      push('punct', resolved.array ? '[]' : '{}');
    }
    endLine(comma);
  };

  open(root, false);
  while (stack.length && lines.length < maxLines && remaining > 0) {
    const frame = stack.at(-1);
    if (!frame) break;
    if (frame.next.done) {
      stack.pop();
      ancestors.delete(frame.container.source);
      indent(stack.length);
      push('punct', frame.container.array ? ']' : '}');
      endLine(frame.comma);
      continue;
    }
    const child = frame.next.value;
    frame.next = frame.children.next(); // One lookahead tells us whether this value needs a comma.
    indent(stack.length);
    if (child.key !== null) {
      push('key', JSON.stringify(child.key));
      push('punct', compact ? ':' : ': ');
    }
    open(child.value, !frame.next.done);
  }
  return { lines, truncated: truncated || stack.length > 0, plain: false };
}

/** Keep an editable document complete without allocating quadratic indentation for deep values. */
export function editableJsonText(value: unknown): string {
  const preview = tokenizeJson(value, { maxChars: 200_000, maxLineChars: Infinity });
  if (!preview.truncated) return linesText(preview.lines);
  try {
    return JSON.stringify(value);
  } catch {
    // Very deep input can exceed the native stringifier's call stack.
    const limits = { maxLines: Infinity, maxLineChars: Infinity, maxChars: Infinity };
    return printJson(value, limits, true).lines.map(lineText).join('');
  }
}

/** Raw text shown verbatim, split into lines, with the same limits as parsed JSON. */
export function plainTextLines(source: string, options: TokenizeOptions = {}): JsonLines {
  const maxLines = jsonLimit(options.maxLines, DEFAULT_MAX_LINES);
  const maxChars = jsonLimit(options.maxChars, DEFAULT_MAX_CHARS);
  const maxLineChars = jsonLimit(options.maxLineChars, DEFAULT_MAX_LINE_CHARS);
  const lines: JsonToken[][] = [];
  let truncated = false;
  let remaining = maxChars;
  let from = 0;
  while (from <= source.length) {
    if (lines.length >= maxLines || remaining < 0 || (remaining === 0 && from < source.length)) {
      truncated = true;
      break;
    }
    let to = source.indexOf('\n', from);
    if (to === -1) to = source.length;
    const raw = source.slice(from, to > from && source[to - 1] === '\r' ? to - 1 : to);
    const text = clipJsonText(raw, Math.min(remaining, maxLineChars));
    if (text !== raw) truncated = true;
    lines.push([{ kind: 'text', text }]);
    remaining -= text.length + 1;
    from = to + 1;
  }
  return { lines, truncated, plain: true };
}

/** Show malformed input or numbers outside the safe range verbatim. */
export function tokenizeJsonSource(source: string, options: TokenizeOptions = {}): JsonLines {
  const parsed = parseJsonInput(source);
  return parsed.error ? plainTextLines(source, options) : tokenizeJson(parsed.value, options);
}

/** Full, untruncated pretty-printed text (what copy-to-clipboard uses). */
export function prettyJson(value: unknown, options: Pick<TokenizeOptions, 'sortKeys'> = {}): string {
  if (!options.sortKeys) {
    try {
      const text = JSON.stringify(value, null, 2);
      if (text !== undefined) return text;
    } catch { /* cyclic, bigint or hostile value: fall through to the tolerant printer */ }
  }
  return linesText(tokenizeJson(value, { ...options, maxLines: Infinity, maxChars: Infinity, maxLineChars: Infinity }).lines);
}
