import { computed, shallowReactive } from 'vue';

export interface EditorSnapshot {
  value: string;
  start: number;
  end: number;
  direction?: HTMLTextAreaElement['selectionDirection'];
}

/** Match textarea line endings and maxlength. setRangeText does not enforce either during paste. */
export function pasteText(text: string, maxLength: number, retainedLength: number): string {
  const normalized = text.replace(/\r\n?/g, '\n');
  if (maxLength < 0) return normalized;
  let end = Math.max(0, maxLength - retainedLength);
  if (end >= normalized.length) return normalized;
  if (end && /[\uD800-\uDBFF]/.test(normalized[end - 1]) && /[\uDC00-\uDFFF]/.test(normalized[end])) end -= 1;
  return normalized.slice(0, end);
}

const MAX_ENTRIES = 200;
const MAX_CHARS = 2_000_000;

function stack() {
  const entries = shallowReactive<EditorSnapshot[]>([]);
  let size = 0;
  function push(state: EditorSnapshot): void {
    entries.push(state);
    size += state.value.length;
    // Always preserve one undo step, even when a single document exceeds the history budget.
    while (entries.length > 1 && (entries.length > MAX_ENTRIES || size > MAX_CHARS)) {
      size -= entries.shift()!.value.length;
    }
  }
  function pop(): EditorSnapshot | undefined {
    const entry = entries.pop();
    if (entry) size -= entry.value.length;
    return entry;
  }
  function clear(): void {
    entries.length = 0;
    size = 0;
  }
  return { push, pop, clear, available: computed(() => entries.length > 0) };
}

export function useCodeHistory() {
  const past = stack();
  const future = stack();
  let group: { type: string; caret: number; time: number } | undefined;

  function record(before: EditorSnapshot, after: EditorSnapshot, type: string, time = Date.now()): void {
    if (before.value === after.value) return;
    const merge = ['insertText', 'deleteContentBackward', 'deleteContentForward'].includes(type)
      && before.start === before.end && after.start === after.end;
    if (!merge || group?.type !== type || before.start !== group.caret || time - group.time > 800) {
      past.push(before);
    }
    group = merge ? { type, time, caret: after.start } : undefined;
    future.clear();
  }
  function move(current: EditorSnapshot, redo: boolean): EditorSnapshot | undefined {
    const target = (redo ? future : past).pop();
    if (target) (redo ? past : future).push(current);
    group = undefined;
    return target;
  }
  function clear(): void {
    past.clear();
    future.clear();
    group = undefined;
  }
  return { record, clear, move, canUndo: past.available, canRedo: future.available };
}
