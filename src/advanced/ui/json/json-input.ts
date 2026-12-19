import type { JsonValue } from '../../types';

type JsonInput = { value: JsonValue; error?: never } | { value?: never; error: 'invalid' | 'numberRange' };

/** Reject numbers that would silently change an identifier or turn into null on the next save. */
export function parseJsonInput(text: string, shape?: 'array' | 'object'): JsonInput {
  let value: JsonValue;
  try {
    value = JSON.parse(text);
  } catch {
    return { error: 'invalid' };
  }
  if (shape && (!value || typeof value !== 'object' || Array.isArray(value) !== (shape === 'array'))) {
    return { error: 'invalid' };
  }

  // A JSON.parse reviver uses the JS call stack even for otherwise valid deep inputs.
  const pending = [value];
  while (pending.length) {
    const item = pending.pop();
    if (typeof item === 'number' && (!Number.isFinite(item) || (Number.isInteger(item) && !Number.isSafeInteger(item)))) {
      return { error: 'numberRange' };
    }
    if (item && typeof item === 'object') {
      for (const child of Object.values(item)) {
        if (child !== undefined) pending.push(child);
      }
    }
  }
  return { value };
}
