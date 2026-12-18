import { createApp } from 'vue';
import { presentationKey } from '@remakelive/ui';
import App from './App.vue';
import '@remakelive/ui/styles.css';
import '@remakelive/ui/advanced.css';

const app = createApp(App);
if (import.meta.env.DEV) {
  const { useDesignProps } = await import('@remakelive/ui/devtools');
  app.provide(presentationKey, useDesignProps);
}
app.mount('#root');
