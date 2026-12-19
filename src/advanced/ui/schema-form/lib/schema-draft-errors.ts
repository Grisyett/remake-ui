import { onScopeDispose, watch, type Ref } from 'vue';

/** Report the transition before a model update can remove the field in this tick. */
export function watchDraftError(message: Readonly<Ref<string>>, report: (message: string) => void) {
  watch(message, next => report(next), { flush: 'sync' });
  onScopeDispose(() => {
    if (message.value) report('');
  });
}

/** Reset the entire snapshot once when the form is replaced, before its fields dispose. */
export function useDraftErrors(report: (errors: Readonly<Record<string, string>>) => void) {
  const errors = new Map<string, string>();
  onScopeDispose(() => {
    if (!errors.size) return;
    errors.clear();
    report({});
  });
  return (key: string, message: string): void => {
    if (message) errors.set(key, message);
    else if (!errors.delete(key)) return;
    report(Object.fromEntries(errors));
  };
}
