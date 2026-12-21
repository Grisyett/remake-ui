<script setup lang="ts">
import { ref } from 'vue';
import { ActivityFeed, Avatar, Button, EventCard } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'activityLab.' + key, default: fallback });
const records = ref([
  { id: 1, author: 'Ada', key: 'hello', fallback: 'Hello everyone!', tone: 'chat' as const },
  { id: 2, author: 'Lin', key: 'giftSent', fallback: 'Sent a gift', tone: 'gift' as const },
]);
let nextId = 3;
const selected = ref<number>();
function add() {
  records.value.push({ id: nextId++, author: 'Sam', key: 'welcome', fallback: 'Welcome to the stream!', tone: 'chat' });
}
function clear() { records.value = []; selected.value = undefined; }
</script>

<template>
  <div class="activity-demo">
    <div class="activity-demo__tools">
      <Button size="sm" @click="add">{{ text('addEvent', 'Add event') }}</Button>
      <Button size="sm" @click="clear">{{ text('clear', 'Clear feed') }}</Button>
    </div>
    <ActivityFeed :label="text('feed', 'Activity feed')" :empty="!records.length" :empty-label="text('empty', 'No activity yet')">
      <EventCard v-for="record in records" :key="record.id" :author="record.author"
        :text="text(record.key, record.fallback)" :tone="record.tone" :selected="selected === record.id"
        @select="selected = record.id" @open-author="selected = record.id">
        <template #avatar><Avatar :name="record.author" :size="22" colorful decorative /></template>
        <template v-if="record.tone === 'gift'" #accessory><span aria-hidden="true">🎁</span></template>
      </EventCard>
    </ActivityFeed>
  </div>
</template>

<style scoped>
.activity-demo { min-width: 0; max-width: 36rem; }
.activity-demo__tools { display: flex; flex-wrap: wrap; gap: var(--space-2); }
</style>
