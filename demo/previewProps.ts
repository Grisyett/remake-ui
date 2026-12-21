export type PropValue = string | number | boolean;
export type Control = {
  key: string;
  label: string;
  kind: 'text' | 'boolean' | 'select' | 'number';
  defaultValue: PropValue;
  options?: readonly { value: string; label: string }[];
  min?: number;
  max?: number;
};

const text = (key: string, label: string, defaultValue: string): Control => ({ key, label, kind: 'text', defaultValue });
const toggle = (key: string, label: string, defaultValue = false): Control => ({ key, label, kind: 'boolean', defaultValue });
const number = (key: string, label: string, defaultValue: number, min: number, max: number): Control => ({ key, label, kind: 'number', defaultValue, min, max });
const choice = (key: string, label: string, defaultValue: string, options: readonly { value: string; label: string }[]): Control => ({ key, label, kind: 'select', defaultValue, options });
const disabled = () => toggle('disabled', 'props.disabled');
const size = () => choice('size', 'props.size', 'md', [{ value: 'sm', label: 'props.small' }, { value: 'md', label: 'props.medium' }]);
const placeholder = (value: string) => text('placeholder', 'props.placeholder', value);
const toneOptions = [{ value: 'info', label: 'props.info' }, { value: 'ok', label: 'props.ok' }, { value: 'warning', label: 'props.warning' }, { value: 'error', label: 'props.error' }];
const statusOptions = [{ value: 'neutral', label: 'props.neutral' }, { value: 'info', label: 'props.info' }, { value: 'success', label: 'props.success' }, { value: 'warning', label: 'props.warning' }, { value: 'error', label: 'props.error' }];
const title = (value: string) => text('title', 'props.title', value);
const description = (value: string) => text('description', 'props.description', value);
const fieldLabel = (value = 'Nombre') => text('fieldLabel', 'props.fieldLabel', value);
const schemaLayout = () => [disabled(), toggle('compact', 'props.compact'), toggle('switches', 'props.switches'), fieldLabel()];

