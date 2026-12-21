<script setup lang="ts">
import { computed, ref, type Component } from 'vue';
import { ConnectionStatus, ProfileHeader, EventCard, TaskProgress, Alert, Avatar, Badge, Button, Card, Checkbox, CopyButton, EmptyState, Kbd, Landscape, Progress, SearchInput, Separator, Skeleton, Slider, Spinner, Switch, TextArea, TextField } from '../../src';
import { resolveBlock, type Block } from '../builder';

const props = defineProps<{ block: Block }>();
const resolved = computed(() => resolveBlock(props.block));
const components: Record<string, Component> = { ConnectionStatus, ProfileHeader, EventCard, TaskProgress, Alert, Avatar, Badge, Button, Card, Checkbox, CopyButton, EmptyState, Kbd, Landscape, Progress, SearchInput, Separator, Skeleton, Slider, Spinner, Switch, TextArea, TextField };
const value = ref('');
const checked = ref(false);
const amount = ref(50);
</script>

<template>
  <h2 v-if="block.id === 'Heading'" class="artboard-heading">{{ resolved.props.text }}</h2>
  <p v-else-if="block.id === 'Text'" class="artboard-text">{{ resolved.props.text }}</p>
  <SearchInput v-else-if="block.id === 'SearchInput'" v-model="value" :label="String(resolved.props.label)" :clear-label="String(resolved.props.clearLabel)" :placeholder="String(resolved.props.placeholder)" :disabled="Boolean(resolved.props.disabled)" />
  <component :is="components[resolved.component]" v-else-if="block.id === 'BaseTextField' || block.id === 'BaseTextArea'" v-model="value" v-bind="resolved.props" />
  <component :is="components[resolved.component]" v-else-if="block.id === 'BaseSwitch' || block.id === 'BaseCheckbox'" v-model="checked" v-bind="resolved.props">{{ resolved.content }}</component>
  <Slider v-else-if="block.id === 'BaseSlider'" v-model="amount" v-bind="resolved.props" />
  <component :is="components[resolved.component]" v-else v-bind="resolved.props">
    <template v-if="block.id === 'Card'" #header>{{ resolved.caption }}</template>
    <template v-if="resolved.content !== undefined" #default>{{ resolved.content }}</template>
  </component>
</template>
