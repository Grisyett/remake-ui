import { describe, expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

describe('AdaptiveSegmented', () => {
  const render = createComponentRenderer();
  const path = '/src/components/AdaptiveSegmented.vue';
  const options = [{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }];
  const props = { modelValue: 'month', options, ariaLabel: 'Range' };

  test('starts auto mode with the segmented presentation for intrinsic measurement', async () => {
    const html = await render(path, props);
    expect(html).toContain('data-sizing="auto"');
    expect(html).toContain('data-mode="full"');
    expect(html).toMatch(/role="radio" aria-checked="true"[^>]*aria-label="This month"/);
    expect(html).toContain('role="combobox"');
  });

  test('retains selected option and label in the controlled compact presentation', async () => {
    const html = await render(path, { ...props, compact: true, pickerClass: 'range-picker' });
    expect(html).toContain('data-sizing="controlled"');
    expect(html).toContain('data-mode="compact"');
    expect(html).toMatch(/role="radiogroup"[^>]*inert/);
    expect(html).toMatch(/class="[^"]*range-picker[^"]*"/);
    expect(html).toMatch(/base-combo-box__value">This month/);
  });

  test('keeps an enabled tab stop when the current option becomes disabled', async () => {
    const html = await render(path, { ...props, options: [options[0], { ...options[1], disabled: true }] });
    expect(html).toMatch(/role="radio" aria-checked="false" tabindex="0"[^>]*aria-label="This week"/);
  });
});
