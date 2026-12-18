import { inject, type Component, type ComponentInternalInstance, type InjectionKey } from 'vue';
import type { DesignField } from './design-props';

export interface DesignAdapter {
  root?: HTMLElement;
  components: Record<
    | 'BaseButton' | 'BaseIconButton' | 'BaseCompactSelect' | 'BaseColorField'
    | 'BaseSpinBox' | 'BaseSwitch' | 'BaseTabs' | 'BaseTextField'
    | 'IconArrowUpRight' | 'IconChevronRight' | 'IconClose' | 'IconColumns'
    | 'IconGrip' | 'IconInspect' | 'IconRedo' | 'IconRefresh' | 'IconRows'
    | 'IconSliders' | 'IconTree' | 'IconUndo' | 'IconSearch' | 'IconLayers'
    | 'IconCode' | 'IconCopy' | 'IconDistributeX' | 'IconGrid' | 'IconImage'
    | 'IconPencil' | 'IconResize',
    Component
  >;
  t: (key: string) => string;
  route: { fullPath: string };
  fields: (owner: ComponentInternalInstance) => DesignField[];
}
export const designAdapterKey: InjectionKey<DesignAdapter> = Symbol('remake-design-adapter');
export function useDesignAdapter(): DesignAdapter {
  const adapter = inject(designAdapterKey);
  if (!adapter) throw new Error('DesignDevtools requires a design adapter');
  return adapter;
}
