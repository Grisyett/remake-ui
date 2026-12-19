import { onScopeDispose, ref } from 'vue';
import { useCopyFeedback } from '../json/use-json-copy';
import { formatLogEntries, type LogEntry } from './log-entries';

function downloadJson(text: string, filename: string): void {
  const link = document.createElement('a');
  if (!('download' in link)) throw new Error('Downloads unavailable');
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
  try {
    link.download = filename;
    link.href = url;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // The browser may read the blob asynchronously after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function useLogExport() {
  const clipboard = useCopyFeedback();
  const notice = ref('');
  const fallback = ref('');
  let request = 0;

  function resetExport(): void {
    request += 1;
    clipboard.cancel();
    notice.value = '';
    fallback.value = '';
  }
  onScopeDispose(resetExport);

  async function exportEntries(entries: readonly LogEntry[], filename?: string): Promise<void> {
    resetExport();
    if (!entries.length) return;
    const current = request;
    let text: string;
    try { text = formatLogEntries(entries); }
    catch { notice.value = 'logViewer.formatFailed'; return; }
    if (filename !== undefined) {
      try {
        downloadJson(text, filename || 'logs.json');
        notice.value = 'logViewer.downloaded';
      } catch {
        notice.value = 'logViewer.downloadFailed';
        fallback.value = text;
      }
      return;
    }

    await clipboard.copy(text);
    if (current !== request) return;
    if (clipboard.copied.value) notice.value = 'logViewer.copied';
    else {
      notice.value = 'logViewer.copyFailed';
      fallback.value = text;
    }
  }
  return { notice, fallback, exportEntries, resetExport };
}
