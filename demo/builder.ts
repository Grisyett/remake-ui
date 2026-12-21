import { allowedOverrides, controlsFor, type PropValue } from './previewProps';
import { appearanceTokens, parseAppearance, type Appearance } from './appearance';

export type Alignment = 'left' | 'center' | 'right';
export type Block = { id: string; span: number; props: Record<string, PropValue>; content?: string; caption?: string; align?: Alignment };
export type Layout = { columns: number; gap: number; blocks: Block[]; name?: string; padding?: number; width?: number };
export type StudioDraft = { layout: Layout; selected: number };
type Definition = { label: string; component: string; props?: Record<string, PropValue>; content?: string; caption?: string; model?: 'text' | 'boolean' | 'number' };

export const blockDefinitions = {
  Heading: { label: 'Título', component: 'h2', props: { text: 'Título' } },
  Text: { label: 'Párrafo', component: 'p', props: { text: 'Texto de ejemplo' } },
  Landscape: { label: 'Paisaje', component: 'Landscape', props: { palette: 'mountain', label: 'Montañas al amanecer' } },
  Card: { label: 'Tarjeta', component: 'Card', content: 'Un espacio para tus ideas.', caption: 'Proyecto Norte' },
  Separator: { label: 'Separador', component: 'Separator' },
  BaseButton: { label: 'Botón', component: 'Button', props: { variant: 'primary', block: true }, content: 'Crear proyecto' },
  SearchInput: { label: 'Búsqueda', component: 'SearchInput', props: { label: 'Buscar proyectos', clearLabel: 'Borrar búsqueda', placeholder: 'Buscar proyectos' }, model: 'text' },
  BaseTextField: { label: 'Campo de texto', component: 'TextField', props: { 'aria-label': 'Nombre' }, model: 'text' },
  BaseTextArea: { label: 'Área de texto', component: 'TextArea', props: { 'aria-label': 'Descripción' }, model: 'text' },
  BaseSwitch: { label: 'Interruptor', component: 'Switch', content: 'Activar notificaciones', model: 'boolean' },
  BaseCheckbox: { label: 'Casilla', component: 'Checkbox', content: 'Aceptar opciones', model: 'boolean' },
  BaseSlider: { label: 'Deslizador', component: 'Slider', props: { 'aria-label': 'Valor' }, model: 'number' },
  CopyButton: { label: 'Copiar', component: 'CopyButton', props: { text: 'Proyecto Norte', label: 'Copiar' } },
  Kbd: { label: 'Tecla', component: 'Kbd', content: '⌘ K' },
  Badge: { label: 'Insignia', component: 'Badge', props: { tone: 'info' }, content: 'Disponible' },
  ConnectionStatus: { label: 'Estado de conexión', component: 'ConnectionStatus', props: { label: 'TikTok LIVE', tone: 'online' } },
  ProfileHeader: { label: 'Cabecera de perfil', component: 'ProfileHeader', props: { name: 'SonicBoom', handle: '@sonicboom' } },
  EventCard: { label: 'Tarjeta de evento', component: 'EventCard', props: { author: 'SonicBoom', text: '🎁', tone: 'gift' } },
  TaskProgress: { label: 'Progreso de tarea', component: 'TaskProgress', props: { label: 'Process Audio', value: 54 } },
  Progress: { label: 'Progreso', component: 'Progress', props: { label: 'Progreso', value: 65, max: 100 } },
  BaseAlert: { label: 'Alerta', component: 'Alert', props: { tone: 'info' }, content: 'Tu espacio está listo.', caption: 'Información disponible' },
  BaseEmptyState: { label: 'Estado vacío', component: 'EmptyState', props: { title: 'Aún no hay proyectos', description: 'Todo comienza con una idea.' } },
  Avatar: { label: 'Avatar', component: 'Avatar', props: { name: 'Ana García', size: 36 } },
  Skeleton: { label: 'Esqueleto', component: 'Skeleton', props: { lines: 3 } },
  Spinner: { label: 'Indicador', component: 'Spinner', props: { label: 'Cargando' } },
} satisfies Record<string, Definition>;
export type BlockId = keyof typeof blockDefinitions;
export const builderPalette = Object.keys(blockDefinitions) as BlockId[];
export const layoutDefaults = { name: 'Sin título', padding: 24, width: 460 } as const;
export function isBlockId(id: string): id is BlockId { return Object.hasOwn(blockDefinitions, id); }
export function definitionFor(id: string): Definition { return blockDefinitions[id as BlockId]; }
export const activityBlocks = ['ConnectionStatus', 'ProfileHeader', 'EventCard'] as const satisfies readonly BlockId[];

