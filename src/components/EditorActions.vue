<script setup lang="ts">
import IconButton from '../advanced/ui/button/BaseIconButton.vue';
import IconCheck from '../../packages/icons/icons/IconCheck.vue';
import IconGitMerge from '../../packages/icons/icons/IconGitMerge.vue';
import IconTrash from '../../packages/icons/icons/IconTrash.vue';
import IconUndo from '../../packages/icons/icons/IconUndo.vue';

defineProps<{
  busy: boolean;
  changed: boolean;
  isNew: boolean;
  canSave: boolean;
  saveBlocked: boolean;
  compareBlocked?: boolean;
  labels: { compare: string; discard: string; save: string; delete: string };
}>();
const emit = defineEmits<{ compare: []; discard: []; save: []; delete: [] }>();
</script>

<template>
  <IconButton :label="labels.compare" variant="default" size="sm" :disabled="busy || compareBlocked"
    @click="emit('compare')"><IconGitMerge /></IconButton>
  <slot />
  <span class="record-editor-actions__divider" aria-hidden="true" />
  <IconButton :label="labels.discard" variant="default" size="sm" :disabled="!changed || isNew || busy"
    @click="emit('discard')"><IconUndo /></IconButton>
  <IconButton :label="labels.save" variant="primary" size="sm" :disabled="!canSave || busy || saveBlocked"
    @click="emit('save')"><IconCheck /></IconButton>
  <IconButton v-if="!isNew" :label="labels.delete" variant="danger" size="sm" :disabled="busy || saveBlocked"
    @click="emit('delete')"><IconTrash /></IconButton>
</template>
