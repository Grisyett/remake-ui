import type { JsonValue } from '../../types';

type JsonInput = { value: JsonValue; error?: never } | { value?: never; error: 'invalid' | 'numberRange' };

function inNumberRange(literal: string): boolean {
  const value = Number(literal);
  if (!Number.isFinite(value)) return false;
  if (!Number.isInteger(value)) return true;
  if (!Number.isSafeInteger(value)) return false;
  if (!/[.eE]/.test(literal)) return true;

  // A nonzero fractional part can round to an integer, including zero on
  // underflow. Account for the exponent so 1.20e1 and 120e-1 still pass.
  const [mantissa, exponent = '0'] = literal.split(/[eE]/);
  const point = mantissa.indexOf('.');
  const decimals = point < 0 ? 0 : mantissa.length - point - 1;
  const power = Number(exponent) - decimals;
  return power >= 0 || !/[1-9]/.test(mantissa.replace('.', '').slice(power));
}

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

  // JSON.parse has checked the grammar. Scan the original literals without
  // a recursive reviver, skipping quoted text and consuming escapes in pairs.
  let quoted = false;
  for (const [token] of text.matchAll(/\\.|"|-?\d[\d.eE+-]*/g)) {
    if (token === '"') quoted = !quoted;
    else if (!quoted && !inNumberRange(token)) return { error: 'numberRange' };
  }
  return { value };
}
