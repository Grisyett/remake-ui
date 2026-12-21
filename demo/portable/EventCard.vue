<script setup lang="ts">
import { ref } from 'vue';
import { Avatar, Badge, EventCard } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'activityLab.' + key, default: fallback });
const selected = ref(false);
const open = ref(false);
</script>

<template>
  <div role="list" :aria-label="text('feed', 'Activity feed')">
    <EventCard author="Ada" :text="text('hello', 'Hello everyone!')" tone="chat" :selected="selected" time="12:04"
      :author-label="text('profile', 'Open profile')" :message-label="text('details', 'Inspect event')"
      @select="selected = !selected; open = false" @open-author="open = !open">
      <template #avatar><Avatar name="Ada" :size="22" colorful decorative /></template>
      <template #author-badges><Badge>{{ text('member', 'Member') }}</Badge></template>
    </EventCard>
  </div>
  <p role="status" v-if="open">{{ text('opened', 'Profile opened') }} · Ada</p>
  <p role="status" v-else-if="selected">{{ text('selected', 'Event selected') }}</p>
</template>
