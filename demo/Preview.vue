<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, useId } from 'vue';
import { Button } from '../src';
import { sessionRecoveryKey } from '@/shared/api/session-recovery.ts';
import { menuContextKey } from '@/shared/ui/menu/menu-types.ts';
import { vTooltip } from '@/shared/ui/tooltip/v-tooltip.ts';
import BaseFormRow from '@catalog-ui/form/BaseFormRow.vue';
import BaseTextField from '@catalog-ui/text-field/BaseTextField.vue';
import BaseSwitch from '@catalog-ui/switch/BaseSwitch.vue';
import IconCheck from '@catalog-ui/icon/icons/IconCheck.vue';
import IconClose from '@catalog-ui/icon/icons/IconClose.vue';
import IconFolder from '@catalog-ui/icon/icons/IconFolder.vue';
import IconInfo from '@catalog-ui/icon/icons/IconInfo.vue';
import IconWarning from '@catalog-ui/icon/icons/IconWarning.vue';
import { fixtures, initialModels } from './examples/fixtures';
import LayoutPreview from './examples/LayoutPreview.vue';
import JsonPreview from './examples/JsonPreview.vue';
import SchemaPreview from './examples/SchemaPreview.vue';
import LibraryPreview from './examples/LibraryPreview.vue';
import { libraryExamples } from './libraryExamples';
import type { CatalogEntry } from './catalog';
import type { PropValue } from './previewProps';

const props = withDefaults(defineProps<{ entry: CatalogEntry; detail?: boolean; overrides?: Record<string, PropValue> }>(), { overrides: () => ({}) });
const model = ref(initialModels[props.entry.id]);
const open = ref(false);
const anchor = shallowRef<HTMLElement | null>(null);
const tone = computed(() => String(props.overrides.tone ?? (props.entry.id === 'BaseNotification' ? 'ok' : 'info')) as 'info' | 'ok' | 'warning' | 'error');
const radioName = `gallery-radio-${useId()}`;
const clicks = ref(0);
const hasItem = ref(false);
const notificationVisible = ref(true);
const notificationDetails = ref(false);
const statusDetails = ref(false);
const projectName = ref('Remake');
const team = ref('Diseño');
const settingEnabled = ref(true);
const sampleSearch = ref('');
const savedProject = ref(false);
const sampleSection = ref('projects');
const sampleNames = ['Proyecto Norte', 'Estudio Sur', 'Colección Azul'];
const filteredNames = computed(() => sampleNames.filter(name => name.toLocaleLowerCase('es').includes(sampleSearch.value.trim().toLocaleLowerCase('es'))));
const sampleNavigation = [{ id: 'projects', label: 'Proyectos', count: 8 }, { id: 'shared', label: 'Compartidos', count: 3 }, { id: 'archive', label: 'Archivo', count: 1 }];
const feedback = computed(() => ({
  info: { title: 'Información disponible', message: 'Tu espacio está listo para empezar.', details: 'Puedes crear tu primer proyecto desde la pantalla de inicio.', icon: IconInfo },
  ok: { title: 'Proyecto guardado', message: 'Los cambios ya están disponibles.', details: 'El proyecto está disponible en tu espacio de trabajo.', icon: IconCheck },
  warning: { title: 'Revisa tu proyecto', message: 'Hay detalles pendientes antes de continuar.', details: 'Elige un nombre para el proyecto antes de publicarlo.', icon: IconWarning },
  error: { title: 'No se pudo guardar', message: 'Comprueba tu conexión e inténtalo de nuevo.', details: 'Los cambios siguen en este dispositivo. Vuelve a intentar guardarlos cuando recuperes la conexión.', icon: IconClose },
})[tone.value]);
const start = ref('2026-05-01');
const end = ref('2026-05-31');
const recoveryState = ref<'ok' | 'unavailable'>('ok');
const busy = ref(false);
provide(sessionRecoveryKey, {
  state: recoveryState, busy, pairUrl: '#', report: () => {}, retryNow: async () => {}, dispose: () => {},
});
provide(menuContextKey, {
  rootId: `preview-menu-${props.entry.id}`,
  select: () => { open.value = false; },
  closeAll: () => { open.value = false; },
  navigate: () => {},
});

