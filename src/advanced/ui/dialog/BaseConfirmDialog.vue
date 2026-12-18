<script setup lang="ts">
import { useUiLocale } from '../../locale';
import BaseButton from '../../../Button.vue';
import BaseDialog from './BaseDialog.vue';

withDefaults(
  defineProps<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    busy?: boolean;
  }>(),
  { danger: false, busy: false },
);

const emit = defineEmits<{ confirm: [] }>();
const open = defineModel<boolean>('open', { default: false });
const { t } = useUiLocale();
</script>

<template>
  <BaseDialog
    v-model:open="open"
    :title="title"
    :width="420"
  >
    <p class="base-confirm-dialog__message">
      {{ message }}
    </p>
    <div
      v-if="$slots.default"
      class="base-confirm-dialog__extra"
    >
      <slot />
    </div>
    <template #footer>
      <BaseButton
        :variant="danger ? 'danger' : 'primary'"
        :disabled="busy"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </BaseButton>
      <BaseButton @click="open = false">
        {{ t('common.cancel') }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>
