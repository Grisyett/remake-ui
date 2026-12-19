<script setup lang="ts">
import { ref } from 'vue';
import { LanguageSwitcher } from '@remakelive/ui/advanced';

const locale = ref('es');
const greetings: Record<string, string> = { es: '¡Hola!', en: 'Hello!', fr: 'Bonjour!', de: 'Hallo!' };
const languages = { locales: Object.keys(greetings), names: { de: 'Deutsch' } };
</script>

<template>
  <div style="display: grid; gap: var(--space-5)">
    <LanguageSwitcher v-model:locale="locale" label="Idioma" v-bind="languages" />
    <div style="display: flex; flex-wrap: wrap; gap: var(--space-5); align-items: center">
      <LanguageSwitcher v-model:locale="locale" label="Idioma" variant="select" v-bind="languages" />
      <output :lang="locale">{{ greetings[locale] }}</output>
    </div>
  </div>
</template>
