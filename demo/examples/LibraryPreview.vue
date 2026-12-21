<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { computed, ref } from 'vue';
import { Button } from '../../src';
import type { CatalogEntry } from '../catalog';
import type { PropValue } from '../previewProps';
import { sampleItems, sampleTree, sampleColumns, sampleRows, samplePeople, sampleSwatches } from '../libraryExamples';
const { t } = useI18n();
const props = defineProps<{ entry: CatalogEntry; overrides: Record<string, PropValue> }>();
const selected = ref('');
const mounted = ref(false);
const open = ref(false);
const value = ref('');
const number = ref(4);
const name = ref('Proyecto Norte');
const address = ref('remake');
const progress = ref(65);
const page = ref(1);
const color = ref('#6d8cf0');
const properties = ref<Record<string, string | number | boolean>>({ nombre: 'Proyecto', archivos: 12, publicado: true });
const links = [{ id: 'home', label: 'Inicio', href: '#componentes' }, { id: 'project', label: 'Proyecto', href: '#componentes' }];
const sections = [{ id: 'one', label: 'Detalles', content: 'Información del proyecto.' }, { id: 'two', label: 'Actividad', content: 'Últimos cambios.' }];
const manyItems = computed(() => props.entry.id === 'VirtualList' ? Array.from({ length: 1000 }, (_, index) => ({ id: String(index), label: `${t("props.eventLabel")} ${index + 1}` })) : []);
function show() { mounted.value = true; open.value = true; }
</script>
<template>
  <div class="library-preview">
    <component :is="entry.component" v-if="entry.id === 'Popover'" label="Más información" v-bind="overrides">Aquí encontrarás detalles de tu proyecto.</component>
    <template v-else-if="entry.id === 'Dropdown'"><component :is="entry.component" label="Acciones" :items="sampleItems" v-bind="overrides" @select="selected = $event" /><p v-if="selected">Selección: {{ selected }}</p></template>
    <template v-else-if="entry.id === 'Drawer'"><Button @click="show">Abrir panel</Button><component :is="entry.component" v-if="mounted" v-model="open" title="Detalles" v-bind="overrides">Información del proyecto.</component></template>
    <component :is="entry.component" v-else-if="entry.id === 'ToastProvider'" v-bind="overrides"><template #default="{ notify }"><Button @click="notify('Proyecto guardado')">Mostrar aviso</Button></template></component>
    <component :is="entry.component" v-else-if="entry.id === 'FormField'" label="Nombre" hint="Puedes cambiarlo después." :error="name.trim() ? '' : 'Escribe un nombre.'" v-bind="overrides"><template #default="{ id, describedBy, invalid }"><input :id="id" v-model="name" class="rm-input" :aria-describedby="describedBy" :aria-invalid="invalid" /></template></component>
    <component :is="entry.component" v-else-if="entry.id === 'InputGroup'"><template #prefix>https://</template><input v-model="address" class="rm-input" aria-label="Dirección" /><template #suffix>.com</template></component>
    <component :is="entry.component" v-else-if="entry.id === 'PasswordInput'" v-model="value" label="Contraseña" placeholder="Contraseña" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'NumberInput'" v-model="number" label="Cantidad" :min="0" :max="100" :step="1" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'Skeleton'" :lines="3" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'Spinner'" label="Cargando" v-bind="overrides" />
    <template v-else-if="entry.id === 'Progress'"><component :is="entry.component" label="Progreso" :value="progress" :max="100" v-bind="overrides" /><input v-model.number="progress" aria-label="Cambiar progreso" type="range" min="0" max="100" /></template>
    <component :is="entry.component" v-else-if="entry.id === 'Badge'" tone="info" v-bind="overrides">Disponible</component>
    <component :is="entry.component" v-else-if="entry.id === 'Breadcrumb'" :items="links" />
    <component :is="entry.component" v-else-if="entry.id === 'Pagination'" v-model="page" :pages="5" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'Accordion'" :items="sections" />
    <component :is="entry.component" v-else-if="entry.id === 'Disclosure'" class="library-disclosure" title="Más información" :initially-open="true" v-bind="overrides">Un espacio para el contenido de tu proyecto.</component>
    <component :is="entry.component" v-else-if="entry.id === 'Landscape'" v-bind="overrides" />
    <template v-else-if="entry.id === 'Separator'"><span>Antes</span><component :is="entry.component" v-bind="overrides" /><span>Después</span></template>
    <template v-else-if="entry.id === 'CommandPalette'"><Button @click="show">Abrir comandos</Button><component :is="entry.component" v-if="mounted" v-model="open" :items="sampleItems" label="Buscar acción" v-bind="overrides" @select="selected = $event" /><p v-if="selected">Selección: {{ selected }}</p></template>
    <template v-else-if="entry.id === 'ContextMenu'"><component :is="entry.component" :items="sampleItems" @select="selected = $event">Acciones del proyecto</component><p v-if="selected">Selección: {{ selected }}</p></template>
    <template v-else-if="entry.id === 'TreeView'"><component :is="entry.component" :items="sampleTree" @select="selected = $event" /><p v-if="selected">Selección: {{ selected }}</p></template>
    <component :is="entry.component" v-else-if="entry.id === 'Avatar'" name="Ana García" :size="36" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'AvatarGroup'" :items="samplePeople" :limit="4" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'Kbd'">⌘ K</component>
    <component :is="entry.component" v-else-if="entry.id === 'CopyButton'" text="Proyecto Norte" label="Copiar" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'DataTable'" :columns="sampleColumns" :rows="sampleRows" />
    <component :is="entry.component" v-else-if="entry.id === 'VirtualList'" :label="t('workspace.feed')" :items="manyItems" :height="160" :row-height="32" v-bind="overrides" />
    <component :is="entry.component" v-else-if="entry.id === 'PropertyGrid'" v-model="properties" />
    <component :is="entry.component" v-else-if="entry.id === 'ColorPicker'" v-model="color" label="Color" :swatches="sampleSwatches" v-bind="overrides" />
  </div>
</template>
