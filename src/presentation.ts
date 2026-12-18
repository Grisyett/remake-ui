import { inject, type InjectionKey } from 'vue';

export type PresentationAdapter = <P extends object>(props: P, controls: Partial<Record<keyof P, 'text' | 'switch' | readonly string[]>>, visible?: (name: string) => boolean) => P;
export const presentationKey: InjectionKey<PresentationAdapter> = Symbol('remake-presentation');
export function usePresentation<P extends object>(props: P, controls: Partial<Record<keyof P, 'text' | 'switch' | readonly string[]>>, visible?: (name: string) => boolean): P {
  const adapt = inject(presentationKey, null);
  return adapt ? adapt(props, controls, visible) : props;
}
