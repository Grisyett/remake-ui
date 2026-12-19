<script setup lang="ts">
import { computed, useId } from 'vue';
import BaseButton from '../../../Button.vue';
import { useUiLocale } from '../../locale';
import BaseDialog from '../dialog/BaseDialog.vue';
import type { SessionRecoveryState } from './feedback-types';

const props = withDefaults(defineProps<{
  state?: SessionRecoveryState;
  busy?: boolean;
  title?: string;
  message?: string;
  retryLabel?: string;
  pairLabel?: string;
}>(), { state: 'unavailable' });

// Session state, authentication and navigation belong to the host application.
const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{ retry: []; pair: [] }>();
const { t } = useUiLocale();
const descriptionId = useId();
const expired = computed(() => props.state === 'expired');
</script>

<template>
  <BaseDialog
    v-model:open="open"
    class="rm-session-recovery"
    :title="title ?? t(expired ? 'sessionRecoveryDialog.expiredTitle' : 'sessionRecoveryDialog.unavailableTitle')"
    :aria-describedby="open ? descriptionId : undefined"
    :width="440"
  >
    <p :id="descriptionId" class="rm-session-recovery__message">
      {{ message ?? t(expired ? 'sessionRecoveryDialog.expiredMessage' : 'sessionRecoveryDialog.unavailableMessage') }}
    </p>
    <p v-if="busy" class="rm-session-recovery__hint" role="status">
      {{ t('sessionRecoveryDialog.reconnecting') }}
    </p>
    <template #footer>
      <BaseButton :variant="expired ? 'primary' : 'default'" :disabled="busy" @click="emit('pair')">
        {{ pairLabel ?? t('sessionRecoveryDialog.pair') }}
      </BaseButton>
      <BaseButton :variant="expired ? 'default' : 'primary'" :disabled="busy" @click="emit('retry')">
        {{ retryLabel ?? t('sessionRecoveryDialog.retry') }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>
