// Lock Screen support exists only on iPhone; see lockScreen.ios.ts. Everywhere else this does nothing.
export type Now = { id: string; title: string; detail: string; left: number; length: number; paused: boolean };
export type LockScreen = { show: (now: Now) => void; finish: (title: string) => void; close: () => void };
export function openLockScreen(_ids: string[], _now: Now): LockScreen { return { show() {}, finish() {}, close() {} }; }
export function onLockScreenButton(_run: (target: string) => void): () => void { return () => {}; }
export function clearLockScreen() {}
