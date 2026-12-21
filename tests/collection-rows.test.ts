import { expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

const render = createComponentRenderer();

test('a static catalog entry does not advertise a navigation action', async () => {
  const path = '/src/components/CatalogRow.vue';
  const props = { title: 'Process Audio', description: 'Plugin package' };
  expect(await render(path, props)).not.toContain('<button');
  expect(await render(path, { ...props, openable: true })).toContain('<button type="button"');
});

test('task progress clamps finite values and preserves indeterminate downloads', async () => {
  const path = '/src/components/TaskProgress.vue';
  const props = { label: 'Process Audio', max: 50 };
  expect(await render(path, { ...props, value: 80 })).toContain('value="50"');
  expect(await render(path, { ...props, value: null })).not.toContain('value=');
  const failure = await render(path, { ...props, state: 'failed', status: 'Offline' });
  expect(failure).toContain('role="alert"');
  expect(failure).not.toContain('<progress');
});
