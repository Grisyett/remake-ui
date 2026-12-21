<script setup lang="ts">
import { ConnectionStatus } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const states = { online: 'Connected', busy: 'Connecting', offline: 'Disconnected', error: 'Connection error' };
</script>

<template>
  <div style="display:flex; flex-wrap:wrap; gap:var(--space-5)">
    <ConnectionStatus v-for="(label, tone) in states" :key="tone" :tone="tone"
      :label="localizedText({ i18key: 'workspace.' + tone, default: label })" />
  </div>
</template>
