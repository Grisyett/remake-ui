<script setup lang="ts">
import { computed } from 'vue';
import { useUiLocale } from '../../locale';
import { clipJsonText, jsonLimit } from '../json/json-limits';
import { fieldPreview, reviewFields, type ChangeReviewItem, type ChangeReviewLayout } from './review';

const props = defineProps<{
  item: ChangeReviewItem;
  layout: ChangeReviewLayout;
  showUnchanged: boolean;
  maxHeight: string | number;
  maxLines: number;
  maxChars: number;
}>();

const { t } = useUiLocale();
const fields = computed(() => reviewFields(props.item.before, props.item.after, props.maxLines, props.showUnchanged));
const result = computed(() => {
  let remaining = jsonLimit(props.maxChars, 200_000);
  let truncated = fields.value.truncated;
  const rows = [];
  function preview(value: unknown) {
    if (value === undefined) return t('changeReview.missing');
    const shown = fieldPreview(value, Math.min(remaining, 512));
    remaining -= shown.text.length;
    if (shown.truncated) truncated = true;
    return shown.text;
  }
  for (const field of fields.value.fields) {
    if (remaining <= 0) { truncated = true; break; }
    const label = clipJsonText(field.key, remaining);
    remaining -= label.length;
    if (label !== field.key) truncated = true;
    rows.push({ key: field.key, label, status: field.status, before: preview(field.before), after: preview(field.after) });
  }
  return { rows, truncated };
});
</script>

<template>
  <div
    v-if="result.rows.length"
    class="change-review__fields"
    :class="{ 'change-review__fields--split': layout === 'side-by-side' }"
    :style="{ maxHeight: typeof maxHeight === 'number' ? maxHeight + 'px' : maxHeight }"
    role="region"
    :aria-label="t('changeReview.elements')"
    tabindex="0"
  >
    <div v-if="layout === 'side-by-side'" class="change-review__columns" aria-hidden="true">
      <span>{{ t('jsonView.before') }}</span>
      <span>{{ t('jsonView.after') }}</span>
    </div>
    <div v-for="field in result.rows" :key="field.key" class="change-review__field">
      <span class="change-review__key">{{ field.label || t('changeReview.root') }}</span>
      <span class="change-review__values">
        <span :class="{ 'change-review__old': field.status === 'modified' || field.status === 'deleted' }">
          <span class="change-review__sr">{{ t('jsonView.before') }} </span>{{ field.before }}
        </span>
        <span v-if="layout === 'unified'" class="change-review__arrow" aria-hidden="true">→</span>
        <span :class="{ 'change-review__new': field.status === 'modified' || field.status === 'added' }">
          <span class="change-review__sr">{{ t('jsonView.after') }} </span>{{ field.after }}
        </span>
      </span>
    </div>
  </div>
  <p v-if="result.truncated || !result.rows.length" class="change-review__notice" role="status">
    {{ t(result.truncated ? 'changeReview.fieldLimit' : 'jsonView.noChanges') }}
  </p>
</template>
