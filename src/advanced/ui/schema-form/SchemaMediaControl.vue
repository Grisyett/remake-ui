<script setup lang="ts">
import { useId } from 'vue';
import { useUiLocale } from '../../locale';
import BaseButton from '../../../Button.vue';
import BaseTextField from '../../../fields/TextField.vue';
import { mediaPath } from './lib/schema-fields';
import type { SchemaFieldControlProps } from './lib/schema-control-props';
import { useFieldLock } from './lib/use-field-lock';

const props = defineProps<Pick<SchemaFieldControlProps,
  'field' | 'value' | 'controlId' | 'invalid' | 'disabled' | 'required' | 'describedBy'
> & { pickerError: string; canPick: boolean }>();
const emit = defineEmits<{ updatePath: [path: string]; pick: [] }>();
const { t } = useUiLocale();
const errorId = useId();
const locked = useFieldLock(props);
</script>

<template>
  <span class="schema-control__media">
    <BaseTextField
      :id="controlId"
      class="schema-control__grow"
      :model-value="mediaPath(value)"
      :placeholder="field.placeholder"
      :maxlength="field.maxLength"
      :invalid="invalid || Boolean(pickerError)"
      :aria-describedby="pickerError ? [describedBy, errorId].filter(Boolean).join(' ') : describedBy"
      :aria-required="required || undefined"
      :disabled="locked"
      @update:model-value="emit('updatePath', $event)"
    />
    <BaseButton
      v-if="canPick"
      :disabled="locked"
      @click="emit('pick')"
    >
      {{ mediaPath(value) ? t('schemaForm.changeMedia') : t('schemaForm.browseMedia') }}
    </BaseButton>
    <span
      v-if="pickerError"
      :id="errorId"
      class="schema-control__error"
      role="alert"
    >{{ pickerError }}</span>
  </span>
</template>
