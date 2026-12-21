import {
  IconArchive, IconCloudUpload, IconCompass, IconDownload, IconFlow, IconFolder,
  IconGear, IconPlus, IconPuzzle, IconRefresh, IconSave, IconUpload, IconUsers,
} from '@remakelive/ui/icons';

export const icons = {
  explore: IconCompass, installed: IconPuzzle, updates: IconUpload, processors: IconFlow,
  projects: IconFolder, shared: IconUsers, archive: IconArchive, create: IconPlus,
  refresh: IconRefresh, sync: IconCloudUpload, install: IconDownload, save: IconSave, preferences: IconGear,
};

export type ItemKind = keyof typeof icons;
export interface HeaderItem {
  id: string;
  kind: ItemKind;
  icon: ItemKind;
  title?: string;
  pinned: boolean;
}

let nextId = 0;
export function makeItem(kind: ItemKind, pinned = false): HeaderItem {
  return { id: String(++nextId), kind, icon: kind, pinned };
}

export const presets = {
  plugins: { tabs: ['explore', 'installed', 'updates', 'processors'], actions: ['refresh', 'sync', 'install'] },
  workspace: { tabs: ['projects', 'shared', 'archive'], actions: ['create', 'save'] },
  crowded: {
    tabs: ['projects', 'shared', 'archive', 'explore', 'installed', 'updates', 'processors'],
    actions: ['refresh', 'save', 'create', 'sync', 'install', 'preferences'],
  },
} as const;