const overlay = computed(() => ['BaseDialog', 'BaseConfirmDialog', 'BaseImportDialog', 'BaseFloatingPanel', 'SessionRecoveryDialog', 'BaseMenu', 'MenuList'].includes(props.entry.id));
const childVisible = computed(() => !['SessionRecoveryDialog', 'MenuList'].includes(props.entry.id) || open.value);
const bindings = computed(() => {
  const result: Record<string, unknown> = { ...(fixtures[props.entry.id] ?? {}) };
  if (Object.hasOwn(initialModels, props.entry.id)) {
    result.modelValue = model.value;
    result['onUpdate:modelValue'] = (value: unknown) => { model.value = value; };
  }
  if (['BaseDialog', 'BaseConfirmDialog', 'BaseImportDialog', 'BaseFloatingPanel', 'BaseMenu'].includes(props.entry.id)) {
    result.open = open.value;
    result['onUpdate:open'] = (value: boolean) => { open.value = value; };
  }
  if (['BaseMenu', 'MenuList'].includes(props.entry.id)) result.anchor = anchor.value;
  if (props.entry.id === 'BaseDateRange') {
    Object.assign(result, { start: start.value, end: end.value, 'onUpdate:start': (value: string) => { start.value = value; }, 'onUpdate:end': (value: string) => { end.value = value; } });
    delete result.modelValue;
    delete result['onUpdate:modelValue'];
  }
  const labels: Record<string, string> = { BaseTextField: 'Nombre', BasePasswordField: 'Contraseña', BaseTextArea: 'Descripción', BaseComboBox: 'Opciones', BaseSearchSelect: 'Buscar opción', BaseDateField: 'Fecha', BaseSlider: 'Valor', BaseSpinBox: 'Cantidad', BaseColorField: 'Color', BaseSegmented: 'Vista' };
  if (labels[props.entry.id]) result['aria-label'] = labels[props.entry.id];
  if (props.entry.category === 'icons') result.size = props.detail ? 52 : 28;
  Object.assign(result, props.overrides);
  return result;
});

function show() {
  if (props.entry.id === 'SessionRecoveryDialog') {
    recoveryState.value = open.value ? 'ok' : 'unavailable';
  }
  open.value = !open.value;
}

