import { nextTick } from 'vue';

function anchors(root: HTMLElement) {
  const result = new Map<string, HTMLElement | null>();
  for (const element of root.querySelectorAll<HTMLElement>('[data-rm-anchor]')) {
    const key = element.dataset.rmAnchor;
    // Ambiguous matches are safer left stationary.
    if (key) result.set(key, result.has(key) ? null : element);
  }
  return result;
}

function paint(node: HTMLElement) {
  const style = getComputedStyle(node);
  return {
    backgroundColor: style.backgroundColor, borderColor: style.borderColor,
    borderRadius: style.borderRadius, boxShadow: style.boxShadow,
  };
}

type Origin = DOMRect & { paint?: ReturnType<typeof paint> };
function measure(node: HTMLElement): Origin {
  const rect: Origin = node.getBoundingClientRect();
  if (node.hasAttribute('data-rm-surface')) rect.paint = paint(node);
  return rect;
}

export function measureAnchors(root: HTMLElement) {
  const rects = new Map<string, Origin>();
  for (const [key, node] of anchors(root)) {
    if (node) rects.set(key, measure(node));
  }
  return rects;
}

// A synchronous redirect can start from the visible frame before cancel()
// snaps the old destination into place. Never reuse those pixels on a later turn.
export const interrupted = new WeakMap<HTMLElement, Map<string, Origin>>();

// Keep a group together. Longer routes get more time, with a cap for large screens.
export function travelTime(from: Map<string, Origin>, to: Map<string, Origin>) {
  let distance = 0;
  for (const [key, end] of to) {
    const start = from.get(key);
    if (!start?.width || !end.width) continue;
    distance = Math.max(distance, Math.hypot(start.x - end.x, start.y - end.y,
      start.width - end.width, start.height - end.height));
  }
  return Math.min(440, Math.round(160 + 16 * Math.sqrt(distance)));
}

export function rememberFrame(root: HTMLElement, frame: Map<string, Origin>) {
  interrupted.set(root, frame);
  queueMicrotask(() => {
    if (interrupted.get(root) === frame) interrupted.delete(root);
  });
}

function outgoing(root: HTMLElement) {
  const copies: { copy: HTMLElement; rect: DOMRect }[] = [];
  for (const block of root.querySelectorAll<HTMLElement>('[data-rm-block]')) {
    const rect = block.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    // Never re-mount embedded content, custom elements or executable markup.
    const unsafe = 'script, style, link, iframe, object, embed, audio, video, [is]';
    if (block.matches(unsafe) || block.querySelector(unsafe) || block.localName.includes('-')
      || Array.from(block.querySelectorAll('*')).some(el => el.localName.includes('-'))) continue;

    const copy = block.cloneNode(true) as HTMLElement;
    // Inert alone does not prevent radio grouping, form submission or ID collisions.
    for (const el of [copy, ...copy.querySelectorAll('*')]) {
      for (const name of el.getAttributeNames()) {
        if (/^(id|name|form|autofocus|data-rm-anchor|data-rm-block|data-rm-surface|data-guide|data-testid)$|^on/i.test(name)) el.removeAttribute(name);
      }
      if (el.matches('input, select, textarea, button, fieldset')) el.setAttribute('disabled', '');
    }
    copies.push({ copy, rect });
  }
  return copies;
}

