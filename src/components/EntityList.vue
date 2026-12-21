<script setup lang="ts">
import Button from '../Button.vue';
import EmptyState from '../EmptyState.vue';
import Panel from '../advanced/ui/panel/BasePanel.vue';

export interface EntityItem {
  id: string;
  title: string;
  subtitle: string;
}

defineProps<{
  title: string;
  createLabel: string;
  emptyLabel: string;
  items: readonly EntityItem[];
  selected: string | null;
}>();
const emit = defineEmits<{ select: [id: string]; create: [] }>();
</script>

<template>
  <Panel :title="title" flush>
    <template #actions>
      <Button size="sm" variant="primary" @click="emit('create')">{{ createLabel }}</Button>
    </template>
    <ul v-if="items.length" class="entity-list">
      <li v-for="item in items" :key="item.id">
        <Button variant="ghost" class="entity-list__item"
          :class="{ 'entity-list__item--active': item.id === selected }"
          :data-item="item.id" :aria-current="item.id === selected ? 'true' : undefined"
          @click="emit('select', item.id)">
          <strong>{{ item.title }}</strong>
          <span>{{ item.subtitle }}</span>
        </Button>
      </li>
    </ul>
    <EmptyState v-else class="base-empty-state--inline entity-list__empty" role="none" :title="emptyLabel" />
  </Panel>
</template>