export function newBlock(id: BlockId, span = 1): Block {
  return { id, span, props: id === 'Heading' || id === 'Text' ? { text: definitionFor(id).props!.text } : {} };
}
export const initialLayout = (): Layout => ({ name: 'Tarjeta de viaje', columns: 2, gap: 14, padding: 24, width: 460, blocks: [
  { id: 'Landscape', span: 2, props: {} },
  { id: 'Badge', span: 2, props: {}, content: 'Senderismo' },
  { id: 'Heading', span: 2, props: { text: 'Sierra Norte' } },
  { id: 'Text', span: 2, props: { text: 'Dos días entre bosques de pinos y miradores naturales.' } },
  { id: 'BaseButton', span: 1, props: {}, content: 'Ver itinerario' },
  { id: 'BaseButton', span: 1, props: { variant: 'default' }, content: 'Guardar' },
] });

function record(value: unknown): value is Record<string, unknown> { return !!value && typeof value === 'object' && !Array.isArray(value); }
function integer(value: unknown, min: number, max: number): value is number { return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max; }
function boundedText(value: unknown, max: number): value is string { return typeof value === 'string' && value.length <= max; }
function hasOnly(value: Record<string, unknown>, keys: string[]) { return Object.keys(value).every(key => keys.includes(key)); }

export function parseLayout(input: unknown): Layout {
  if (!record(input) || !hasOnly(input, ['columns', 'gap', 'blocks', 'name', 'padding', 'width']) || !integer(input.columns, 1, 3) ||
    !integer(input.gap, 0, 48) || !Array.isArray(input.blocks) || input.blocks.length > 40 ||
    ('name' in input && !boundedText(input.name, 80)) || ('padding' in input && !integer(input.padding, 0, 64)) ||
    ('width' in input && !integer(input.width, 280, 1200))) throw new Error('Diseño inválido');
  const blocks = input.blocks.map((value: unknown): Block => {
    if (!record(value) || !hasOnly(value, ['id', 'span', 'props', 'content', 'caption', 'align']) ||
      typeof value.id !== 'string' || !isBlockId(value.id) || !integer(value.span, 1, 3) || !record(value.props) ||
      ('align' in value && value.align !== 'left' && value.align !== 'center' && value.align !== 'right')) throw new Error('Bloque inválido');
    const definition = definitionFor(value.id);
    if (('content' in value && (definition.content === undefined || !boundedText(value.content, 2000))) ||
      ('caption' in value && (definition.caption === undefined || !boundedText(value.caption, 2000)))) throw new Error('Contenido inválido');
    let props: Record<string, PropValue>;
    if (value.id === 'Heading' || value.id === 'Text') {
      if (!hasOnly(value.props, ['text']) || !boundedText(value.props.text, 2000)) throw new Error('Texto inválido');
      props = { text: value.props.text };
    } else {
      const controls = controlsFor(value.id);
      const raw = value.props as Record<string, PropValue>;
      const safe = allowedOverrides(value.id, raw);
      if (Object.entries(raw).some(([key, item]) => (typeof item === 'string' && item.length > 2000) ||
        (!Object.hasOwn(safe, key) && !controls.some(control => control.key === key && control.defaultValue === item)))) throw new Error('Propiedad inválida');
      props = { ...raw };
    }
    return { id: value.id, span: value.span, props, ...(typeof value.content === 'string' && { content: value.content }),
      ...(typeof value.caption === 'string' && { caption: value.caption }), ...(value.align && { align: value.align }) };
  });
  return { columns: input.columns, gap: input.gap, blocks, ...(typeof input.name === 'string' && { name: input.name }),
    ...(typeof input.padding === 'number' && { padding: input.padding }), ...(typeof input.width === 'number' && { width: input.width }) };
}

export function resolveBlock(block: Block) {
  const definition = definitionFor(block.id);
  const props = { ...definition.props, ...block.props };
  const caption = block.caption ?? definition.caption;
  if (block.id === 'BaseAlert') props.title = caption!;
  return { ...definition, props, content: block.content ?? definition.content, caption };
}
export function blockName(block: Block): string {
  const resolved = resolveBlock(block);
  return String(resolved.props.text && ['Heading', 'Text'].includes(block.id) ? resolved.props.text : resolved.content || resolved.caption || resolved.label);
}

