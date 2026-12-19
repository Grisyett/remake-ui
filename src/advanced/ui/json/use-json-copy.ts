import { onScopeDispose, ref, shallowRef, type ShallowRef } from 'vue';

const COPY_FEEDBACK_MS = 1600;

async function writeClipboard(text: string, isCurrent: () => boolean): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!isCurrent()) return false;
    try { fallbackCopy(text); return true; } catch { return false; }
  }
}

function createFeedback<K>(duration: number) {
  const copied = ref(false);
  const copiedKey: ShallowRef<K | null> = shallowRef(null);
  const failed = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pendingWrite: Promise<boolean> | undefined;
  let request = 0;

  function reset(): void {
    clearTimeout(timer);
    copied.value = false;
    copiedKey.value = null;
    failed.value = false;
  }

  function cancel(): void {
    request += 1;
    reset();
  }
  onScopeDispose(cancel);

  async function run(textSource: () => string, success: (text: string) => void): Promise<void> {
    const current = ++request;
    reset();
    let text: string | undefined;
    try { text = textSource(); } catch { /* Serialization failed. */ }
    // A native write cannot be cancelled. Wait for it to settle before issuing
    // the latest request for this control, dropping superseded requests.
    if (pendingWrite) await pendingWrite;
    if (current !== request) return;
    let ok = false;
    if (text !== undefined) {
      pendingWrite = writeClipboard(text, () => current === request);
      ok = await pendingWrite;
      pendingWrite = undefined;
    }
    // A slow permission prompt can resolve after another attempt or after unmount.
    if (current !== request) return;
    timer = setTimeout(reset, duration);
    if (ok && text !== undefined) success(text);
    else failed.value = true;
  }

  return { copied, copiedKey, failed, run, cancel };
}

/** Timed clipboard feedback for one button, or a keyed group of buttons. */
export function useCopyFeedback<K = true>(duration = COPY_FEEDBACK_MS) {
  const { copied, copiedKey, failed, run, cancel } = createFeedback<K>(duration);
  const copy = (text: string) => run(() => text, () => { copied.value = true; });
  const copyKeyed = (key: K, text: string) => run(() => text, () => { copiedKey.value = key; });
  return { copied, copiedKey, failed, copy, copyKeyed, cancel };
}

/** Copy the full document independently of the currently rendered, bounded view. */
export function useJsonCopy(textSource: () => string, onCopy: (text: string) => void) {
  const { copied, failed, run, cancel } = createFeedback(COPY_FEEDBACK_MS);
  const copy = () => run(textSource, (text) => {
    copied.value = true;
    onCopy(text);
  });
  return { copied, failed, copy, cancel };
}

export function fallbackCopy(text: string): void {
  const focused = document.activeElement;
  const area = document.createElement('textarea');
  area.value = text;
  // Textareas normalize CRLF and CR. Never report a different draft as successfully copied.
  if (area.value !== text) throw new Error('Clipboard fallback would change line endings');
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  // Content outside an open modal is inert and cannot receive a selection.
  (focused?.closest('dialog[open]') ?? document.body).append(area);
  try {
    area.focus({ preventScroll: true });
    if (document.activeElement !== area) throw new Error('Cannot focus clipboard fallback');
    area.select();
    if (!document.execCommand('copy')) throw new Error('Copy failed');
  } finally {
    area.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}
