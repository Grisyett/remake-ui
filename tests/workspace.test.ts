import { expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

const render = createComponentRenderer();

test('collapsed navigation preserves accessible names, current destination and disabled actions', async () => {
  const html = await render('/src/components/WorkspaceNavigation.vue', {
    label: 'Workspace', current: 'feed', collapsed: true,
    sections: [{ id: 'main', label: 'Main', items: [
      { id: 'feed', label: 'Live feed', href: '/feed' },
      { id: 'points', label: 'Points', disabled: true },
    ] }],
  });
  expect(html).toContain('aria-current="page"');
  expect(html).toContain('aria-label="Live feed"');
  expect(html).toContain('aria-label="Points"');
  expect(html).toContain('disabled');
});

test('the workspace provides a labelled dismiss button only while its drawer is open', async () => {
  const path = '/src/components/WorkspaceLayout.vue';
  const props = { closeLabel: 'Close navigation' };
  expect(await render(path, props)).not.toContain('<button');
  expect(await render(path, { ...props, drawerOpen: true })).toContain('aria-label="Close navigation"');
});

test('connection changes expose text in addition to a colored indicator', async () => {
  const html = await render('/src/components/ConnectionStatus.vue', { tone: 'error', label: 'Retrying' });
  expect(html).toContain('role="status"');
  expect(html).toContain('Retrying');
});

test('router destinations coexist with external links and local actions', async () => {
  const html = await render('/src/components/WorkspaceNavigation.vue', {
    label: 'Workspace', linkComponent: 'router-link',
    sections: [{ id: 'main', label: 'Main', items: [
      { id: 'feed', label: 'Feed', to: '/feed' },
      { id: 'docs', label: 'Docs', href: 'https://example.org/' },
      { id: 'reset', label: 'Reset' },
    ] }],
  });
  expect(html).toContain('<router-link');
  expect(html).toContain('href="https://example.org/"');
  expect(html).toContain('type="button"');
});

test('readonly inspector fields display escaped data without editable inputs', async () => {
  const html = await render('/src/components/PropertyGrid.vue', {
    readonly: true, modelValue: { profile: '<Ada>' }, labels: { profile: 'Viewer' },
  });
  expect(html).toContain('<dt>Viewer</dt>');
  expect(html).toContain('&lt;Ada&gt;');
  expect(html).not.toContain('<input');
});
