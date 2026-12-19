import type { ChartSeries, ChartValues } from './types';

export const width = 640;
export const height = 180;

export function chartColor(index: number): string {
  return `var(--color-chart-${index % 5 + 1})`;
}

export function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function numberFormatter(locale = 'en', options: Intl.NumberFormatOptions = {}) {
  try {
    return new Intl.NumberFormat(locale, options).format;
  } catch {
    return new Intl.NumberFormat('en', options).format;
  }
}

/** Avoid showing a nonzero sample as zero with Intl's default three decimal places. */
export function chartValueFormatter(locale?: string) {
  const format = numberFormatter(locale);
  const small = numberFormatter(locale, { notation: 'scientific', maximumSignificantDigits: 3 });
  return (value: number) => value !== 0 && Math.abs(value) < 0.001 ? small(value) : format(value);
}

/** Zero is always in the domain, including for all-negative datasets. */
export function chartScale(values: ChartValues[], count: number) {
  let min = 0;
  let max = 0;
  let empty = true;
  for (const series of values) {
    for (let i = 0; i < Math.min(series.length, count); i++) {
      const value = series[i];
      if (!finite(value)) continue;
      empty = false;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  if (max === min) max = 1;
  // Normalize before subtracting so opposite finite extremes cannot overflow.
  const scale = Math.max(max, -min);
  const y = (value: number) => height * ((max / scale - value / scale) / (max / scale - min / scale));
  const middle = min < 0 && max > 0 ? 0 : (min + max) / 2;
  const ticks = [max, middle, min].filter((tick, i) => i !== 1 || (y(tick) > 18 && y(tick) < height - 18));
  return { empty, y, ticks };
}

export function slotPosition(index: number, count: number, bars: boolean): number {
  if (count <= 1) return width / 2;
  return bars ? width * (index + 0.5) / count : width * index / (count - 1);
}

export function nearestSlot(ratio: number, count: number, bars: boolean): number {
  const index = bars ? Math.floor(ratio * count) : Math.round(ratio * (count - 1));
  return Math.max(0, Math.min(count - 1, index));
}

/** Split the line wherever the data is missing. Keep isolated values visible. */
export function lineGeometry(values: ChartValues, count: number, y: (v: number) => number) {
  let path = '';
  const dots: string[] = [];
  const limit = Math.min(count, values.length);
  for (let i = 0; i < limit; i++) {
    const value = values[i];
    if (!finite(value)) continue;
    const start = !finite(values[i - 1]);
    const point = `${slotPosition(i, count, false)},${y(value)}`;
    path += (start ? 'M' : 'L') + point;
    // Round, non-scaling line caps keep markers circular at any aspect ratio.
    if (count <= 48 || (start && (i + 1 === limit || !finite(values[i + 1])))) dots.push('M' + point + 'h0');
  }
  return { path, dots: dots.join('') };
}

export function chartGeometry(series: readonly ChartSeries[], count: number, bars: boolean) {
  const tracks = series.flatMap(({ values, previous, color }, index) => {
    const paint = color ?? chartColor(index);
    const tracks = [{ values, color: paint, comparison: false }];
    if (previous) tracks.push({ values: previous, color: paint, comparison: true });
    return tracks;
  });
  const scale = chartScale(tracks.map(track => track.values), count);
  const barWidth = Math.min(48, width * 0.76 / Math.max(1, count * tracks.length));
  const zero = scale.y(0);
  const shapes = tracks.map(({ values, color, comparison }, lane) => {
    const columns = [];
    if (bars) {
      for (let i = 0; i < Math.min(count, values.length); i++) {
        const value = values[i];
        if (!finite(value)) continue;
        const x = slotPosition(i, count, true) + (lane - tracks.length / 2) * barWidth;
        const y = scale.y(value);
        columns.push({ i, x, y: Math.min(zero, y), height: Math.abs(zero - y) });
      }
    }
    return { color, comparison, columns, line: bars ? null : lineGeometry(values, count, scale.y) };
  });
  return { ...scale, barWidth, shapes };
}
