<script setup lang="ts">
import { computed, provide, shallowReactive, watch } from 'vue';
import { useUiLocale } from '../../locale';
import type { JsonObject } from '../../types';
import { rendererKey, type RendererOptions } from './context';
import { isRendererSchema, rendererNodeKey, type SchemaNode } from './schema';
import RendererNode from './RendererNode.vue';

const props = defineProps<RendererOptions & { schema: SchemaNode | JsonObject }>();
const values = defineModel<JsonObject>({ required: true });
const emit = defineEmits<{
  action: [name: string, values: JsonObject];
  validityChange: [valid: boolean];
}>();
const { t } = useUiLocale();
const tree = computed(() => isRendererSchema(props.schema) ? props.schema : null);
const invalidForms = shallowReactive(new Set<string>());
const valid = computed(() => tree.value !== null && invalidForms.size === 0);
watch(valid, value => emit('validityChange', value), { immediate: true });

provide(rendererKey, {
  settings: props,
  get values() { return values.value; },
  get invalid() { return !valid.value; },
  update(next) {
    if (!props.disabled) values.value = next;
  },
  action(name) {
    if (valid.value && !props.disabled && !props.busyActions?.includes(name)) emit('action', name, values.value);
  },
  setInvalid(id, invalid) {
    if (invalid) invalidForms.add(id);
    else invalidForms.delete(id);
  },
});
</script>

<template>
  <div class="rm-schema-renderer">
    <RendererNode v-if="tree" :key="rendererNodeKey(tree)" :node="tree" :disabled="disabled" />
    <p v-else role="alert">{{ t('schemaRenderer.unsupported') }}</p>
  </div>
</template>
