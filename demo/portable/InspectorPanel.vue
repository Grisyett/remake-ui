<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button, InspectorPanel, ProfileHeader, PropertyGrid } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'activityLab.' + key, default: fallback });
const open = ref(true);
const tab = ref('viewers');
const tabs = computed(() => [
  { value: 'viewers', label: text('viewers', 'Viewers') },
  { value: 'event', label: text('event', 'Event') },
  { value: 'profile', label: text('viewerProfile', 'Profile') },
]);
</script>

<template>
  <InspectorPanel v-if="open" v-model="tab" :title="text('inspector', 'Inspector')"
    :tabs="tabs" :close-label="text('close', 'Close inspector')" @close="open = false">
    <template #default="{ value }">
      <p v-if="value === 'viewers'">{{ text('viewerCount', 'Three active viewers') }}</p>
      <PropertyGrid v-else-if="value === 'event'" readonly
        :model-value="{ profile: 'Ada', event: text('giftSent', 'Sent a gift') }"
        :labels="{ profile: text('viewerProfile', 'Profile'), event: text('event', 'Event') }" />
      <ProfileHeader v-else name="Ada" handle="@ada" :level="text('level', 'Level') + ' 5'" />
    </template>
  </InspectorPanel>
  <Button v-else @click="open = true">{{ text('openInspector', 'Open inspector') }}</Button>
</template>
