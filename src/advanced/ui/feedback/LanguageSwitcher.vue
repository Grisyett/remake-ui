<script setup lang="ts">
import { computed } from 'vue';
import { isLocale, localeNames, supportedLocales } from '../../lib/supported-locales';
import { useUiLocale } from '../../locale';

const props = withDefaults(defineProps<{
  locales?: readonly string[];
  /** Optional native names for application-specific language tags. */
  names?: Readonly<Record<string, string>>;
  label?: string;
  variant?: 'links' | 'select';
  /** Supplying URLs renders crawlable links. Without URLs, buttons change the local selection. */
  hrefFor?: (locale: string) => string;
}>(), { locales: () => supportedLocales, variant: 'links' });

const locale = defineModel<string>('locale', { required: true });
const emit = defineEmits<{ change: [locale: string] }>();
const { t } = useUiLocale();
const options = computed(() => [...new Set(props.locales)].map(code => ({
  code,
  label: props.names && Object.hasOwn(props.names, code) ? props.names[code] : isLocale(code) ? localeNames[code] : code,
})));

function choose(code: string): void {
  if (code === locale.value) return;
  locale.value = code;
  emit('change', code);
}

function onChange(event: Event): void {
  const selected = options.value[(event.currentTarget as HTMLSelectElement).selectedIndex];
  if (selected) choose(selected.code);
}
</script>

<template>
  <nav
    v-if="variant === 'links'"
    class="rm-language-switcher"
    :aria-label="label ?? t('languageSwitcher.label')"
  >
    <template v-for="option in options" :key="option.code">
      <a
        v-if="hrefFor"
        :href="hrefFor(option.code)"
        :lang="option.code"
        :hreflang="option.code"
        :aria-current="option.code === locale ? 'true' : undefined"
      >{{ option.label }}</a>
      <button
        v-else
        type="button"
        :lang="option.code"
        :aria-pressed="option.code === locale"
        @click="choose(option.code)"
      >{{ option.label }}</button>
    </template>
  </nav>
  <label v-else class="rm-language-switcher">
    <span>{{ label ?? t('languageSwitcher.label') }}</span>
    <select :value="locale" :disabled="!options.length" @change="onChange">
      <option
        v-for="option in options"
        :key="option.code"
        :value="option.code"
        :lang="option.code"
        :selected="locale === option.code"
      >{{ option.label }}</option>
    </select>
  </label>
</template>
