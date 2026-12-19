import { expect, test } from 'bun:test';
import { effectScope } from 'vue';
import { useCopyFeedback, useJsonCopy } from '../src/advanced/ui/json/use-json-copy';

test('a rejected native write only attempts a fallback while the copy is current', async () => {
  const scope = effectScope();
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  let fallbackAttempts = 0;
  const completed: string[] = [];
  let text = 'pending';
  let reject!: (reason: Error) => void;
  try {
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {
      createElement() {
        fallbackAttempts++;
        throw Error('Unexpected fallback');
      },
    } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: (value: string) => {
        if (value === 'pending') return new Promise<void>((_, fail) => { reject = fail; });
        return Promise.resolve();
      },
    } });
    const feedback = scope.run(() => useJsonCopy(() => text, source => completed.push(source)))!;
    const first = feedback.copy();
    text = 'new';
    const second = feedback.copy();
    reject(Error('Denied'));
    await Promise.all([first, second]);
    expect(fallbackAttempts).toBe(0);
    expect(completed).toEqual(['new']);
    const exportFeedback = scope.run(() => useCopyFeedback())!;
    const pending = exportFeedback.copy('pending');
    exportFeedback.cancel();
    reject(Error('Denied'));
    await pending;
    expect(fallbackAttempts).toBe(0);
    expect(exportFeedback.failed.value).toBe(false);
    text = 'pending';
    const last = feedback.copy();
    scope.stop();
    reject(Error('Denied'));
    await last;
    expect(fallbackAttempts).toBe(0);
    expect(completed).toEqual(['new']);
  } finally {
    scope.stop();
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
    if (doc) Object.defineProperty(globalThis, 'document', doc);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('orders overlapping native writes and skips intermediate requests', async () => {
  const scope = effectScope();
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writes: string[] = [];
  let finish!: () => void;
  let value = '';
  try {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(text: string) {
        writes.push(text);
        if (text === 'first') await new Promise<void>(resolve => { finish = resolve; });
        value = text;
      },
    } });
    const feedback = scope.run(() => useCopyFeedback())!;
    const attempts = [feedback.copy('first'), feedback.copy('obsolete'), feedback.copy('last')];
    expect(writes).toEqual(['first']);
    finish();
    await Promise.all(attempts);
    expect(writes).toEqual(['first', 'last']);
    expect(value).toBe('last');
    expect(feedback.copied.value).toBe(true);
  } finally {
    scope.stop();
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});
