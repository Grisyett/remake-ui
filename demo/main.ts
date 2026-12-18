import { createApp } from 'vue';
import { i18n } from '@/shared/i18n/i18n.ts';
import { presentationKey, type PresentationAdapter } from '../src';
import App from './App.vue';
import '../src/styles.css';
import './catalog-kit/styles/tokens.css';
import './catalog-kit/styles/base.css';
import './catalog-kit/styles/motion.css';
import './catalog-kit/styles/popup.css';
import './catalog-kit/styles/icon.css';
import './catalog-kit/styles/devtools.css';
import './demo.css';

import.meta.glob('./catalog-kit/shared/ui/**/*.css', { eager: true });
const app = createApp(App).use(i18n);
if (import.meta.env.DEV) {
  const { useDesignProps } = await import('../packages/devtools/design-props');
  app.provide(presentationKey, ((props, controls) => useDesignProps(props, controls as never)) as PresentationAdapter);
}
app.mount('#app');
