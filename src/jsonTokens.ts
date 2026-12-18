export interface JsonEditorToken {
  kind: 'plain' | 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punct';
  text: string;
}

export function highlightJson(text: string): JsonEditorToken[] | null {
  if (text.length > 32_000) return null;
  const result: JsonEditorToken[] = [];
  let index = 0;
  let plain = 0;
  const push = (kind: JsonEditorToken['kind'], start: number, end: number) => {
    if (end > start) result.push({ kind, text: text.slice(start, end) });
  };
  while (index < text.length) {
    const start = index;
    const char = text[index];
    let kind: JsonEditorToken['kind'] | undefined;
    if (char === '"') {
      index++;
      let closed = false;
      while (index < text.length) {
        if (text[index] === '\\') { index = Math.min(index + 2, text.length); continue; }
        if (text[index++] === '"') { closed = true; break; }
      }
      let next = index;
      while (next < text.length && ' \t\r\n'.includes(text[next])) next++;
      kind = closed && text[next] === ':' ? 'key' : 'string';
    } else if ('{}[]:,'.includes(char)) {
      index++;
      kind = 'punct';
    } else if ((char >= '0' && char <= '9') || (char === '-' && text[index + 1] >= '0' && text[index + 1] <= '9')) {
      index++;
      while (index < text.length && '0123456789.eE+-'.includes(text[index])) index++;
      kind = 'number';
    } else {
      const word = ['true', 'false', 'null'].find(value => text.startsWith(value, index));
      const next = word ? text[index + word.length] : undefined;
      if (word && (!next || !/[A-Za-z0-9_$]/.test(next))) {
        index += word.length;
        kind = word === 'null' ? 'null' : 'boolean';
      } else index++;
    }
    if (kind) {
      push('plain', plain, start);
      push(kind, start, index);
      if (result.length > 4000) return null;
      plain = index;
    }
  }
  push('plain', plain, text.length);
  return result.length > 4000 ? null : result;
}
