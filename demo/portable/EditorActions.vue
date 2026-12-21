<script setup lang="ts">
import { computed, ref } from 'vue';
import { EditorActions, Button, Switch } from '@remakelive/ui';
import { IconPlay } from '@remakelive/ui/icons';
import { Panel, IconButton, useUiLocale } from '@remakelive/ui/advanced';

const { localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'records.' + key, default: fallback });
const labels = computed(() => ({
  compare: text('compare', 'Compare'), discard: text('discard', 'Discard'),
  save: text('save', 'Save'), delete: text('delete', 'Delete'),
}));
const changed = ref(false);
const isNew = ref(false);
const saveBlocked = ref(false);
const activity = ref<'' | 'compared' | 'saved' | 'discarded' | 'deleted' | 'run'>('');
const activityText = computed(() => ({
  '': '',
  compared: text('compared', 'Compared with saved record'),
  saved: text('saved', 'Changes saved'),
  discarded: text('discarded', 'Changes discarded'),
  deleted: text('deleted', 'Record deleted'),
  run: text('ran', 'Action executed'),
})[activity.value]);
function save() { changed.value = false; isNew.value = false; activity.value = 'saved'; }
function discard() { changed.value = false; activity.value = 'discarded'; }
function remove() { changed.value = false; isNew.value = true; activity.value = 'deleted'; }
</script>

<template>
  <Panel style="width:100%" :title="text('record', 'Automation record')"
    :subtitle="changed ? text('unsaved', 'Unsaved changes') : undefined">
    <template #actions>
      <EditorActions :labels="labels" :busy="false" :changed="changed" :is-new="isNew" :can-save="changed || isNew"
        :save-blocked="saveBlocked" :compare-blocked="isNew"
        @compare="activity = 'compared'" @discard="discard" @save="save" @delete="remove">
        <IconButton :label="text('run', 'Run')" size="sm" variant="default" @click="activity = 'run'"><IconPlay /></IconButton>
      </EditorActions>
    </template>
    <div style="display:grid; gap:var(--space-3); min-width:0">
      <Button @click="changed = true; activity = ''">{{ text('edit', 'Edit record') }}</Button>
      <Switch v-model="saveBlocked">{{ text('saveBlocked', 'Block saving') }}</Switch>
      <p role="status" style="margin:0; min-height:1.4em">{{ activityText }}</p>
    </div>
  </Panel>
</template>
