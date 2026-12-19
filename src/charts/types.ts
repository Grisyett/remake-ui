/** One entry per label in display order. A missing value leaves a gap. */
export type ChartValues = readonly (number | null | undefined)[];

export interface ChartSeries {
  label: string;
  values: ChartValues;
  /** A reference period aligned to the current labels by index. */
  previous?: ChartValues;
  color?: string;
}

export interface ChartProps {
  label: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  locale?: string;
  formatValue?: (value: number) => string;
  compareLabel?: string;
  emptyLabel?: string;
}

export interface ChartTooltipRow {
  label: string;
  value: string;
  before?: string | null;
  color?: string;
}

export interface MetricItem {
  label: string;
  value: number;
  previous?: number;
  /** Optional series used for the miniature chart and summary. */
  values?: ChartValues;
  color?: string;
}
