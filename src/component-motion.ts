import { computed, inject, provide, toValue, type InjectionKey, type MaybeRefOrGetter } from 'vue';

/** Opt-in and scoped to a Vue subtree, including descendants rendered through Teleport. */
export const componentMotionKey: InjectionKey<MaybeRefOrGetter<boolean>> = Symbol('remake-ui-component-motion');

export function provideComponentMotion(enabled: MaybeRefOrGetter<boolean>): void {
  provide(componentMotionKey, enabled);
}

export function useComponentMotion() {
  const setting = inject(componentMotionKey, false);
  return computed(() => toValue(setting) ? 'on' : undefined);
}
