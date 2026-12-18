export function virtualRange(count: number, scrollTop: number, height: number, rowHeight: number, overscan = 3) {
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const row = Number.isFinite(rowHeight) && rowHeight > 0 ? rowHeight : 32;
  const viewport = Number.isFinite(height) && height > 0 ? height : 240;
  const offset = Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0;
  const extra = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 3;
  const first = Math.min(total, Math.floor(offset / row));
  const start = Math.max(0, first - extra);
  const end = Math.min(total, Math.ceil((offset + viewport) / row) + extra);
  return { start, end: Math.max(start, end), totalHeight: total * row };
}
