import type { InjectionKey, Ref } from 'vue';

export type SessionState = 'ok' | 'reconnecting' | 'expired' | 'unavailable';
export interface SessionRecovery {
  readonly state: Readonly<Ref<SessionState>>;
  readonly busy: Readonly<Ref<boolean>>;
  readonly pairUrl: string;
  report(state: SessionState): void;
  retryNow(): Promise<void>;
  dispose(): void;
}
export const sessionRecoveryKey: InjectionKey<SessionRecovery> = Symbol('session-recovery');
