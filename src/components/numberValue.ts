export function normalizeNumber(value: number, min: number, max: number, step: number): number {
  const lower = Number.isFinite(min) ? min : -Infinity;
  const upper = Number.isFinite(max) ? Math.max(lower, max) : Infinity;
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const origin = Number.isFinite(lower) ? lower : 0;
  const aligned = origin + Math.round((value - origin) / increment) * increment;
  const highest = Number.isFinite(upper) ? origin + Math.floor((upper - origin) / increment + 1e-10) * increment : Infinity;
  const result = Math.max(lower, Math.min(highest, aligned));
  return Number(result.toFixed(10));
}
