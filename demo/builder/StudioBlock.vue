<script setup lang="ts">
import { computed, ref, type Component } from 'vue';
import { Alert, Avatar, Badge, Button, Card, CopyButton, EmptyState, Kbd, Landscape, Progress, SearchInput, Separator, Skeleton, Spinner } from '../../src';
import { resolveBlock, type Block } from '../builder';

const props = defineProps<{ block: Block }>();
const resolved = computed(() => resolveBlock(props.block));
const components: Record<string, Component> = { Alert, Avatar, Badge, Button, Card, CopyButton, EmptyState, Kbd, Landscape, Progress, SearchInput, Separator, Skeleton, Spinner };
const value = ref('');
</script>

<template>
  <h2 v-if="block.id === 'Heading'" class="artboard-heading">{{ resolved.props.text }}</h2>
  <p v-else-if="block.id === 'Text'" class="artboard-text">{{ resolved.props.text }}</p>
  <SearchInput v-else-if="block.id === 'SearchInput'" v-model="value" :label="String(resolved.props.label)" :clear-label="String(resolved.props.clearLabel)" :placeholder="String(resolved.props.placeholder)" :disabled="Boolean(resolved.props.disabled)" />
  <component :is="components[resolved.component]" v-else v-bind="resolved.props">
    <template v-if="block.id === 'Card'" #header>{{ resolved.caption }}</template>
    <template v-if="resolved.content !== undefined" #default>{{ resolved.content }}</template>
  </component>
</template>
