export const sampleItems = [
  { id: 'edit', label: 'Editar' },
  { id: 'share', label: 'Compartir' },
  { id: 'archive', label: 'Archivar', disabled: true },
];
export const sampleTree = [
  { id: 'project', label: 'Proyecto', children: [{ id: 'design', label: 'Diseño' }, { id: 'notes', label: 'Notas' }] },
  { id: 'shared', label: 'Compartido' },
];
export const sampleColumns = [{ key: 'name', label: 'Proyecto' }, { key: 'files', label: 'Archivos' }];
export const sampleRows = [{ name: 'Norte', files: 12 }, { name: 'Sur', files: 5 }, { name: 'Azul', files: 8 }];
export const samplePeople = [{ name: 'Ana García' }, { name: 'Luis Sol' }, { name: 'María Ruiz' }, { name: 'Eva Cruz' }, { name: 'Pablo Gil' }];
export const sampleSwatches = ['#6d8cf0', '#7c3aed', '#eab308'];
export type LibraryExample = { label: string; category: string; attrs: string; content?: string; setup?: string; before?: string; after?: string; wide?: boolean };
const items = `const items = ${JSON.stringify(sampleItems)};\nconst selected = ref('');`;
const selected = '<p>{{ selected }}</p>';
export const libraryExamples: Record<string, LibraryExample> = {
  Popover: { label: 'Ventana emergente', category: 'overlays', attrs: 'label="Más información"', content: 'Aquí encontrarás detalles de tu proyecto.' },
  Dropdown: { label: 'Menú desplegable', category: 'navigation', attrs: 'label="Acciones" :items="items" @select="selected = $event"', setup: items, after: selected },
  Drawer: { label: 'Panel lateral', category: 'overlays', attrs: 'v-if="mounted" v-model="open" title="Detalles"', content: 'Información del proyecto.', setup: 'const open = ref(false);\nconst mounted = ref(false);', before: '<button type="button" @click="mounted = true; open = true">Abrir panel</button>' },
  ToastProvider: { label: 'Avisos temporales', category: 'feedback', attrs: '', content: '<template #default="{ notify }"><button type="button" @click="notify(\'Proyecto guardado\')">Mostrar aviso</button></template>' },
  FormField: { label: 'Campo de formulario', category: 'inputs', attrs: 'label="Nombre" hint="Puedes cambiarlo después." :error="value.trim() ? \'\' : \'Escribe un nombre.\'"', content: '<template #default="{ id, describedBy, invalid }"><input :id="id" v-model="value" :aria-describedby="describedBy" :aria-invalid="invalid" /></template>', setup: "const value = ref('Proyecto Norte');" },
  InputGroup: { label: 'Grupo de entrada', category: 'inputs', attrs: '', content: '<template #prefix>https://</template><input v-model="value" aria-label="Dirección" /><template #suffix>.com</template>', setup: "const value = ref('remake');" },
  PasswordInput: { label: 'Contraseña portable', category: 'inputs', attrs: 'v-model="value" label="Contraseña" placeholder="Contraseña"', setup: "const value = ref('');" },
  NumberInput: { label: 'Número portable', category: 'inputs', attrs: 'v-model="value" label="Cantidad" :min="0" :max="100" :step="1"', setup: 'const value = ref(4);' },
  Skeleton: { label: 'Carga de contenido', category: 'feedback', attrs: ':lines="3"' },
  Spinner: { label: 'Indicador de carga', category: 'feedback', attrs: 'label="Cargando"' },
  Progress: { label: 'Progreso', category: 'feedback', attrs: 'label="Progreso" :value="65" :max="100"' },
  Badge: { label: 'Insignia', category: 'feedback', attrs: 'tone="info"', content: 'Disponible' },
  Breadcrumb: { label: 'Ruta de navegación', category: 'navigation', attrs: ':items="items"', setup: "const items = [{ id: 'home', label: 'Inicio', href: '#inicio' }, { id: 'project', label: 'Proyecto', href: '#proyecto' }];" },
  Pagination: { label: 'Paginación', category: 'navigation', attrs: 'v-model="page" :pages="5"', setup: 'const page = ref(1);' },
  Accordion: { label: 'Acordeón', category: 'layout', attrs: ':items="items"', setup: "const items = [{ id: 'one', label: 'Detalles', content: 'Información del proyecto.' }, { id: 'two', label: 'Actividad', content: 'Últimos cambios.' }];" },
  Disclosure: { label: 'Desplegable', category: 'layout', attrs: 'title="Más información" initially-open', content: 'Un espacio para el contenido de tu proyecto.' },
  Landscape: { label: 'Paisaje', category: 'layout', attrs: 'palette="mountain" label="Montañas al amanecer"' },
  Separator: { label: 'Separador', category: 'layout', attrs: '' },
  CommandPalette: { label: 'Paleta de comandos', category: 'overlays', attrs: 'v-if="mounted" v-model="open" :items="items" label="Buscar acción" @select="selected = $event"', setup: `${items}\nconst open = ref(false);\nconst mounted = ref(false);`, before: '<button type="button" @click="mounted = true; open = true">Abrir comandos</button>', after: selected },
  ContextMenu: { label: 'Menú contextual portable', category: 'navigation', attrs: ':items="items" @select="selected = $event"', content: 'Acciones del proyecto', setup: items, after: selected },
  TreeView: { label: 'Árbol', category: 'navigation', attrs: ':items="items" @select="selected = $event"', setup: `const items = ${JSON.stringify(sampleTree)};\nconst selected = ref('');`, after: selected },
  Avatar: { label: 'Avatar', category: 'data', attrs: 'name="Ana García" :size="36"' },
  AvatarGroup: { label: 'Grupo de avatares', category: 'data', attrs: ':items="items" :limit="4"', setup: `const items = ${JSON.stringify(samplePeople)};` },
  Kbd: { label: 'Tecla', category: 'data', attrs: '', content: '⌘ K' },
  CopyButton: { label: 'Botón para copiar', category: 'actions', attrs: 'text="Proyecto Norte" label="Copiar"' },
  DataTable: { label: 'Tabla portable', category: 'data', attrs: ':columns="columns" :rows="rows"', setup: `const columns = ${JSON.stringify(sampleColumns)};\nconst rows = ${JSON.stringify(sampleRows)};`, wide: true },
  VirtualList: { label: 'Lista virtual', category: 'data', attrs: ':items="items" :height="160" :row-height="32"', setup: "const items = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), label: `Elemento ${i + 1}` }));", wide: true },
  PropertyGrid: { label: 'Cuadrícula de propiedades', category: 'data', attrs: 'v-model="properties"', setup: "const properties = ref({ nombre: 'Proyecto', archivos: 12, publicado: true });", wide: true },
  ColorPicker: { label: 'Selector de color portable', category: 'inputs', attrs: 'v-model="value" label="Color" :swatches="swatches"', setup: `const value = ref('#6d8cf0');\nconst swatches = ${JSON.stringify(sampleSwatches)};` },
};
