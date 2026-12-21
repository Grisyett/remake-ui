<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, Slider, Switch, TaskProgress } from '@remakelive/ui';
import { IconDownload } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'collections.' + key, default: fallback });
const progress = ref(54);
const unknown = ref(false);
const cancelled = ref(false);
const state = computed(() => cancelled.value ? 'cancelled' : !unknown.value && progress.value === 100 ? 'succeeded' : 'running');
const status = computed(() => {
  if (cancelled.value) return text('cancelled', 'Cancelled');
  if (state.value === 'succeeded') return text('installed', 'Installed');
  return unknown.value ? text('downloading', 'Downloading') : n(progress.value) + '%';
});
function toggle() {
  if (state.value === 'running') cancelled.value = true;
  else { cancelled.value = false; progress.value = 0; }
}
</script>

<template>
  <div style="width:100%; min-width:0; display:grid; grid-template-columns:minmax(0,1fr); gap:var(--space-4)">
    <TaskProgress label="Process Audio" :status="status" :value="unknown ? null : progress" :state="state">
      <template #icon><IconDownload /></template>
      <template #actions>
        <Button size="sm" @click="toggle">{{ state === 'running' ? text('cancel', 'Cancel') : text('restart', 'Restart') }}</Button>
      </template>
    </TaskProgress>
    <Slider v-model="progress" :aria-label="text('progress', 'Download progress')" :disabled="unknown || cancelled" />
    <Switch v-model="unknown" :disabled="cancelled">{{ text('unknown', 'Unknown download size') }}</Switch>
  </div>
</template>
