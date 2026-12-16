import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { addUserInteractionListener, after, widgetsDirectory, type LiveActivity } from 'expo-widgets';
import { LIB } from './data';
import type { LockScreen, Now } from './lockScreen';
import { PICTURES } from './pictures';
import SessionActivity, { type SessionProps } from './SessionActivity';
import { POS_COLOR } from './theme';

const fileFor = (id: string) => new File(widgetsDirectory, `stretch-${id}.png`);

// The Lock Screen can't read the app's own files, so each picture is copied to the shared folder first.
async function copyPictures(ids: string[]) {
  for (const id of new Set(ids)) {
    const to = fileFor(id);
    if (to.exists) continue;
    const a = await Asset.fromModule(PICTURES[id]).downloadAsync();
    if (a.localUri) await new File(a.localUri).copy(to);
  }
}
const picture = (id: string) => { try { const f = fileFor(id); return f.exists ? f.uri : ''; } catch { return ''; } };

function props(n: Now): SessionProps {
  const now = Date.now();
  return {
    name: n.title, detail: n.detail, color: POS_COLOR[LIB[n.id].pos], picture: picture(n.id),
    start: now - (n.length - n.left), end: now + n.left, left: Math.max(1, Math.ceil(n.left / 1000)), progress: 1 - n.left / n.length,
    state: n.paused ? 'paused' : 'running',
  };
}
// after this moment without an update, the Lock Screen asks the person to open the app
const stale = (n: Now) => (n.paused ? undefined : new Date(Date.now() + n.left + 8000));

export function clearLockScreen() {
  try { for (const a of SessionActivity.getInstances()) a.end('immediate').catch(() => {}); } catch {}
}

export function openLockScreen(ids: string[], first: Now): LockScreen {
  clearLockScreen();
  let activity: LiveActivity<SessionProps> | null = null, latest = first, closed = false;
  // updates go out one at a time, so an older one can never land last
  let queue: Promise<unknown> = Promise.resolve();
  const send = (run: (a: LiveActivity<SessionProps>) => Promise<void>) => { queue = queue.then(() => (activity ? run(activity) : undefined)).catch(() => {}); };
  const show = (n: Now) => { latest = n; if (!closed) send((a) => a.update(props(n), stale(n))); };
  try { activity = SessionActivity.start(props(first), undefined, stale(first)); } catch { /* turned off in Settings, or not supported */ }
  copyPictures(ids).then(() => { if (!closed && latest === first) show(latest); }).catch(() => {});
  return {
    show,
    finish: (title) => {
      if (closed) return;
      closed = true;
      send((a) => a.end(after(new Date(Date.now() + 5 * 60_000)), { ...props(latest), name: title, detail: 'Session done', state: 'done' }));
    },
    close: () => { if (closed) return; closed = true; send((a) => a.end('immediate')); },
  };
}

export function onLockScreenButton(run: (target: string) => void) {
  const sub = addUserInteractionListener((e) => run(e.target));
  return () => sub.remove();
}
