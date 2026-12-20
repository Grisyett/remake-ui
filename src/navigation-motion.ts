import { nextTick, onBeforeUnmount, onDeactivated, onMounted, watch, type Ref } from 'vue';
import { useComponentMotion } from './component-motion';

export interface NavigationIntent {
  axis: 'x' | 'y';
  /** Signed steps in visual order. Zero means unknown direction (fade only). */
  distance: number;
}

/**
 * Apply to a persistent, untransformed content surface. The host commits the
 * destination and owns focus, history and scroll. No outgoing DOM is retained.
 */
export function useNavigationMotion<T>(
  surface: Readonly<Ref<HTMLElement | null>>,
  destination: () => T,
  intent: (to: T, from: T) => NavigationIntent,
) {
  const enabled = useComponentMotion();
  let preference: MediaQueryList | undefined;
  let active: Animation | undefined;
  let generation = 0;
  let completion = Promise.resolve(true);

  function cancel() {
    generation++;
    active?.cancel();
    active = undefined;
    completion = Promise.resolve(false);
  }
  function checkPreference() {
    if (active && (!enabled.value || preference?.matches)) cancel();
  }
  onMounted(() => {
    preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    preference?.addEventListener('change', checkPreference);
  });
  watch(enabled, checkPreference, { flush: 'sync' });
  onDeactivated(cancel);
  onBeforeUnmount(() => {
    preference?.removeEventListener('change', checkPreference);
    cancel();
  });

  watch(destination, (to, from) => {
    cancel();
    completion = Promise.resolve(true);
    const el = surface.value;
    if (!enabled.value || preference?.matches || !el?.animate || !el.isConnected) return;
    const { axis, distance } = intent(to, from);
    const steps = Math.min(Math.abs(distance), 4);
    const extent = axis === 'x' ? el.clientWidth : el.clientHeight;
    const shift = Math.sign(distance) * Math.min(extent * 0.05, 8 + steps * 3);
    const offset = axis === 'x' ? `${shift}px 0` : `0 ${shift}px`;
    const animation = el.animate([
      { translate: offset, opacity: 0.66 },
      { translate: '0 0', opacity: 1 },
    ], { duration: 160 + steps * 26, easing: 'cubic-bezier(.18,.8,.24,1)' });
    active = animation;
    completion = animation.finished.then(() => {
      if (active !== animation) return false;
      active = undefined;
      return true;
    }, () => false);
  }, { flush: 'post' });

  /** Call immediately after committing a change. False means interrupted. */
  async function settled() {
    const requested = destination();
    await nextTick();
    if (!Object.is(requested, destination())) return false;
    const current = generation;
    return (await completion) && current === generation;
  }
  return { settled, cancel };
}
