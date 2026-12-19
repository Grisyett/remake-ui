import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

type ElementRef<T> = Readonly<Ref<T | null>>;

/** The native control owns the text and selection. Only mark backgrounds are visible. */
export function useTemplateMirror(root: ElementRef<HTMLElement>, mirror: ElementRef<HTMLPreElement>) {
  const hovered = ref<number>();
  const field = () => root.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');

  function scroll() {
    const input = field();
    const layer = mirror.value;
    if (!input || !layer) return;
    layer.scrollTop = input.scrollTop;
    layer.scrollLeft = input.scrollLeft;
  }

  function sync() {
    const input = field();
    const layer = mirror.value;
    if (!input || !layer || !root.value) return;
    const rect = input.getBoundingClientRect();
    const parent = root.value.getBoundingClientRect();
    const css = getComputedStyle(input);
    for (const name of ['font', 'letter-spacing', 'text-align', 'padding', 'tab-size', 'word-spacing', 'direction']) {
      layer.style.setProperty(name, css.getPropertyValue(name));
    }
    const multiline = input.tagName === 'TEXTAREA';
    Object.assign(layer.style, {
      left: rect.left - parent.left + input.clientLeft + 'px',
      top: rect.top - parent.top + input.clientTop + 'px',
      width: input.clientWidth + 'px',
      height: input.clientHeight + 'px',
      whiteSpace: multiline ? 'pre-wrap' : 'pre',
      lineHeight: multiline ? css.lineHeight : input.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) + 'px',
    });
    scroll();
  }

  function hover(event: PointerEvent) {
    hovered.value = undefined;
    if (event.pointerType !== 'mouse' || event.target !== field() || !mirror.value) return;
    for (const mark of mirror.value.querySelectorAll('mark')) {
      for (const rect of mark.getClientRects()) {
        if (event.clientX >= rect.left && event.clientX <= rect.right
          && event.clientY >= rect.top && event.clientY <= rect.bottom) {
          hovered.value = Number(mark.dataset.start);
          return;
        }
      }
    }
  }

  let observer: ResizeObserver | undefined;
  onMounted(() => {
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(sync);
    observer.observe(root.value!);
    const input = field();
    if (input) observer.observe(input);
  });
  onBeforeUnmount(() => observer?.disconnect());

  return { field, sync, scroll, hover, hovered };
}
