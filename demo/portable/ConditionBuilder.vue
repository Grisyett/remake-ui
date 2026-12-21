<script setup lang="ts">
import { ref } from 'vue';
import { ConditionBuilder, type ConditionField, type ConditionMatchMode, type ConditionRule } from '@remakelive/ui/advanced';

const fields: ConditionField[] = [
  { value: 'title', label: 'Título', operators: ['contains', 'eq', 'in', 'isEmpty'] },
  { value: 'priority', label: 'Prioridad', kind: 'number', suggestions: ['1', '2', '3'] },
  { value: 'active', label: 'Activo', kind: 'boolean' },
  { value: 'team', label: 'Equipo', options: [
    { value: 'design', label: 'Diseño' },
    { value: 'dev', label: 'Desarrollo' },
  ] },
];
const mode = ref<ConditionMatchMode>('and');
const rules = ref<ConditionRule[]>([
  { field: 'title', operator: 'contains', value: 'Revisión' },
  { field: 'priority', operator: 'gte', value: '3' },
]);
</script>

<template>
  <ConditionBuilder v-model="rules" v-model:match-mode="mode" :fields="fields" searchable-fields />
</template>
