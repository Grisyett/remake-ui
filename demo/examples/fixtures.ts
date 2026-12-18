import { describeField } from '@/shared/ui/schema-form/lib/schema-fields.ts';
import IconGrid from '@/shared/ui/icon/icons/IconGrid.vue';
import IconRows from '@/shared/ui/icon/icons/IconRows.vue';

const options = [{ value: 'uno', label: 'Primera opción' }, { value: 'dos', label: 'Segunda opción' }];
const items = [{ id: 'one', label: 'Duplicar' }, { id: 'two', label: 'Compartir' }];
const field = describeField('name', { type: 'string', title: 'Nombre' }, undefined, undefined, value => String(value ?? ''));
const optionField = describeField('choice', { type: 'string', title: 'Opción', enum: ['uno', 'dos'] }, undefined, undefined, value => String(value ?? ''));
const mediaField = describeField('media', { type: 'string', title: 'Archivo' }, { kind: 'media' }, undefined, value => String(value ?? ''));
const schema = { type: 'object', properties: { name: { type: 'string', title: 'Nombre' }, enabled: { type: 'boolean', title: 'Activado' } } };
const rows = [{ id: 'uno', name: 'Proyecto Norte', status: 'Activo' }, { id: 'dos', name: 'Estudio Sur', status: 'Listo' }];

export const fixtures: Record<string, Record<string, unknown>> = {
  BaseIconButton: { label: 'Añadir', variant: 'default' },
  CollectionToolbar: { label: 'Elementos', count: '12' },
  BaseComboBox: { options },
  BaseDateField: { type: 'date' }, BaseDateRange: { fromLabel: 'Desde', toLabel: 'Hasta' },
  BaseDateText: { value: 1748784000 },
  BaseConfirmDialog: { title: 'Confirmar acción', message: '¿Quieres continuar con esta acción?', confirmLabel: 'Confirmar' },
  BaseDialog: { title: 'Un momento para decidir' },
  DialogRefreshBar: { label: 'Actualizado hace un momento' },
  BaseDisclosure: { title: 'Más información', initiallyOpen: true },
  BaseFileDrop: { title: 'Arrastra un archivo', hint: 'JSON, hasta 1 MB', browseLabel: 'Examinar', pasteLabel: 'Pegar', pasteBlockedLabel: 'Portapapeles no disponible', clipboardLabel: 'Portapapeles', unreadableLabel: 'Archivo no legible' },
  BaseFileUpload: { label: 'Seleccionar archivo', hint: 'PNG o JPG', accept: 'image/*', maxBytes: 1000000 },
  BaseFloatingPanel: { title: 'Panel flotante', moveLabel: 'Mover', closeLabel: 'Cerrar', minimizeLabel: 'Minimizar', restoreLabel: 'Restaurar', resetLabel: 'Restablecer', width: 420 },
  BaseFormRow: { label: 'Nombre', hint: 'Puedes cambiarlo después.', stacked: true },
  BaseGroupBox: { title: 'Preferencias', description: 'Ajusta tu espacio de trabajo.' },
  BaseIcon: { size: 28, label: 'Icono' },
  BaseImportDialog: { title: 'Importar elementos', tab: 'manual', tabs: [{ value: 'manual', label: 'Archivo' }] },
  BaseKeyValueEditor: { keyPlaceholder: 'Clave', valuePlaceholder: 'Valor' },
  BaseList: { items: rows, itemKey: (item: { id: string }) => item.id },
  BaseMarkdown: { source: '**Diseñado** para compartir ideas y crear juntos.' },
  MarkdownSpan: { span: { text: 'Una idea en negrita', bold: true } },
  BaseContextMenu: { items }, BaseMenu: { items }, MenuList: { items },
  BaseIconSelect: { options: [{ value: 'grid', label: 'Cuadrícula', icon: IconGrid }, { value: 'list', label: 'Lista', icon: IconRows }], label: 'Vista' },
  BaseMenuBar: { menus: [{ id: 'file', label: 'Archivo', items }] },
  BasePanel: { title: 'Panel de ejemplo', subtitle: 'Todo en un lugar' },
  BaseRadio: { value: 'uno' },
  BaseSchemaForm: { schema },
  SchemaFieldControl: { field, controlId: 'preview-field', value: 'Remake' },
  SchemaFieldRows: { fields: [field], values: { name: 'Remake' }, formId: 'preview', fieldErrors: {} },
  SchemaMediaControl: { field: mediaField, controlId: 'preview-media', value: '', pickerError: '', canPick: false },
  SchemaOptionControl: { field: optionField, controlId: 'preview-option', value: 'uno' },
  SchemaTextControl: { field, controlId: 'preview-text', text: 'Remake', variableItems: [], showVariables: false, variablesOpen: false },
  BaseSearchSelect: { options, placeholder: 'Buscar opción' },
  BaseSection: { title: 'Preferencias', description: 'Configura los detalles.' },
  BaseSegmented: { options }, SettingsDisclosure: { title: 'Opciones avanzadas', initiallyOpen: true },
  SettingsRow: { label: 'Notificaciones', description: 'Recibe novedades importantes.' },
  BaseSlider: { min: 0, max: 100 }, BaseSpinBox: { min: 0, max: 100 },
  BaseStatus: { label: 'Conectado', tone: 'success' },
  BaseStatusAction: { label: 'Conexión lista', actionLabel: 'Ver detalles', tone: 'info' },
  BaseTable: { columns: [{ key: 'name', label: 'Nombre', sortable: true }, { key: 'status', label: 'Estado' }], rows, rowKey: (row: { id: string }) => row.id, selectable: true },
  BaseTabs: { tabs: [{ value: 'uno', label: 'General' }, { value: 'dos', label: 'Actividad' }], label: 'Secciones' },
  BaseTagsInput: { placeholder: 'Añadir etiqueta' }, BaseTextArea: { rows: 3, placeholder: 'Escribe una nota…' },
  BaseTextField: { placeholder: 'Escribe aquí…' }, BasePasswordField: { placeholder: 'Contraseña' },
};

export const initialModels: Record<string, unknown> = {
  BaseCheckbox: true, BaseSwitch: true, BaseColorField: '#6886fc', BaseComboBox: 'uno',
  BaseDateField: '2026-05-18', BaseDateRange: undefined,
  BaseFileUpload: null, BaseIconSelect: 'grid',
  BaseKeyValueEditor: { idioma: 'español' }, BaseRadio: 'uno', BaseSchemaForm: { name: 'Remake', enabled: true },
  BaseSearchSelect: 'uno', BaseSegmented: 'uno', BaseSlider: 65, BaseSpinBox: 42,
  BaseTabs: 'uno', BaseTagsInput: ['diseño', 'vue'], BaseTextArea: 'Un espacio para tus ideas.',
  BaseTextField: 'Remake', BasePasswordField: 'ejemplo',
};