const definitions: Record<string, () => Control[]> = {
  Popover: () => [text('label', 'props.label', 'Más información')],
  Dropdown: () => [text('label', 'props.label', 'Acciones')],
  Drawer: () => [title('Detalles'), choice('side', 'props.side', 'right', [{ value: 'left', label: 'props.left' }, { value: 'right', label: 'props.right' }])],
  ToastProvider: () => [number('duration', 'props.duration', 5000, 0, 30000)],
  FormField: () => [text('label', 'props.label', 'Nombre'), text('hint', 'props.hint', 'Puedes cambiarlo después.'), text('error', 'props.error', '')],
  PasswordInput: () => [text('label', 'props.label', 'Contraseña'), placeholder('Contraseña'), disabled()],
  NumberInput: () => [text('label', 'props.label', 'Cantidad'), number('min', 'props.min', 0, 0, 99), number('max', 'props.max', 100, 1, 1000), number('step', 'props.step', 1, 1, 10), disabled()],
  Skeleton: () => [number('lines', 'props.lines', 3, 1, 10)],
  Spinner: () => [text('label', 'props.label', 'Cargando')],
  ConnectionStatus: () => [text('label', 'props.label', 'TikTok LIVE'), choice('tone', 'props.tone', 'online', ['online', 'offline', 'busy', 'error'].map(value => ({ value, label: 'workspace.' + value })))],
  ProfileHeader: () => [text('name', 'props.name', 'SonicBoom'), text('handle', 'props.handle', '@sonicboom')],
  EventCard: () => [text('author', 'props.name', 'SonicBoom'), text('text', 'props.content', '🎁')],
  TaskProgress: () => [text('label', 'props.label', 'Process Audio'), number('value', 'props.value', 54, 0, 100), toggle('compact', 'props.compact')],
  Progress: () => [text('label', 'props.label', 'Progreso'), number('value', 'props.value', 65, 0, 100), number('max', 'props.max', 100, 1, 1000)],
  Badge: () => [choice('tone', 'props.tone', 'info', toneOptions)],
  Pagination: () => [number('pages', 'props.pages', 5, 1, 100)],
  Separator: () => [toggle('vertical', 'props.vertical')],
  CommandPalette: () => [text('label', 'props.label', 'Buscar acción')],
  Avatar: () => [text('name', 'props.name', 'Ana García'), number('size', 'props.size', 36, 16, 160), toggle('handle', 'props.handle'), toggle('colorful', 'props.colorful'), toggle('decorative', 'props.decorative')],
  AvatarGroup: () => [number('limit', 'props.limit', 4, 0, 10)],
  CopyButton: () => [text('text', 'props.content', 'Proyecto Norte'), text('label', 'props.label', 'Copiar')],
  VirtualList: () => [number('height', 'props.height', 160, 80, 400), number('rowHeight', 'props.rowHeight', 32, 24, 80), toggle('follow', 'props.follow'), toggle('paused', 'props.paused')],
  ColorPicker: () => [text('label', 'props.label', 'Color')],
  BaseButton: () => [choice('variant', 'props.variant', 'primary', [{ value: 'primary', label: 'props.primary' }, { value: 'default', label: 'props.normal' }, { value: 'danger', label: 'props.danger' }, { value: 'ghost', label: 'props.ghost' }]), size(), disabled(), toggle('block', 'props.block')],
  BaseAlert: () => [choice('tone', 'props.tone', 'info', toneOptions), toggle('compact', 'props.compact')],
  BaseNotification: () => [choice('tone', 'props.tone', 'ok', toneOptions)],
  BaseEmptyState: () => [title('Aún no hay proyectos'), description('Todo comienza con una idea.')],
  Card: () => [toggle('flush', 'props.flush')],
  SearchInput: () => [placeholder('Buscar proyectos'), disabled()],
  BaseTextField: () => [placeholder('Escribe aquí…'), size(), disabled(), toggle('readonly', 'props.readonly'), toggle('invalid', 'props.invalid')],
  BasePasswordField: () => [placeholder('Contraseña'), size(), disabled(), toggle('readonly', 'props.readonly'), toggle('invalid', 'props.invalid')],
  BaseTextArea: () => [placeholder('Escribe una nota…'), number('rows', 'props.rows', 3, 2, 12), toggle('monospace', 'props.monospace'), disabled(), toggle('readonly', 'props.readonly'), toggle('invalid', 'props.invalid')],
  BaseTagsInput: () => [placeholder('Añadir etiqueta'), disabled()],
  BaseSearchSelect: () => [placeholder('Buscar opción'), disabled(), toggle('invalid', 'props.invalid')],
  BaseComboBox: () => [placeholder('Selecciona una opción'), size(), disabled()],
  BaseDateField: () => [size(), disabled()],
  BaseDateRange: () => [size(), disabled()],
  BaseSegmented: () => [size(), disabled()],
  BaseSpinBox: () => [size(), disabled(), number('step', 'props.step', 1, 1, 10)],
  BaseSlider: () => [disabled(), number('step', 'props.step', 1, 1, 10)],
  BaseCheckbox: () => [disabled(), toggle('indeterminate', 'props.indeterminate')],
  BaseSwitch: () => [disabled()],
  BaseRadio: () => [disabled()],
  BaseFileDrop: () => [disabled()],
  BaseFileUpload: () => [disabled()],
  BaseKeyValueEditor: () => [disabled()],
  BaseColorField: () => [disabled()],
  BaseFormRow: () => [text('label', 'props.label', 'Nombre'), text('hint', 'props.hint', 'Puedes cambiarlo después.'), toggle('stacked', 'props.stacked', true)],
  BasePanel: () => [title('Panel de ejemplo'), text('subtitle', 'props.subtitle', 'Todo en un lugar'), toggle('flush', 'props.flush')],
  BaseSection: () => [title('Preferencias'), description('Configura los detalles.')],
  BaseGroupBox: () => [title('Preferencias'), description('Ajusta tu espacio de trabajo.')],
  Disclosure: () => [title('Más información'), toggle('dense', 'props.compact'), disabled()],
  Landscape: () => [choice('palette', 'props.palette', 'mountain', [{ value: 'mountain', label: 'props.mountain' }, { value: 'sunset', label: 'props.sunset' }, { value: 'forest', label: 'props.forest' }]), text('label', 'props.altText', 'Montañas al amanecer')],
  SettingsRow: () => [text('label', 'props.label', 'Notificaciones'), description('Recibe novedades importantes.')],
  SettingsDisclosure: () => [title('Opciones avanzadas')],
  BaseDialog: () => [title('Un momento para decidir'), toggle('closable', 'props.closable', true)],
  BaseConfirmDialog: () => [title('Confirmar acción'), text('message', 'props.message', '¿Quieres continuar con esta acción?'), text('confirmLabel', 'props.confirm', 'Confirmar'), toggle('danger', 'props.dangerAction')],
  BaseImportDialog: () => [title('Importar elementos')],
  BaseFloatingPanel: () => [title('Panel flotante')],
  BaseStatus: () => [text('label', 'props.label', 'Conectado'), choice('tone', 'props.tone', 'success', statusOptions)],
  BaseStatusAction: () => [text('label', 'props.label', 'Conexión lista'), text('actionLabel', 'props.action', 'Ver detalles'), choice('tone', 'props.tone', 'info', statusOptions), disabled()],
  BaseSchemaForm: schemaLayout,
  SchemaFieldRows: schemaLayout,
  SchemaFieldControl: () => [fieldLabel(), disabled()],
  SchemaOptionControl: () => [fieldLabel('Visibilidad'), disabled()],
  SchemaMediaControl: () => [fieldLabel('Archivo'), placeholder('Ruta del archivo'), disabled()],
  SchemaTextControl: () => [fieldLabel('Mensaje'), placeholder('Nombre del proyecto'), disabled()],
  BaseJsonEditor: () => [number('rows', 'props.rows', 9, 2, 12)],
};

export function controlsFor(id: string): readonly Control[] {
  const controls = id === 'BaseIcon' || id.startsWith('Icon')
    ? [number('size', 'props.size', 52, 12, 96)]
    : Object.hasOwn(definitions, id) ? definitions[id]() : [];
  return controls.map(control => ({ ...control, options: control.options?.map(option => ({ ...option })) }));
}

export function allowedOverrides(id: string, values: Record<string, PropValue>): Record<string, PropValue> {
  const result: Record<string, PropValue> = {};
  for (const control of controlsFor(id)) {
    const value = values[control.key];
    if (value === undefined || value === control.defaultValue) continue;
    if (control.kind === 'text' && typeof value === 'string') result[control.key] = value;
    if (control.kind === 'boolean' && typeof value === 'boolean') result[control.key] = value;
    if (control.kind === 'select' && typeof value === 'string' && control.options?.some(option => option.value === value)) result[control.key] = value;
    if (control.kind === 'number' && typeof value === 'number' && Number.isFinite(value) && value >= (control.min ?? -Infinity) && value <= (control.max ?? Infinity)) result[control.key] = value;
  }
  return result;
}