function escapeText(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
}
function escapeAttribute(value: PropValue) { return escapeText(JSON.stringify(value)).replace(/"/g, '&quot;'); }
export function artboardVariables(layout: Layout) {
  return {
    '--art-columns': String(layout.columns), '--art-gap': `${layout.gap}px`,
    '--art-padding': `${layout.padding ?? layoutDefaults.padding}px`, '--art-width': `${layout.width ?? layoutDefaults.width}px`,
  };
}
export function layoutCode(input: Layout, appearance?: Appearance, theme: 'dark' | 'light' = 'dark'): string {
  const layout = parseLayout(input);
  const names = new Set<string>();
  const models: string[] = [];
  const nodes = layout.blocks.map((block, index) => {
    const { component, model, props, content, caption } = resolveBlock(block);
    let tag: string;
    if (block.id === 'Heading' || block.id === 'Text') {
      const type = block.id === 'Heading' ? 'heading' : 'text';
      tag = `<${component} class="artboard-${type}">${escapeText(String(props.text))}</${component}>`;
    } else {
      names.add(component);
      const attrs = Object.entries(props).map(([key, value]) => ` :${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}="${escapeAttribute(value)}"`).join('');
      const binding = model ? ` v-model="value${index}"` : '';
      if (model) models.push(`const value${index} = ref(${model === 'boolean' ? 'false' : model === 'number' ? '50' : "''"});`);
      const slots = (block.id === 'Card' ? `<template #header>${escapeText(caption ?? '')}</template>` : '') + escapeText(content ?? '');
      tag = slots ? `<${component}${attrs}${binding}>${slots}</${component}>` : `<${component}${attrs}${binding} />`;
    }
    return `      <div class="artboard-block artboard-block--${block.align ?? 'left'}" style="--art-span: ${Math.min(block.span, layout.columns)}">${tag}</div>`;
  });
  const imports = [
    ...(models.length ? ["import { ref } from 'vue';"] : []),
    ...(names.size ? [`import { ${[...names].join(', ')} } from '@remakelive/ui';`] : []),
    "import '@remakelive/ui/styles.css';",
  ].join('\n');
  const style = Object.entries(artboardVariables(layout)).map(([key, value]) => `${key}: ${value}`).join('; ');
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  const themeAttr = appearance ? ` data-theme="${safeTheme}"` : '';
  const tokens = appearance ? Object.entries(appearanceTokens(parseAppearance(appearance), safeTheme)).map(([key, value]) => `  ${key}: ${value};`).join('\n') : '';
  return `<script setup lang="ts">\n${imports}${models.length ? `\n\n${models.join('\n')}` : ''}\n</script>\n\n<template>\n  <div class="rm-theme layout"${themeAttr}>\n    <div class="artboard" style="${style}">\n${nodes.join('\n')}\n    </div>\n  </div>\n</template>\n\n<style scoped>\n${tokens ? `.layout {\n${tokens}\n}\n` : ''}${artboardCss}\n</style>`;
}

export const artboardCss = `.artboard { box-sizing: border-box; display: grid; grid-template-columns: repeat(var(--art-columns), minmax(0, 1fr)); align-items: center; gap: var(--art-gap); width: min(100%, var(--art-width)); padding: min(var(--art-padding), 22%); margin-inline: auto; container-type: inline-size; font-family: var(--font-family); font-size: var(--font-size-md); font-weight: var(--font-weight-regular); color: var(--color-text); background: var(--color-bg-card, var(--color-bg-panel)); border: var(--border-width) solid var(--color-border); border-radius: calc(2 * var(--radius-md)); box-shadow: var(--shadow-popup); }
.artboard-block { min-width: 0; grid-column: span var(--art-span); text-align: start; overflow-wrap: anywhere; }
.artboard-block--center { text-align: center; }
.artboard-block--right { text-align: end; }
.artboard-block .base-button { max-width: 100%; height: auto; min-height: var(--control-height-md); padding-block: var(--space-2); white-space: normal; }
.artboard-block .base-button--sm { min-height: var(--control-height-sm); }
.artboard-block .base-button__label { min-width: 0; overflow: visible; white-space: normal; overflow-wrap: anywhere; }
.artboard-block .rm-search { min-width: 0; }
.artboard-heading { margin: 0; font-size: clamp(22px, 7cqi, 32px); font-weight: 700; letter-spacing: -.045em; line-height: 1.1; }
.artboard-text { margin: 0; color: var(--color-text-muted); font-size: var(--font-size-md); line-height: 1.55; }
@container (max-width: 245px) { .artboard-block { grid-column: 1 / -1; } }`;
