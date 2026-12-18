<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { supportedLocales, localeNames, isLocale, type Locale } from '@/shared/i18n/supported-locales.ts';
import BaseMenu from '@catalog-ui/menu/BaseMenu.vue';
import IconGlobe from '@catalog-ui/icon/icons/IconGlobe.vue';
import type { MenuAction } from '@catalog-ui/menu/menu-types.ts';

const locale = ref<Locale>('es');
const open = ref(false);
const anchor = ref<HTMLButtonElement | null>(null);
const items = computed(() => supportedLocales.map(id => ({
  id, label: localeNames[id], shortcut: id.toUpperCase(), checked: id === locale.value,
})));
const messages: Record<Locale, string> = {
  en: 'Create something wonderful.', es: 'Crea algo extraordinario.', pt: 'Crie algo extraordinário.',
  fr: 'Créez quelque chose d’extraordinaire.', zh: '创造非凡的作品。', ja: 'すばらしいものを作りましょう。',
};
function select(action: MenuAction) {
  if (isLocale(action.id)) locale.value = action.id;
}
function showMenu() {
  if (!anchor.value) return;
  document.documentElement.style.setProperty('--gallery-language-width', `${anchor.value.getBoundingClientRect().width}px`);
  open.value = true;
}
function toggleMenu() {
  if (open.value) open.value = false;
  else showMenu();
}
function clearWidth() { document.documentElement.style.removeProperty('--gallery-language-width'); }
watch(open, value => { if (!value) clearWidth(); });
onBeforeUnmount(clearWidth);
</script>

<template>
  <div class="language-picker">
    <button
      ref="anchor"
      class="language-picker__trigger"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="`Cambiar idioma: ${localeNames[locale]}`"
      @click="toggleMenu"
      @keydown.down.prevent="showMenu"
    >
      <span class="language-picker__icon"><IconGlobe :size="18" /></span>
      <span class="language-picker__current">{{ localeNames[locale] }}</span>
      <span class="language-picker__code">{{ locale.toUpperCase() }}</span>
      <svg class="language-picker__chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    <BaseMenu v-model:open="open" :anchor="anchor" :items="items" focus-first @select="select" />
    <p class="language-picker__sample" :lang="locale" aria-live="polite">{{ messages[locale] }}</p>
  </div>
</template>

<style scoped>
.language-picker { width: min(100%, 260px); }
.language-picker__trigger { display: flex; align-items: center; gap: var(--space-4); width: 100%; min-height: var(--control-height-lg); padding: var(--space-2) var(--control-padding-x); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); color: var(--color-text); text-align: left; cursor: pointer; }
.language-picker__trigger:hover { border-color: var(--color-border-focus); }
.language-picker__trigger:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 2px; }
.language-picker__icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-text-accent) 15%, transparent); color: var(--color-text-accent); }
.language-picker__current { flex: 1; min-width: 0; color: var(--color-text); font-weight: 600; }
.language-picker__code { padding: var(--space-1) var(--space-2); border: 1px solid var(--color-border); border-radius: var(--radius-sm); color: var(--color-text-muted); font: 10px var(--font-family-mono); }
.language-picker__chevron { width: 16px; height: 16px; color: var(--color-text-muted); }
.language-picker__trigger[aria-expanded='true'] .language-picker__chevron { transform: rotate(180deg); }
.language-picker__sample { margin: var(--space-4) 0 0; color: var(--color-text-muted); font-size: 12px; line-height: 1.4; text-align: center; }
.language-picker__trigger[aria-expanded='true'] ~ .language-picker__sample { visibility: hidden; }
</style>
