import { parseAppearance, type Appearance } from './appearance';
import { allowedOverrides, type PropValue } from './previewProps';

export interface SharedConfig {
  appearance: Appearance;
  width: number | null;
  compare: boolean;
  overrides: Record<string, PropValue>;
}

export function encodeSharedConfig(id: string, config: SharedConfig): string {
  const safe = validateSharedConfig(id, config);
  if (!safe) throw new Error('Configuración inválida');
  const params = new URLSearchParams({ config: JSON.stringify(safe) });
  if (params.toString().length > 16384) throw new Error('Configuración demasiado grande');
  return `#/component/${encodeURIComponent(id)}?${params}`;
}

export function validateSharedConfig(id: string, input: unknown): SharedConfig | null {
  try {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const data = input as Record<string, unknown>;
    if (Object.keys(data).some(key => !['appearance', 'width', 'compare', 'overrides'].includes(key))) return null;
    if (data.width !== null && (typeof data.width !== 'number' || !Number.isInteger(data.width) || data.width < 280 || data.width > 1600)) return null;
    if (typeof data.compare !== 'boolean' || !data.overrides || typeof data.overrides !== 'object' || Array.isArray(data.overrides)) return null;
    const overrides = allowedOverrides(id, data.overrides as Record<string, PropValue>);
    if (Object.keys(data.overrides).some(key => !Object.hasOwn(overrides, key))) return null;
    return { appearance: parseAppearance(data.appearance), width: data.width as number | null, compare: data.compare, overrides };
  } catch { return null; }
}

export function parseComponentHash(hash: string): { id: string; config: SharedConfig | null } | null {
  if (!hash.startsWith('#/component/')) return null;
  try {
    const [path, query = ''] = hash.slice(12).split('?', 2);
    const id = decodeURIComponent(path);
    if (!id || query.length > 16384) return { id, config: null };
    const raw = new URLSearchParams(query).get('config');
    if (!raw) return { id, config: null };
    try { return { id, config: validateSharedConfig(id, JSON.parse(raw)) }; }
    catch { return { id, config: null }; }
  } catch { return null; }
}
