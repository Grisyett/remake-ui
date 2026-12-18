import { createApp } from 'vue';
import { i18n, localizedText } from '@/shared/i18n/i18n.ts';
import { activateLocale, initialLocale } from './locale';
import { presentationKey, type PresentationAdapter } from '../src';
import { uiLocaleKey } from '../src/advanced';
import App from './App.vue';
import '../src/styles.css';
import '../src/advanced.css';
import './catalog-kit/styles/tokens.css';
import './catalog-kit/styles/base.css';
import './catalog-kit/styles/motion.css';
import './catalog-kit/styles/devtools.css';
import './demo.css';

import.meta.glob('./catalog-kit/shared/ui/**/*.css', { eager: true });
const app = createApp(App).use(i18n);
activateLocale(initialLocale());
app.provide(uiLocaleKey, {
  locale: i18n.global.locale,
  t: (key, params) => i18n.global.t(key, params ?? {}),
  n: value => i18n.global.n(value),
  localizedText,
});
const { useDesignProps } = await import('../packages/devtools/design-props');
app.provide(presentationKey, ((props, controls, visible) => useDesignProps(props, controls as never, visible)) as PresentationAdapter);
app.mount('#app');
