import { existsSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const root = dirname(fileURLToPath(import.meta.url));
const pilot = resolve(root, '../tt-remake-pilot/src/web');
const fallback = resolve(root, '../TikTools-app/src/web');
const webRoot = process.env.TIKTOOLS_WEB_ROOT
  ? resolve(process.env.TIKTOOLS_WEB_ROOT)
  : existsSync(pilot) ? pilot : fallback;
const dependencies = [resolve(root, 'node_modules'), resolve(webRoot, '../../node_modules')]
  .filter(existsSync).map(path => realpathSync(path));

function checkCatalog() {
  return {
    name: 'check-gallery-catalog',
    enforce: 'post',
    apply: 'build',
    transform(code, id) {
      if (!id.split('?')[0].replaceAll('\\', '/').endsWith('/demo/catalog.ts')) return;
      for (const required of ['button/BaseButton.vue', 'schema-form/BaseSchemaForm.vue']) {
        if (!code.includes(required)) this.error('Missing gallery component: ' + required);
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [vue(), ...(mode === 'demo' ? [checkCatalog()] : [])],
  cacheDir: './.vite',
  resolve: {
    alias: { '@': webRoot, '@catalog-ui': resolve(webRoot, 'shared/ui') },
    dedupe: ['vue', 'vue-i18n', 'pinia', 'vue-router'],
  },
  server: { fs: { allow: [root, dirname(webRoot), ...dependencies] } },
  build: mode === 'demo' ? { outDir: 'dist-demo' } : {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: { external: ['vue'] },
  },
}));
