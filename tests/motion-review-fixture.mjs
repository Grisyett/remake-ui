import { createApp, defineComponent, h, reactive, ref, withDirectives } from 'vue';
import { appearanceTokens, defaultAppearance } from '../packages/themes/index.ts';
import { Disclosure, Dropdown, Progress, provideComponentMotion } from '../src/index.ts';
import { Segmented } from '../src/advanced/index.ts';
import { vTooltip } from '../src/advanced/ui/tooltip/v-tooltip.ts';

export function mountMotionReviewFixture() {
  const root = document.createElement('div');
  root.id = 'motion-review-fixture';
  root.style.cssText = 'position: fixed; inset: 24px auto auto 320px; width: 400px; z-index: 10000';
  document.body.append(root);
  const options = reactive([
    { value: 'first', label: 'First option' },
    { value: 'selected', label: 'Selected option' },
  ]);
  const iconWidth = ref(24);
  const Icon = () => h('svg', { width: iconWidth.value, height: 14 });
  const Off = defineComponent({
    setup() {
      provideComponentMotion(false);
      return () => h(Dropdown, { label: 'Nested opt-out', items: [{ id: 'one', label: 'One' }] });
    },
  });
  const app = createApp({
    setup() {
      provideComponentMotion(true);
      const theme = appearanceTokens({ ...defaultAppearance(), accent: '#000000' }, 'light');
      return () => h('div', { class: 'rm-theme', 'data-theme': 'light', style: theme }, [
        h('div', { style: { width: '140px' } }, [
          h(Segmented, { options, modelValue: 'selected' }),
        ]),
        h('button', { onClick: () => { options[0].icon = Icon; } }, 'Add preceding icon'),
        h('button', { onClick: () => { iconWidth.value = 52; } }, 'Grow preceding icon'),
        h(Disclosure, { title: 'Motion parent', initiallyOpen: true }, { default: () => h(Off) }),
        h(Progress, { label: 'Fixture progress', value: 40 }),
        withDirectives(h('button', { style: { '--duration-fast': '125ms', '--ease-out': 'linear' } }, 'Tooltip A'), [[vTooltip, 'Alpha']]),
        withDirectives(h('button', { style: { '--duration-fast': '230ms', '--ease-out': 'ease-in' } }, 'Tooltip B'), [[vTooltip, 'Beta']]),
      ]);
    },
  });
  app.mount(root);
  return () => { app.unmount(); root.remove(); };
}
