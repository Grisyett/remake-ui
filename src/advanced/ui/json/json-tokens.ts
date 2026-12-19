import { childrenOf, resolveJsonValue, type JsonChild, type JsonContainer, type Resolved } from './json-children';
import { clipJsonText, jsonLimit } from './json-limits';
import { parseJsonInput } from './json-input';

export { resolveJsonValue, type JsonChild, type JsonContainer, type JsonLeaf, type Resolved } from './json-children';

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
}

/** Tokenize any JSON-serializable value. `undefined` (nothing to print) yields no lines. */
export function tokenizeJson(value: unknown, options: TokenizeOptions = {}): JsonLines {
  return printJson(value, options, false);
}

function printJson(value: unknown, options: TokenizeOptions, compact: boolean, maxIndentDepth = Infinity): JsonLines {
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

  const endLine = (completed: boolean): void => {
    // Only a finished value needs a comma. Keep the parent iterator parked
    // while a nested container is open, as its siblings may never be shown.
    const parent = stack.at(-1);
    if (completed && parent && remaining > 0) {
      parent.next = parent.children.next();
      if (!parent.next.done) push('punct', ',');
    }
    lines.push(line);
    line = [];
    remaining -= 1; // Newline before the next row, if any.
  };
  const indent = (depth: number): void => {
    if (!compact && depth > 0) push('ws', INDENT.repeat(Math.min(depth, maxIndentDepth)));
  };

  const open = (resolved: Resolved): void => {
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
        stack.push({ container: resolved, children, next });
        return;
      }
      push('punct', resolved.array ? '[]' : '{}');
    }
    endLine(true);
  };

  open(root);
  while (stack.length && lines.length < maxLines && remaining > 0) {
    const frame = stack.at(-1);
    if (!frame) break;
    if (frame.next.done) {
      stack.pop();
      ancestors.delete(frame.container.source);
      indent(stack.length);
      push('punct', frame.container.array ? ']' : '}');
      endLine(true);
      continue;
    }
    const child = frame.next.value;
    indent(stack.length);
    if (child.key !== null) {
      push('key', JSON.stringify(child.key));
      push('punct', compact ? ':' : ': ');
    }
    if (remaining > 0) open(child.value);
    else endLine(false);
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
  const lineBreak = /\r\n?|\n/g;
  let from = 0;
  while (from <= source.length) {
    if (lines.length >= maxLines || remaining < 0 || (remaining === 0 && from < source.length)) {
      truncated = true;
      break;
    }
    const next = lineBreak.exec(source);
    const raw = source.slice(from, next?.index);
    const text = clipJsonText(raw, Math.min(remaining, maxLineChars));
    if (text !== raw) truncated = true;
    lines.push([{ kind: 'text', text }]);
    remaining -= text.length + 1;
    if (!next) break;
    from = lineBreak.lastIndex;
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
  // Unbounded indentation grows quadratically with nesting. The fallback
  // printer keeps all values and line breaks, including when sorting keys.
  const limits = { ...options, maxLines: Infinity, maxChars: Infinity, maxLineChars: Infinity };
  return linesText(printJson(value, limits, false, 100).lines);
}
