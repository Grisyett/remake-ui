import { describe, expect, test } from 'bun:test';
import { chartGeometry, chartScale, height, nearestSlot, slotPosition, width } from '../src/charts/geometry';
import { createComponentRenderer } from './render-component';

describe('chart geometry', () => {
  test('current and reference periods share a scale, ignoring values beyond the last label', () => {
    const plot = chartGeometry([{ label: 'Visits', values: [4, 12, 400], previous: [20, 24] }], 2, false);
    expect(plot.ticks).toEqual([24, 12, 0]);
    expect(plot.y(12)).toBe(height / 2);
    expect(plot.shapes[1].comparison).toBe(true);
    expect(plot.shapes[1].line?.path).toEndWith(`L${width},0`);
  });

  test('distinguishes a flat zero series from missing data', () => {
    expect(chartScale([[null, undefined, NaN, Infinity]], 4).empty).toBe(true);
    const zero = chartScale([[0, 0]], 2);
    expect(zero.empty).toBe(false);
    expect(zero.y(0)).toBe(height);
  });

  test('preserves gaps and isolated dots', () => {
    const values = [1, null, NaN, 0, 1];
    const line = chartGeometry([{ label: 'Errors', values }], values.length, false).shapes[0].line!;
    expect(line.path).toBe('M0,0M480,180L640,0');
    expect(line.dots).toContain('M0,0h0');
    expect(slotPosition(0, 1, false)).toBe(width / 2);
  });

  test('groups positive and negative comparison bars around the zero baseline', () => {
    const plot = chartGeometry([{ label: 'Margin', values: [-5], previous: [5] }], 1, true);
    const [a, b] = plot.shapes.map(shape => shape.columns[0]);
    expect(a.x + plot.barWidth).toBe(b.x);
    expect(b.y + b.height).toBe(a.y);
    expect(a.y + a.height).toBe(height);
  });

  test('keeps finite geometry with extreme positive and negative values', () => {
    const scale = chartScale([[-Number.MAX_VALUE, 0, Number.MAX_VALUE]], 3);
    expect(scale.y(-Number.MAX_VALUE)).toBe(height);
    expect(scale.y(0)).toBe(height / 2);
    expect(scale.y(Number.MAX_VALUE)).toBe(0);
  });

  test('pointer lookup picks the corresponding slot at both ends and between them', () => {
    for (const bars of [true, false]) {
      for (const count of [1, 2, 24, 400]) {
        expect(nearestSlot(-1, count, bars)).toBe(0);
        expect(nearestSlot(1.2, count, bars)).toBe(count - 1);
        for (let i = 0; i < count; i++) {
          expect(nearestSlot(slotPosition(i, count, bars) / width, count, bars)).toBe(i);
        }
      }
    }
  });
});

describe('chart components', () => {
  const render = createComponentRenderer();
  const data = {
    label: 'Visitors', labels: ['Mon', 'Tue'], series: [{ label: 'Views', values: [12500, null], previous: [10100, 8500] }],
    locale: 'es', compareLabel: 'Anterior',
  };
  test('daily lines provide a translated, keyboard-accessible readout and dashed reference', async () => {
    const html = await render('/src/charts/DailyChart.vue', data);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuetext="Mon, Views 12.500, Anterior 10.100"');
    expect(html).toContain('rm-chart__previous');
    expect(html).toContain('<path');
  });

  test('slot chart uses grouped columns, supports value formatting and skips absent samples', async () => {
    const html = await render('/src/charts/SlotChart.vue', { ...data, formatValue: (n: number) => n + ' ms' });
    expect(html.match(/<rect /g)).toHaveLength(3);
    expect(html).toContain('12500 ms');
    expect(html).not.toContain('NaN');
  });

  test('empty charts render the configured message without an inoperable slider', async () => {
    const html = await render('/src/charts/SlotChart.vue', { ...data, labels: [], emptyLabel: 'Sin datos' });
    expect(html).toContain('Sin datos');
    expect(html).not.toContain('role="slider"');
  });

  test('metric cards expose summaries, zero baselines and locale fallback', async () => {
    const html = await render('/src/charts/MetricStrip.vue', {
      locale: '<not valid>', newLabel: 'Nuevo',
      items: [
        { label: 'Visits', value: 20, previous: 10, values: [4, null, 6] },
        { label: 'Downloads', value: 12, previous: 0 },
        { label: 'Errors', value: NaN, previous: Infinity },
      ],
    });
    expect(html).toContain('+100%');
    expect(html).toContain('Nuevo');
    expect(html).toContain('Average <b>5</b>');
    expect(html).toContain('Peak <b>6</b>');
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toMatch(/NaN|Infinity/);
  });

  test('tooltip escapes text and preserves zero in the comparison column', async () => {
    const html = await render('/src/charts/ChartHoverTooltip.vue', {
      title: '<i>week</i>', rows: [{ label: 'Traffic', value: '5', before: '0' }], compareLabel: 'Anterior',
    });
    expect(html).toContain('&lt;i&gt;week&lt;/i&gt;');
    expect(html).toContain('Anterior · 0');
  });
});
