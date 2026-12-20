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

export function measureAnchors(root: HTMLElement) {
  const rects = new Map<string, DOMRect>();
  for (const [key, node] of anchors(root)) {
    if (node) rects.set(key, node.getBoundingClientRect());
  }
  return rects;
}

// A synchronous redirect can start from the visible frame before cancel()
// snaps the old destination into place. Never reuse those pixels on a later turn.
const interrupted = new WeakMap<HTMLElement, Map<string, DOMRect>>();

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
        if (/^(id|name|form|autofocus|data-rm-anchor|data-rm-block|data-rm-travel|data-guide|data-testid)$|^on/i.test(name)) el.removeAttribute(name);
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
  captured?: Map<string, DOMRect>,
): Promise<boolean> {
  if (signal.aborted) return false;
  const reduced = root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const enabled = root.isConnected && typeof root.animate === 'function' && !reduced?.matches;
  const origins = enabled ? captured ?? interrupted.get(root) ?? measureAnchors(root) : new Map<string, DOMRect>();
  interrupted.delete(root);
  const exits = enabled && !captured ? outgoing(root) : [];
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
    for (const [key, copy] of overlays) frame.set(key, copy.getBoundingClientRect());
    interrupted.set(root, frame);
    queueMicrotask(() => {
      if (interrupted.get(root) === frame) interrupted.delete(root);
    });
    clear();
  }

  signal.addEventListener('abort', interrupt, { once: true });
  try {
    const enter = 'cubic-bezier(.17,.8,.24,1)';
    for (const [key, node] of anchors(root)) {
      const from = origins.get(key);
      if (!node || !from?.width || !from.height) continue;
      const to = node.getBoundingClientRect();
      if (!to.width || !to.height) continue;
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (!dx && !dy && from.width === to.width && from.height === to.height) continue;
      // On Back the target may be clipped by its table's scrollport. Move
      // only the text in stage coordinates, leaving focus on the real target.
      const timing = { duration: 480, easing: 'cubic-bezier(.36,0,.14,1)' };
      let target = node;
      if (node.hasAttribute('data-rm-travel') && Math.hypot(dx, dy) > 100) {
        const title = root.ownerDocument.createElement('span');
        overlays.set(key, title);
        title.inert = true;
        title.setAttribute('aria-hidden', 'true');
        title.dataset.rmExit = '';
        title.textContent = node.textContent;
        const style = getComputedStyle(node);
        const bounds = root.getBoundingClientRect();
        Object.assign(title.style, {
          position: 'absolute', zIndex: '2', pointerEvents: 'none', whiteSpace: 'nowrap',
          font: style.font, color: style.color, lineHeight: style.lineHeight, borderRadius: '3px',
          left: `${to.left - bounds.left - root.clientLeft + root.scrollLeft}px`,
          top: `${to.top - bounds.top - root.clientTop + root.scrollTop}px`,
          width: `${to.width}px`, height: `${to.height}px`,
        });
        root.append(title);
        target = title;
        animations.push(node.animate([{ opacity: 0 }, { opacity: 0 }], timing));
        const highlight = { boxShadow: '0 0 0 3px #f4ac5380, 0 6px 14px #1014264d', backgroundColor: 'var(--color-bg-panel-header)' };
        animations.push(title.animate([
          { boxShadow: 'none', backgroundColor: 'transparent' },
          { ...highlight, offset: .35 }, { ...highlight, offset: .65 },
          { boxShadow: 'none', backgroundColor: 'transparent' },
        ], timing));
      }
      animations.push(target.animate([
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
          { opacity: 0, translate: `${-direction * 12}px 0` },
        ], { duration: 130, easing: 'ease-out', fill: 'forwards' });
        exit.onfinish = () => {
          copy.remove();
          if (!layer.childElementCount) layer.remove();
        };
        animations.push(exit);
      }
    }
    entries.forEach(node => {
      animations.push(node.animate([
        { opacity: 0, translate: `${direction * 16}px 0` },
        { opacity: 1, translate: '0 0' },
      ], { duration: 335, delay: 95, easing: enter, fill: 'backwards' }));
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
