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
const disabled = () => toggle('disabled', 'Desactivado');
const size = () => choice('size', 'Tamaño', 'md', [{ value: 'sm', label: 'Pequeño' }, { value: 'md', label: 'Mediano' }]);
const placeholder = (value: string) => text('placeholder', 'Marcador (si está vacío)', value);
const toneOptions = [{ value: 'info', label: 'Información' }, { value: 'ok', label: 'Éxito' }, { value: 'warning', label: 'Aviso' }, { value: 'error', label: 'Error' }];
const statusOptions = [{ value: 'neutral', label: 'Neutro' }, { value: 'info', label: 'Información' }, { value: 'success', label: 'Éxito' }, { value: 'warning', label: 'Aviso' }, { value: 'error', label: 'Error' }];
const title = (value: string) => text('title', 'Título', value);
const description = (value: string) => text('description', 'Descripción', value);
const fieldLabel = (value = 'Nombre') => text('fieldLabel', 'Etiqueta del campo', value);
const schemaLayout = () => [disabled(), toggle('compact', 'Compacto'), toggle('switches', 'Usar interruptores'), fieldLabel()];

const definitions: Record<string, () => Control[]> = {
  Popover: () => [text('label', 'Etiqueta', 'Más información')],
  Dropdown: () => [text('label', 'Etiqueta', 'Acciones')],
  Drawer: () => [title('Detalles'), choice('side', 'Lado', 'right', [{ value: 'left', label: 'Izquierda' }, { value: 'right', label: 'Derecha' }])],
  ToastProvider: () => [number('duration', 'Duración (ms)', 5000, 0, 30000)],
  FormField: () => [text('label', 'Etiqueta', 'Nombre'), text('hint', 'Ayuda', 'Puedes cambiarlo después.'), text('error', 'Error', '')],
  PasswordInput: () => [text('label', 'Etiqueta', 'Contraseña'), placeholder('Contraseña'), disabled()],
  NumberInput: () => [text('label', 'Etiqueta', 'Cantidad'), number('min', 'Mínimo', 0, 0, 99), number('max', 'Máximo', 100, 1, 1000), number('step', 'Incremento', 1, 1, 10), disabled()],
  Skeleton: () => [number('lines', 'Líneas', 3, 1, 10)],
  Spinner: () => [text('label', 'Etiqueta', 'Cargando')],
  Progress: () => [text('label', 'Etiqueta', 'Progreso'), number('value', 'Valor', 65, 0, 100), number('max', 'Máximo', 100, 1, 1000)],
  Badge: () => [choice('tone', 'Tono', 'info', toneOptions)],
  Pagination: () => [number('pages', 'Páginas', 5, 1, 100)],
  Separator: () => [toggle('vertical', 'Vertical')],
  CommandPalette: () => [text('label', 'Etiqueta', 'Buscar acción')],
  Avatar: () => [text('name', 'Nombre', 'Ana García'), number('size', 'Tamaño', 36, 16, 160)],
  AvatarGroup: () => [number('limit', 'Límite', 4, 0, 10)],
  CopyButton: () => [text('text', 'Contenido', 'Proyecto Norte'), text('label', 'Etiqueta', 'Copiar')],
  VirtualList: () => [number('height', 'Altura', 160, 80, 400), number('rowHeight', 'Altura de fila', 32, 24, 80)],
  ColorPicker: () => [text('label', 'Etiqueta', 'Color')],
  BaseButton: () => [choice('variant', 'Variante', 'primary', [{ value: 'primary', label: 'Principal' }, { value: 'default', label: 'Normal' }, { value: 'danger', label: 'Peligro' }, { value: 'ghost', label: 'Sin fondo' }]), size(), disabled(), toggle('block', 'Ancho completo')],
  BaseAlert: () => [choice('tone', 'Tono', 'info', toneOptions), toggle('compact', 'Compacta')],
  BaseNotification: () => [choice('tone', 'Tono', 'ok', toneOptions)],
  BaseEmptyState: () => [title('Aún no hay proyectos'), description('Todo comienza con una idea.')],
  Card: () => [toggle('flush', 'Sin relleno')],
  SearchInput: () => [placeholder('Buscar proyectos'), disabled()],
  BaseTextField: () => [placeholder('Escribe aquí…'), size(), disabled(), toggle('readonly', 'Solo lectura'), toggle('invalid', 'Inválido')],
  BasePasswordField: () => [placeholder('Contraseña'), size(), disabled(), toggle('readonly', 'Solo lectura'), toggle('invalid', 'Inválido')],
  BaseTextArea: () => [placeholder('Escribe una nota…'), number('rows', 'Filas', 3, 2, 12), toggle('monospace', 'Monoespaciado'), disabled(), toggle('readonly', 'Solo lectura'), toggle('invalid', 'Inválido')],
  BaseTagsInput: () => [placeholder('Añadir etiqueta'), disabled()],
  BaseSearchSelect: () => [placeholder('Buscar opción'), disabled(), toggle('invalid', 'Inválido')],
  BaseComboBox: () => [placeholder('Selecciona una opción'), size(), disabled()],
  BaseDateField: () => [size(), disabled()],
  BaseDateRange: () => [size(), disabled()],
  BaseSegmented: () => [size(), disabled()],
  BaseSpinBox: () => [size(), disabled(), number('step', 'Incremento', 1, 1, 10)],
  BaseSlider: () => [disabled(), number('step', 'Incremento', 1, 1, 10)],
  BaseCheckbox: () => [disabled(), toggle('indeterminate', 'Indeterminado')],
  BaseSwitch: () => [disabled()],
  BaseRadio: () => [disabled()],
  BaseFileDrop: () => [disabled()],
  BaseFileUpload: () => [disabled()],
  BaseKeyValueEditor: () => [disabled()],
  BaseColorField: () => [disabled()],
  BaseFormRow: () => [text('label', 'Etiqueta', 'Nombre'), text('hint', 'Ayuda', 'Puedes cambiarlo después.'), toggle('stacked', 'Apilado', true)],
  BasePanel: () => [title('Panel de ejemplo'), text('subtitle', 'Subtítulo', 'Todo en un lugar'), toggle('flush', 'Sin relleno')],
  BaseSection: () => [title('Preferencias'), description('Configura los detalles.')],
  BaseGroupBox: () => [title('Preferencias'), description('Ajusta tu espacio de trabajo.')],
  Disclosure: () => [title('Más información'), toggle('dense', 'Compacto'), disabled()],
  Landscape: () => [choice('palette', 'Paleta', 'mountain', [{ value: 'mountain', label: 'Amanecer' }, { value: 'sunset', label: 'Atardecer' }, { value: 'forest', label: 'Bosque' }]), text('label', 'Texto alternativo', 'Montañas al amanecer')],
  SettingsRow: () => [text('label', 'Etiqueta', 'Notificaciones'), description('Recibe novedades importantes.')],
  SettingsDisclosure: () => [title('Opciones avanzadas')],
  BaseDialog: () => [title('Un momento para decidir'), toggle('closable', 'Cierre con X o Escape', true)],
  BaseConfirmDialog: () => [title('Confirmar acción'), text('message', 'Mensaje', '¿Quieres continuar con esta acción?'), text('confirmLabel', 'Confirmar', 'Confirmar'), toggle('danger', 'Acción peligrosa')],
  BaseImportDialog: () => [title('Importar elementos')],
  BaseFloatingPanel: () => [title('Panel flotante')],
  BaseStatus: () => [text('label', 'Etiqueta', 'Conectado'), choice('tone', 'Tono', 'success', statusOptions)],
  BaseStatusAction: () => [text('label', 'Etiqueta', 'Conexión lista'), text('actionLabel', 'Acción', 'Ver detalles'), choice('tone', 'Tono', 'info', statusOptions), disabled()],
  BaseSchemaForm: schemaLayout,
  SchemaFieldRows: schemaLayout,
  SchemaFieldControl: () => [fieldLabel(), disabled()],
  SchemaOptionControl: () => [fieldLabel('Visibilidad'), disabled()],
  SchemaMediaControl: () => [fieldLabel('Archivo'), placeholder('Ruta del archivo'), disabled()],
  SchemaTextControl: () => [fieldLabel('Mensaje'), placeholder('Nombre del proyecto'), disabled()],
  BaseJsonEditor: () => [number('rows', 'Filas', 9, 2, 12)],
};

export function controlsFor(id: string): readonly Control[] {
  const controls = id === 'BaseIcon' || id.startsWith('Icon')
    ? [number('size', 'Tamaño', 52, 12, 96)]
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
