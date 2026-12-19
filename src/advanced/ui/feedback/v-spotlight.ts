import type { ObjectDirective } from 'vue';

// One visual cutout shared by active targets. It never intercepts input or traps focus.
const active = new Set<HTMLElement>();
let overlay: HTMLDivElement | undefined;
let target: HTMLElement | undefined;
let resize: ResizeObserver | undefined;
let mutations: MutationObserver | undefined;
let frame: number | undefined;

function draw(): void {
  if (!overlay) return;
  target = undefined;
  // Native dialogs occupy the top layer and should not compete with a page highlight.
  if (!document.querySelector('dialog[open]')) {
    for (const element of Array.from(active).reverse()) {
      if (!element.isConnected) continue;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.right <= 0
        || rect.top >= window.innerHeight || rect.left >= window.innerWidth) continue;
      const style = getComputedStyle(element);
      if (style.visibility !== 'visible' || style.opacity === '0') continue;
      target = element;
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;
      overlay.style.borderRadius = style.borderRadius;
      overlay.style.setProperty('--spotlight-ring', style.getPropertyValue('--color-border-focus'));
      break;
    }
  }
  if (overlay.hidden !== !target) overlay.hidden = !target;
}

function schedule(): void {
  if (frame !== undefined) return;
  frame = window.requestAnimationFrame(() => {
    frame = undefined;
    draw();
  });
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') dismissSpotlight();
}

function onPointer(event: PointerEvent): void {
  if (target && !event.composedPath().includes(target)) dismissSpotlight();
}

function start(): void {
  overlay = document.createElement('div');
  overlay.className = 'rm-spotlight';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);
  window.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  window.addEventListener('keydown', onKey);
  window.addEventListener('pagehide', stop);
  document.addEventListener('pointerdown', onPointer, true);
  if (typeof ResizeObserver !== 'undefined') resize = new ResizeObserver(schedule);
  if (typeof MutationObserver !== 'undefined') {
    mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class'] });
  }
}

function stop(): void {
  window.removeEventListener('scroll', schedule, true);
  window.removeEventListener('resize', schedule);
  window.removeEventListener('keydown', onKey);
  window.removeEventListener('pagehide', stop);
  document.removeEventListener('pointerdown', onPointer, true);
  if (frame !== undefined) window.cancelAnimationFrame(frame);
  frame = undefined;
  resize?.disconnect();
  mutations?.disconnect();
  resize = undefined;
  mutations = undefined;
  overlay?.remove();
  overlay = undefined;
  target = undefined;
  active.clear();
}

function deactivate(element: HTMLElement): void {
  if (!active.delete(element)) return;
  resize?.unobserve(element);
  if (!active.size) stop();
  else draw();
}

function activate(element: HTMLElement): void {
  if (!active.size) start();
  active.add(element);
  resize?.observe(element);
  draw();
}

/** Dismiss until the binding changes from false to true again. */
export function dismissSpotlight(): void {
  if (target) deactivate(target);
}

export const vSpotlight: ObjectDirective<HTMLElement, boolean> = {
  mounted(element, binding) {
    if (binding.value) activate(element);
  },
  updated(element, binding) {
    if (binding.value === binding.oldValue) return;
    if (binding.value) activate(element);
    else deactivate(element);
  },
  beforeUnmount: deactivate,
};
