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
function languageName(code: string): string {
  if (props.names && Object.hasOwn(props.names, code)) return props.names[code];
  return isLocale(code) ? localeNames[code] : code;
}
const options = computed(() => [...new Set(props.locales)].map(code => ({ code, label: languageName(code) })));

function choose(code: string): void {
  if (code === locale.value) return;
  locale.value = code;
  emit('change', code);
}

function onChange(event: Event): void {
  const code = (event.currentTarget as HTMLSelectElement).value;
  if (props.locales.includes(code)) choose(code);
}
</script>

<template>
  <component
    v-if="variant === 'links'"
    :is="hrefFor ? 'nav' : 'div'"
    :role="hrefFor ? undefined : 'group'"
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
  </component>
  <label v-else class="rm-language-switcher">
    <span>{{ label ?? t('languageSwitcher.label') }}</span>
    <select :value="locale" :disabled="!options.length" @change="onChange">
      <option
        v-if="!locales.includes(locale)"
        :value="locale"
        :lang="locale"
        disabled selected
      >{{ languageName(locale) }}</option>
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
