import { highlightCode } from '../../code/highlight-code';
import type { TemplateSuggestion } from './schema-suggestion';

export function validPath(value: string) {
  return /^[\w$-]+(?:[./][\w$-]+)*$/.test(value);
}

interface Segment { start: number; end: number; closed: boolean; last: boolean; first: boolean }

// Use the CodeEditor lexer so quoted fallbacks, directives and incomplete
// expressions cannot turn literal text into new variable references.
function* segments(text: string): Generator<Segment> {
  let offset = 0;
  let start = -1;
  let first = true;
  for (const token of highlightCode(text, 'template') ?? []) {
    const pos = offset;
    offset += token.text.length;
    if (token.kind !== 'punct') continue;
    if (token.text === '{{') {
      start = offset;
      first = true;
    } else if (start >= 0 && token.text === '}}') {
      yield { start, end: pos, first, closed: true, last: true };
      start = -1;
    } else if (pos >= start && start >= 0 && token.text === '|' && text[offset] === '|') {
      yield { start, end: pos, first, closed: true, last: false };
      start = offset + 1;
      first = false;
    }
  }
  if (start >= 0) yield { start, end: text.length, first, closed: false, last: true };
}

export function templateParts(text: string) {
  const parts: { start: number; text: string; path?: string }[] = [];
  let cursor = 0;
  for (const segment of segments(text)) {
    const path = text.slice(segment.start, segment.end).trim();
    if (!segment.closed || !validPath(path)) continue;
    const start = segment.first ? segment.start - 2 : segment.start;
    const end = segment.last ? segment.end + 2 : segment.end;
    if (cursor < start) parts.push({ start: cursor, text: text.slice(cursor, start) });
    parts.push({ start, text: text.slice(start, end), path });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ start: cursor, text: text.slice(cursor) });
  return parts;
}

export function completionAt(text: string, caret: number) {
  for (const segment of segments(text)) {
    if (caret < segment.start || caret > segment.end) continue;
    const prefix = text.slice(segment.start, caret).trimStart();
    if (prefix && !validPath(prefix.replace(/[./]$/, ''))) return;
    const tail = text.slice(caret, segment.end);
    const suffix = /^[\w$./-]*/.exec(tail)![0];
    const rest = tail.slice(suffix.length).trimStart();
    if (rest && (segment.closed || /^[|}]/.test(rest))) return;
    const start = caret - prefix.length;
    return {
      start, end: caret + suffix.length, prefix,
      // Preserve existing delimiters, whitespace and other fallback branches.
      insert: (path: string) => segment.closed ? path : (start === segment.start ? ' ' : '') + path + ' }}',
    };
  }
}

export function preview(item: TemplateSuggestion | undefined, t: (key: string) => string) {
  if (!item) return t('schemaForm.unknownVariable');
  if (item.sensitive) return '••••';
  const value = item.sampleAllowed === true && item.sample !== undefined ? item.sample : item.example;
  if (value !== undefined) return value === '' ? '""' : String(value);
  return item.type || t('schemaForm.noSample');
}
