import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { i18n, activateLocale } from '@/shared/i18n/i18n.ts';
import { presentationKey, type PresentationAdapter } from '../src';
import App from './App.vue';
import '../src/styles.css';
import '@/app/styles/app-global.generated.css';
import '@/app/styles/app.generated.css';
import './demo.css';

await activateLocale('es');
const app = createApp(App).use(createPinia()).use(i18n);
if (import.meta.env.DEV) {
  const { useDesignProps } = await import('../packages/devtools/design-props');
  app.provide(presentationKey, ((props, controls) => useDesignProps(props, controls as never)) as PresentationAdapter);
}
app.mount('#app');
