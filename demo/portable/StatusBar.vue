<script setup lang="ts">
import { ref } from 'vue';
import { StatusBar, ConnectionStatus, Button } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const connected = ref(false);
const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'workspace.' + key, default: fallback });
</script>

<template>
  <StatusBar style="width:100%;flex-wrap:wrap">
    <template #leading>
      <ConnectionStatus :tone="connected ? 'online' : 'offline'" :label="connected ? text('online', 'Connected') : text('offline', 'Disconnected')" />
    </template>
    <Button size="sm" variant="primary" @click="connected = !connected">
      {{ connected ? text('disconnect', 'Disconnect') : text('connect', 'Connect') }}
    </Button>
  </StatusBar>
</template>
