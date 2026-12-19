/** Accept Infinity for unbounded exports, but don't let a NaN disable a display limit. */
export function jsonLimit(value: number | undefined, fallback: number): number {
  return value === undefined || Number.isNaN(value) ? fallback : Math.max(0, Math.floor(value));
}

/** Keep the ellipsis inside the budget and avoid cutting a UTF-16 surrogate pair in half. */
export function clipJsonText(text: string, limit: number): string {
  if (text.length <= limit) return text;
  if (limit <= 0) return '';
  let end = limit - 1;
  if (end > 0 && /[\uD800-\uDBFF]/.test(text[end - 1])) end -= 1;
  return `${text.slice(0, end)}…`;
}
