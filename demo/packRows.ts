export function packRows<T extends { size: 'normal' | 'wide' | 'full' }>(
  entries: readonly T[],
  columns: number,
): Array<{ entry: T; span: number }> {
  const cols = Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1;
  const remaining = [...entries];
  const result: Array<{ entry: T; span: number }> = [];
  while (remaining.length) {
    const row: Array<{ entry: T; span: number }> = [];
    let free = cols;
    if (remaining[0].size === 'full') {
      result.push({ entry: remaining.shift()!, span: cols });
      continue;
    }
    while (free) {
      const index = remaining.findIndex(entry => entry.size !== 'full' && (entry.size === 'wide' ? Math.min(2, cols) : 1) <= free);
      if (index < 0) break;
      const entry = remaining.splice(index, 1)[0];
      const span = entry.size === 'wide' ? Math.min(2, cols) : 1;
      row.push({ entry, span });
      free -= span;
    }
    for (let i = 0; free > 0; i++, free--) row[i % row.length].span++;
    result.push(...row);
  }
  return result;
}
