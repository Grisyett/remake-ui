import { nextTick, onBeforeUnmount, onDeactivated, onMounted, watch, type Ref } from 'vue';
import { useComponentMotion } from './component-motion';
import { interrupted, measureAnchors, rememberFrame, runSharedFallback, travelTime } from './shared-fallback';

// Element-scoped transitions are newer than the document API and TS DOM typings.
type Stage = HTMLElement & { startViewTransition?: Document['startViewTransition'] };

async function capture(
  stage: Stage, commit: () => void, direction: 1 | -1, signal: AbortSignal,
): Promise<boolean> {
  // Never claim the application's document transition or snapshot unrelated controls.
  if (interrupted.has(stage) || !stage.ownerDocument.startViewTransition || !stage.startViewTransition) {
    return runSharedFallback(stage, commit, direction, signal);
  }

  const names = new Map<string, string>();
  const origins = measureAnchors(stage);
  const restores: (() => void)[] = [];
  function clearNames() {
    for (const restore of restores.splice(0)) restore();
  }
  function mark(phase: 'out' | 'in') {
    const elements = stage.querySelectorAll<HTMLElement>('[data-rm-anchor], [data-rm-block]');
    const counts = new Map<string, number>();
    for (const el of elements) {
      const key = el.dataset.rmAnchor;
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    elements.forEach((el, i) => {
      const key = el.dataset.rmAnchor;
      if (key && counts.get(key) !== 1) return;
      const { viewTransitionName, viewTransitionClass } = el.style;
      restores.push(() => {
        el.style.viewTransitionName = viewTransitionName;
        el.style.viewTransitionClass = viewTransitionClass;
      });
      if (key) {
        if (!names.has(key)) names.set(key, 'rm-anchor-' + names.size);
        el.style.viewTransitionName = names.get(key)!;
        el.style.viewTransitionClass = el.hasAttribute('data-rm-surface') && origins.get(key)?.paint ? 'rm-anchor rm-surface' : 'rm-anchor';
      } else {
        // A block is deliberately unmatched, even if Vue reuses the node.
        el.style.viewTransitionName = 'rm-' + phase + '-' + i;
        el.style.viewTransitionClass = 'rm-block';
      }
    });
  }

  let transition: ViewTransition | undefined;
  function cleanup() {
    clearNames();
    stage.removeAttribute('data-rm-shared');
    signal.removeEventListener('abort', interrupt);
  }
  function interrupt() {
    // A scoped group is positioned relative to the stage. Hand the visible
    // rectangle to WAAPI before skipTransition paints the final layout.
    if (transition && names.size) {
      const bounds = stage.getBoundingClientRect();
      const frame = measureAnchors(stage);
      for (const [key, name] of names) {
        const end = frame.get(key);
        if (!end || !origins.has(key)) continue;
        const style = getComputedStyle(stage, `::view-transition-group(${name})`);
        if (!style.transform?.startsWith('matrix(')) continue;
        const matrix = new DOMMatrixReadOnly(style.transform);
        end.x = bounds.left + matrix.e;
        end.y = bounds.top + matrix.f;
        end.width = parseFloat(style.width) || end.width;
        end.height = parseFloat(style.height) || end.height;
      }
      rememberFrame(stage, frame);
    }
    transition?.skipTransition();
    cleanup();
  }
  stage.dataset.rmShared = direction === 1 ? 'forward' : 'back';
  mark('out');
  signal.addEventListener('abort', interrupt);
  try {
    transition = stage.startViewTransition(async () => {
      if (signal.aborted) return;
      clearNames();
      commit();
      await nextTick();
      if (signal.aborted) return;
      const previous = stage.style.getPropertyValue('--rm-travel-time');
      restores.push(() => stage.style.setProperty('--rm-travel-time', previous));
      stage.style.setProperty('--rm-travel-time', travelTime(origins, measureAnchors(stage)) + 'ms');
      mark('in');
    });
  } catch {
    cleanup();
    return runSharedFallback(stage, commit, direction, signal);
  }
  try {
    // A browser can fail prepaint even when it exposes the API. The native
    // update still runs. Recover the flight from saved geometry only after
    // it finishes, without repeating the host commit or swallowing its error.
    const [ready] = await Promise.all([transition.ready.then(() => true, () => false), transition.finished]);
    if (signal.aborted) return false;
    if (!ready) {
      cleanup();
      return runSharedFallback(stage, () => {}, direction, signal, origins);
    }
    return true;
  } finally {
    if (!signal.aborted) cleanup();
  }
}

/**
 * Keep the stage mounted. Pair unique data-rm-anchor keys across screens and
 * mark independent outgoing/incoming content with data-rm-block. The host
 * commits its own route, focus and history. False means superseded or canceled.
 */
export function useSharedNavigation(root: Readonly<Ref<HTMLElement | null>>) {
  const enabled = useComponentMotion();
  let preference: MediaQueryList | undefined;
  let active: AbortController | undefined;
  let finishInstantly: (() => void) | undefined;

  function cancel() {
    active?.abort();
    active = undefined;
    finishInstantly = undefined;
  }
  function checkPreference() {
    if (!enabled.value || preference?.matches) finishInstantly?.();
  }
  onMounted(() => {
    preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    preference?.addEventListener('change', checkPreference);
  });
  watch(enabled, checkPreference, { flush: 'sync' });
  watch(root, cancel, { flush: 'sync' });
  onDeactivated(cancel);
  onBeforeUnmount(() => {
    preference?.removeEventListener('change', checkPreference);
    cancel();
  });

  async function move(commit: () => void, direction: 1 | -1): Promise<boolean> {
    cancel();
    const stage = root.value;
    if (!stage?.isConnected || !enabled.value || preference?.matches) {
      commit();
      await nextTick();
      return true;
    }
    const controller = new AbortController();
    active = controller;
    let committed = false;
    function apply() {
      if (committed || controller.signal.aborted) return;
      committed = true;
      commit();
    }
    finishInstantly = () => {
      cancel();
      if (!committed) commit();
    };
    try {
      return await capture(stage, apply, direction, controller.signal);
    } finally {
      if (active === controller) {
        active = undefined;
        finishInstantly = undefined;
      }
    }
  }

  return { move, cancel };
}
