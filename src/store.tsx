import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LIB } from './data';
import type { Plan } from './plan';
import { syncReminders } from './reminders';

const KEY = 'ustretch.v1';
type Draft = { text: string; said: string; picked: string[]; mins: number; limits: string[]; editing: string | null };
type Store = {
  ready: boolean; plans: Plan[]; draft: Draft; lastPlan: string | null; sound: boolean; music: boolean; track: string; pump: string;
  setDraft: (d: Partial<Draft>) => void; put: (p: Plan) => void; remove: (id: string) => void; restore: (p: Plan, at: number) => void;
  setLast: (id: string) => void; setSound: (on: boolean) => void; setMusic: (on: boolean) => void; setTrack: (key: string) => void; setPump: (key: string) => void;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
/** Screens stay blank, rather than jumping home, while they close after their routine is deleted. */
export function usePlanScreen(id?: string) { const plan = usePlan(id); const had = useRef(!!plan); return { plan, lost: !plan && !had.current }; }
export const usePlan = (id?: string) => useStore().plans.find((p) => p.id === id);

/** One routine of each kind is kept for now: the daily one, desk breaks, a warm-up and a cool-down. Newest first. */
export const slot = (p: Plan) => p.when ?? 'daily';
const latest = (a: Plan[]) => a.filter((p, i) => a.findIndex((q) => slot(q) === slot(p)) === i);
const valid = (p: any): p is Plan => !!p?.id && Array.isArray(p.pool) && p.pool.length > 0 && p.pool.every((i: string) => LIB[i]) && Array.isArray(p.dose) && Array.isArray(p.days);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sound, setSound] = useState(true);
  const [music, setMusic] = useState(true);
  const [track, setTrack] = useState('drift');
  const [pump, setPump] = useState('pulse');
  const [lastPlan, setLast] = useState<string | null>(null);
  const [draft, setDraftState] = useState<Draft>({ text: '', said: '', picked: [], mins: 10, limits: [], editing: null });
  const writing = useRef(Promise.resolve());

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      const v = raw ? JSON.parse(raw) : null;
      if (v) { const all: Plan[] = (v.plans ?? []).filter(valid), kept = latest(all);
        for (const p of all) if (!kept.includes(p)) syncReminders(p.id, '', []);
        setPlans(kept); setSound(v.sound !== false); setMusic(v.music !== false); if (typeof v.track === 'string') setTrack(v.track); if (typeof v.pump === 'string') setPump(v.pump); setLast(v.lastPlan ?? null); }
    }).catch(() => {}).finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    const data = JSON.stringify({ plans, sound, music, track, pump, lastPlan });
    writing.current = writing.current.then(() => AsyncStorage.setItem(KEY, data)).catch(() => {});
  }, [ready, plans, sound, music, track, pump, lastPlan]);

  const setDraft = useCallback((d: Partial<Draft>) => setDraftState((s) => ({ ...s, ...d })), []);
  // a new routine replaces the older one of the same kind, and its reminders
  const put = useCallback((p: Plan) => setPlans((a) => {
    if (a.some((x) => x.id === p.id)) return a.map((x) => (x.id === p.id ? p : x));
    for (const x of a) if (slot(x) === slot(p)) syncReminders(x.id, '', []);
    return [p, ...a.filter((x) => slot(x) !== slot(p))];
  }), []);
  const remove = useCallback((id: string) => { setPlans((a) => a.filter((p) => p.id !== id)); syncReminders(id, '', []); }, []);
  const restore = useCallback((p: Plan, at: number) => { setPlans((a) => [...a.slice(0, at), p, ...a.slice(at)]); syncReminders(p.id, p.title, p.reminders, p.remindDays); }, []);
  const value = useMemo(() => ({ ready, plans, draft, lastPlan, sound, music, track, pump, setDraft, put, remove, restore, setLast, setSound, setMusic, setTrack, setPump }), [ready, plans, draft, lastPlan, sound, music, track, pump, setDraft, put, remove, restore]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
