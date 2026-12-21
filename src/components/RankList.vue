<script setup lang="ts" generic="T extends { key: string; rank: number; label: string; title?: string; score?: string | number }">
import Button from '../Button.vue';
import EmptyState from '../EmptyState.vue';

withDefaults(defineProps<{
  entries: readonly T[];
  caption?: string;
  empty: string;
  /** Additional CSS class prefix for the root and row. */
  prefix?: string;
  /** Optional compatibility classes for existing host styles or selectors. */
  classPrefix?: string;
}>(), { caption: '', prefix: '', classPrefix: '' });

const emit = defineEmits<{ select: [entry: T] }>();
defineSlots<{ avatar?: (props: { entry: T }) => unknown }>();
</script>

<template>
  <div class="rm-rank-list" :class="[classPrefix, prefix]">
    <p v-if="caption && entries.length" class="rm-rank-list__caption" :class="classPrefix && `${classPrefix}__caption`">
      {{ caption }}
    </p>
    <ol v-if="entries.length" class="rm-rank-list__list" :class="classPrefix && `${classPrefix}__list`">
      <li v-for="entry in entries" :key="entry.key">
        <Button class="rm-rank-list__row" :class="[
          classPrefix && `${classPrefix}__row`, prefix && `${prefix}__row`, { 'rm-rank-list__row--avatar': $slots.avatar },
        ]" variant="ghost" :title="entry.title ?? entry.label" @click="emit('select', entry)">
          <span class="rm-rank-list__rank" :class="[
            classPrefix && `${classPrefix}__rank`, entry.rank <= 3 && `rm-rank-list__rank--${entry.rank}`,
            classPrefix && entry.rank <= 3 && `${classPrefix}__rank--${entry.rank}`,
          ]">{{ entry.rank }}</span>
          <slot name="avatar" :entry="entry" />
          <span class="rm-rank-list__name" :class="classPrefix && `${classPrefix}__name`">{{ entry.label }}</span>
          <span v-if="entry.score !== undefined" class="rm-rank-list__score" :class="classPrefix && `${classPrefix}__score`">
            {{ entry.score }}
          </span>
        </Button>
      </li>
    </ol>
    <EmptyState v-else class="base-empty-state--inline rm-rank-list__empty"
      :class="classPrefix && `${classPrefix}__empty`" role="none" :title="empty" />
  </div>
</template>