/** Animate the live destination. Only decorative exits need disposable DOM. */
export async function runSharedFallback(
  root: HTMLElement, commit: () => void, direction: 1 | -1, signal: AbortSignal,
  captured?: Map<string, Origin>,
): Promise<boolean> {
  if (signal.aborted) return false;
  const reduced = root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const enabled = root.isConnected && typeof root.animate === 'function' && !reduced?.matches;
  const origins = enabled ? captured ?? interrupted.get(root) ?? measureAnchors(root) : new Map<string, Origin>();
  // A canceled entrance hasn't reached full opacity. Cloning it now would
  // flash the entire destination at full strength on the reversing frame.
  const exits = enabled && !captured && !interrupted.has(root) ? outgoing(root) : [];
  interrupted.delete(root);
  commit();
  await nextTick();
  if (signal.aborted || !root.isConnected) return false;
  if (!enabled || reduced?.matches) return true;

  const animations: Animation[] = [];
  const layer = root.ownerDocument.createElement('div');
  const overlays = new Map<string, HTMLElement>();
  function clear() {
    for (const copy of overlays.values()) copy.remove();
    layer.remove();
    for (const animation of animations) animation.cancel();
  }

  function interrupt() {
    const frame = measureAnchors(root);
    for (const [key, copy] of overlays) frame.set(key, measure(copy));
    rememberFrame(root, frame);
    clear();
  }

  signal.addEventListener('abort', interrupt, { once: true });
  try {
    const destinations = measureAnchors(root);
    const duration = travelTime(origins, destinations);
    const timing = { duration, easing: 'cubic-bezier(.3,.06,.26,1)' };
    for (const [key, node] of anchors(root)) {
      const from = origins.get(key);
      if (!node || !from?.width || !from.height) continue;
      const to = destinations.get(key);
      if (!to?.width || !to.height) continue;
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const geometryChanged = dx !== 0 || dy !== 0 || from.width !== to.width || from.height !== to.height;
      const paintChanged = from.paint && to.paint && (
        from.paint.backgroundColor !== to.paint.backgroundColor ||
        from.paint.borderColor !== to.paint.borderColor ||
        from.paint.borderRadius !== to.paint.borderRadius ||
        from.paint.boxShadow !== to.paint.boxShadow
      );
      if (!geometryChanged && !paintChanged) continue;
      let target = node;
      // Cross scrollports with only the measured surface paints. Labels
      // and focusable controls never enter this layer.
      if (from.paint && to.paint) {
        const shell = root.ownerDocument.createElement('span');
        overlays.set(key, shell);
        shell.inert = true;
        shell.setAttribute('aria-hidden', 'true');
        shell.dataset.rmExit = '';
        shell.dataset.rmSurface = '';
        const bounds = root.getBoundingClientRect();
        Object.assign(shell.style, {
          position: 'absolute', zIndex: '2', pointerEvents: 'none', boxSizing: 'border-box',
          border: getComputedStyle(node).border, ...to.paint,
          left: `${to.left - bounds.left - root.clientLeft + root.scrollLeft}px`,
          top: `${to.top - bounds.top - root.clientTop + root.scrollTop}px`,
          width: `${to.width}px`, height: `${to.height}px`,
        });
        shell.style.setProperty('--rm-travel-time', duration + 'ms');
        animations.push(shell.animate([from.paint, to.paint], timing));
        root.append(shell);
        target = shell;
        animations.push(node.animate([{ opacity: 0 }, { opacity: 0 }], timing));
      }
      if (geometryChanged) animations.push(target.animate([
        { transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${from.width / to.width},${from.height / to.height})` },
        { transformOrigin: '0 0', transform: 'none' },
      ], timing));
    }

    const entries = root.querySelectorAll<HTMLElement>('[data-rm-block]');
    if (exits.length) {
      layer.inert = true;
      layer.dataset.rmExit = '';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:clip';
      root.append(layer);
      const bounds = layer.getBoundingClientRect();
      for (const { copy, rect } of exits) {
        Object.assign(copy.style, {
          position: 'absolute', inset: 'auto', margin: '0', boxSizing: 'border-box',
          left: `${rect.left - bounds.left}px`, top: `${rect.top - bounds.top}px`,
          width: `${rect.width}px`, height: `${rect.height}px`,
        });
        layer.append(copy);
        const exit = copy.animate([
          { opacity: 1, translate: '0 0' },
          { opacity: 0, translate: `${-direction * 2}px 0` },
        ], { duration: 105, easing: 'ease-out', fill: 'forwards' });
        exit.onfinish = () => {
          copy.remove();
          if (!layer.childElementCount) layer.remove();
        };
        animations.push(exit);
      }
    }
    entries.forEach(node => {
      animations.push(node.animate([
        { opacity: 0, translate: `${direction * 2}px 0` },
        { opacity: 1, translate: '0 0' },
      ], { duration: 165, delay: 80, easing: 'ease-out', fill: 'backwards' }));
    });

    await Promise.all(animations.map(animation => animation.finished));
    return !signal.aborted;
  } catch {
    // Partial WAAPI support must not prevent a successfully committed navigation.
    return !signal.aborted;
  } finally {
    signal.removeEventListener('abort', interrupt);
    clear();
  }
}