function safeAction(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (['BaseFileDrop', 'BaseFileUpload', 'BaseImportDialog'].includes(props.entry.id)
      && target.closest('button, input[type=file]')
      && !target.closest('.preview__trigger')
      && (target.closest('[data-preview]')?.getAttribute('data-preview') === props.entry.id
        || (props.entry.id === 'BaseImportDialog' && target.closest('.base-import-dialog')))) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  if (props.entry.id === 'SessionRecoveryDialog' && target.closest('dialog')?.querySelector('.session-recovery__message')
      && target.closest('button')?.textContent?.toLocaleLowerCase('es').includes('emparejar')) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
const guarded = ['BaseFileDrop', 'BaseFileUpload', 'BaseImportDialog', 'SessionRecoveryDialog'].includes(props.entry.id);
onMounted(() => { if (guarded) document.addEventListener('click', safeAction, true); });
onBeforeUnmount(() => { if (guarded) document.removeEventListener('click', safeAction, true); });
</script>

<template>
  <div class="preview" :class="{ 'preview--icon': entry.category === 'icons', 'preview--detail': detail }" :data-preview="entry.id">
    <LibraryPreview v-if="Object.hasOwn(libraryExamples, entry.id)" :entry="entry" :overrides="overrides" />
    <template v-else-if="entry.id === 'Card'">
      <component :is="entry.component" class="preview-project" v-bind="overrides">
        <template #header><strong>Proyecto Norte</strong></template>
        <p>Un espacio para organizar tus ideas.</p>
        <template #footer><Button size="sm" @click="savedProject = !savedProject">{{ savedProject ? 'Guardado' : 'Guardar proyecto' }}</Button></template>
      </component>
    </template>
    <template v-else-if="entry.id === 'SearchInput'">
      <div class="preview-search">
        <component :is="entry.component" v-model="sampleSearch" label="Buscar proyectos" clear-label="Borrar búsqueda" placeholder="Buscar proyectos" v-bind="overrides" />
        <ul v-if="filteredNames.length"><li v-for="name in filteredNames" :key="name">{{ name }}</li></ul><p v-else>Sin resultados</p>
      </div>
    </template>
    <template v-else-if="entry.id === 'NavigationList'">
      <div class="preview-navigation"><component :is="entry.component" v-model="sampleSection" :items="sampleNavigation" label="Secciones de ejemplo" /><p>Sección: {{ sampleNavigation.find(item => item.id === sampleSection)?.label }}</p></div>
    </template>
    <template v-else-if="entry.id === 'BaseButton'">
      <Button variant="primary" v-bind="overrides" @click="clicks++">Crear proyecto</Button>
      <span class="preview__hint">{{ clicks }} {{ clicks === 1 ? 'clic' : 'clics' }}</span>
    </template>
    <template v-else-if="entry.id === 'BaseAlert'">
      <div class="preview__alert-shell" :class="[`preview__alert-shell--${tone}`, { 'preview__alert-shell--compact': overrides.compact }]">
        <span class="preview__alert-icon" aria-hidden="true"><component :is="feedback.icon" /></span>
        <component :is="entry.component" :tone="tone" :title="feedback.title" :compact="Boolean(overrides.compact)">{{ feedback.message }}</component>
      </div>
    </template>
    <template v-else-if="entry.id === 'BaseNotification'">
      <component v-if="notificationVisible" :is="entry.component" :tone="tone" :title="feedback.title" :message="feedback.message" :action-label="notificationDetails ? 'Ocultar detalles' : 'Ver detalles'" dismiss-label="Cerrar" @dismiss="notificationVisible = false; notificationDetails = false" @action="notificationDetails = !notificationDetails" />
      <Button v-else @click="notificationVisible = true">Mostrar notificación</Button>
      <p v-if="notificationVisible && notificationDetails" class="preview__details">{{ feedback.details }}</p>
    </template>
    <template v-else-if="entry.id === 'BaseEmptyState'">
      <component v-if="!hasItem" :is="entry.component" title="Aún no hay proyectos" description="Todo comienza con una idea." v-bind="overrides">
        <template #icon><IconFolder :size="28" /></template>
        <Button size="sm" @click="hasItem = true">Añadir proyecto</Button>
      </component>
      <div v-else class="preview__created">✓ &nbsp; Mi primer proyecto <Button size="sm" @click="hasItem = false">Reiniciar</Button></div>
    </template>
    <template v-else-if="entry.id === 'v-tooltip'">
      <Button v-tooltip="'Un detalle útil en el momento justo'">Pasa el cursor aquí</Button>
    </template>
    <LayoutPreview v-else-if="['BaseSplitter', 'EditorDocumentBar', 'EditorHistoryControls', 'EditorWorkspace', 'MasterDetailLayout'].includes(entry.id)" :entry="entry" />
    <JsonPreview v-else-if="['BaseJsonEditor', 'BaseJsonView', 'BaseJsonDiff', 'JsonTreeView', 'JsonDiffRows'].includes(entry.id)" :entry="entry" :overrides="overrides" />
    <SchemaPreview v-else-if="['BaseSchemaForm', 'SchemaFieldRows', 'SchemaFieldControl', 'SchemaOptionControl', 'SchemaMediaControl', 'SchemaTextControl'].includes(entry.id)" :entry="entry" :detail="detail" :overrides="overrides" />
    <div v-else-if="entry.id === 'BaseRadio'" class="preview__radio" role="radiogroup" aria-label="Opciones">
      <component :is="entry.component" v-model="model" :name="radioName" value="uno" :disabled="Boolean(overrides.disabled)">Primera opción</component>
      <component :is="entry.component" v-model="model" :name="radioName" value="dos" :disabled="Boolean(overrides.disabled)">Segunda opción</component>
    </div>
    <div v-else-if="entry.id === 'BaseFormRow'" class="base-form-grid">
      <component :is="entry.component" v-bind="bindings"><BaseTextField v-model="projectName" /></component>
    </div>
    <BaseFormRow v-else-if="entry.id === 'BaseTagsInput'" label="Etiquetas" stacked><component :is="entry.component" v-bind="bindings" /></BaseFormRow>
    <template v-else-if="entry.id === 'BaseStatusAction'">
      <component :is="entry.component" v-bind="bindings" @click="statusDetails = !statusDetails" />
      <p v-if="statusDetails" class="preview__details">La conexión está activa y lista para usar.</p>
    </template>
    <template v-else>
      <button v-if="overlay" ref="anchor" class="preview__trigger" type="button" @click="show">
        {{ open ? 'Cerrar muestra' : 'Abrir muestra' }} <span aria-hidden="true">↗</span>
      </button>
      <component v-if="entry.component && childVisible" :is="entry.component" v-bind="bindings">
        <template v-if="entry.id === 'BaseIcon'" #default><path d="M3 8h10M8 3v10" /></template>
        <template v-else-if="entry.id === 'BaseList'" #default="{ item }">{{ item.name }}</template>
        <template v-else-if="entry.id === 'BaseIconButton'" #default>＋</template>
        <template v-else-if="entry.id === 'BaseContextMenu'" #default><span class="preview__context" tabindex="0">Clic derecho para abrir el menú</span></template>
        <template v-else-if="entry.id === 'BaseFormGrid'" #default><BaseFormRow label="Nombre"><BaseTextField v-model="projectName" /></BaseFormRow><BaseFormRow label="Equipo"><BaseTextField v-model="team" /></BaseFormRow></template>
        <template v-else-if="entry.id === 'SettingsRow'" #default><BaseSwitch v-model="settingEnabled" :aria-label="String(bindings.label)" /></template>
        <template v-else-if="entry.id === 'BaseToolbar'" #default><button type="button">Editar</button><button type="button">Compartir</button></template>
        <template v-else-if="entry.id === 'BaseDialog'" #default><p>Una superficie para una decisión importante.</p></template>
        <template v-else-if="['BasePanel', 'BaseSection', 'BaseGroupBox', 'SettingsDisclosure'].includes(entry.id)" #default><p>Un espacio para el contenido de tu proyecto.</p></template>
        <template v-else-if="entry.id === 'BaseCheckbox'" #default>Recordar selección</template>
        <template v-else-if="entry.id === 'BaseSwitch'" #default>Activar opción</template>
        <template v-else-if="entry.id === 'CollectionToolbar'" #default><Button size="sm">Añadir</Button></template>
        <template v-if="entry.id === 'BaseDialog'" #footer><Button @click="open = false">Aceptar</Button></template>
      </component>
    </template>
  </div>
</template>
