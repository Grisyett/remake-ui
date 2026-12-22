import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createServer } from 'vite';
import vue from '@vitejs/plugin-vue';

const controls: [string, Record<string, unknown>][] = [
  ['/src/Button.vue', {}],
  ['/src/fields/Checkbox.vue', { modelValue: true }],
  ['/src/fields/Radio.vue', { value: 'a', modelValue: 'a' }],
  ['/src/fields/Switch.vue', { modelValue: true }],
  ['/src/components/Dropdown.vue', { label: 'Actions', items: [] }],
  ['/src/components/TreeView.vue', { items: [{ id: 'a', label: 'A' }] }],
  ['/src/advanced/ui/segmented/BaseSegmented.vue', { modelValue: 'a', options: [{ value: 'a', label: 'A' }] }],
];

test('controls mark themselves for motion only inside an opted-in subtree', async () => {
  const vite = await createServer({
    configFile: false, plugins: [vue()], server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const { provideComponentMotion } = await vite.ssrLoadModule('/src/component-motion.ts');
    for (const [path, props] of controls) {
      const { default: component } = await vite.ssrLoadModule(path);
      const optedIn = { setup() { provideComponentMotion(true); return () => h(component, props); } };
      expect(await renderToString(h(component, props)), path).not.toContain('data-rm-motion');
      expect(await renderToString(h(optedIn)), path).toContain('data-rm-motion="on"');
    }
  } finally {
    await vite.close();
  }
});

describe('selected text contrast', () => {
  const css = readFileSync(new URL('../packages/tokens/tokens.css', import.meta.url), 'utf8');
  const [dark, light] = css.split(".rm-theme[data-theme='light']");
  function resolve(theme: string, name: string): string {
    const value = new RegExp(`${name}:\\s*([^;]+);`).exec(theme)?.[1] ?? '';
    const reference = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    return reference ? resolve(theme, reference) : value;
  }
  function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
      .map(channel => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  for (const [name, theme] of [['dark', dark], ['light', light]]) {
    test(`${name} theme meets WCAG AA`, () => {
      const [text, background] = ['--color-text-on-selection', '--color-bg-selected'].map(token => luminance(resolve(theme, token)));
      expect((Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
