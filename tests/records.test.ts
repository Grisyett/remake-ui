import { describe, expect, test } from 'bun:test';
import { h } from 'vue';
import { createComponentRenderer } from './render-component';

describe('record components', () => {
  const render = createComponentRenderer();

  test('EntityList labels the panel and marks only the selected entity as current', async () => {
    const props = {
      title: 'Rankings', createLabel: 'New ranking', emptyLabel: 'No rankings', selected: 'month',
      items: [
        { id: 'week', title: 'Weekly', subtitle: 'Points' },
        { id: 'month', title: 'Monthly', subtitle: 'Viewers' },
      ],
    };
    const html = await render('/src/components/EntityList.vue', props);
    expect(html).toContain('New ranking');
    expect(html).toContain('data-item="week"');
    expect(html).toMatch(/data-item="month"[^>]*aria-current="true"/);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    const empty = await render('/src/components/EntityList.vue', { ...props, items: [] });
    expect(empty).toContain('No rankings');
    expect(empty).not.toContain('data-item');
  });

  const labels = { compare: 'Compare', discard: 'Discard', save: 'Save', delete: 'Delete' };
  const editor = { labels, changed: true, canSave: true, busy: false, isNew: false, saveBlocked: false };
  const action = (html: string, name: string) => html.match(new RegExp(`<button[^>]*aria-label="${name}"[^>]*>`))?.[0];

  test('EditorActions keeps extra actions between compare and the divider', async () => {
    const html = await render('/src/components/EditorActions.vue', editor, { default: () => h('button', 'Run') });
    expect(action(html, 'Compare')).toBeDefined();
    expect(action(html, 'Compare')).not.toContain('disabled');
    expect(html.indexOf('Run')).toBeGreaterThan(html.indexOf('aria-label="Compare"'));
    expect(html.indexOf('Run')).toBeLessThan(html.indexOf('record-editor-actions__divider'));
    for (const name of ['Discard', 'Save', 'Delete']) {
      expect(action(html, name)).toBeDefined();
      expect(action(html, name)).not.toContain('disabled');
    }
  });

  test('EditorActions reflects busy, new-record and blocked-save states', async () => {
    const busy = await render('/src/components/EditorActions.vue', { ...editor, busy: true });
    for (const name of ['Compare', 'Discard', 'Save', 'Delete']) expect(action(busy, name)).toContain('disabled');
    const fresh = await render('/src/components/EditorActions.vue', { ...editor, isNew: true, compareBlocked: true });
    expect(action(fresh, 'Delete')).toBeUndefined();
    expect(action(fresh, 'Compare')).toContain('disabled');
    expect(action(fresh, 'Discard')).toContain('disabled');
    expect(action(fresh, 'Save')).not.toContain('disabled');
    const blocked = await render('/src/components/EditorActions.vue', { ...editor, saveBlocked: true });
    expect(action(blocked, 'Save')).toContain('disabled');
    expect(action(blocked, 'Delete')).toContain('disabled');
  });

  test('RankList preserves score formatting, optional avatar and legacy selectors', async () => {
    const props = {
      entries: [{ key: 'a', rank: 1, label: 'Alex', title: 'Alexandra', score: '1,234' }],
      caption: 'Contributors', empty: 'No entries', prefix: 'leaders', classPrefix: 'legacy-rank',
    };
    const html = await render('/src/components/RankList.vue', props, {
      avatar: ({ entry }: { entry: { label: string } }) => h('span', { 'data-avatar': entry.label }),
    });
    expect(html).toContain('title="Alexandra"');
    expect(html).toContain('legacy-rank__row');
    expect(html).toContain('leaders__row');
    expect(html).toContain('rm-rank-list__rank--1');
    expect(html).toContain('data-avatar="Alex"');
    expect(html).toContain('1,234');
    const empty = await render('/src/components/RankList.vue', { ...props, entries: [] });
    expect(empty).toContain('No entries');
    expect(empty).not.toContain('Contributors');
    expect(empty).not.toContain('leaders__row');
  });

  test('metric groups keep icon and value pairs together with a localized group label', async () => {
    const html = await render('/src/components/MetricGroup.vue', {
      label: '0 eventos, 14 acciones',
      items: [{ id: 'events', icon: 'svg', value: 0 }, { id: 'actions', icon: 'svg', value: '14' }],
    });
    expect(html).toContain('aria-label="0 eventos, 14 acciones"');
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(html).toContain('<span>0</span>');
    expect(html).toContain('<span>14</span>');
  });
});
