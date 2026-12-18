// Turns what someone typed into a routine, then into a timed session. No UI in here, so it can be tested alone.
import { ACTIVITIES, DESK_BREAKS, DOSE, LIFT_PARTS, ISSUES, LIB, LIMITS, POSITIONS, STOP, STRETCHES, T, WARN } from './data.ts';
import type { Dose, Issue, Limit } from './data.ts';

export type Feel = 'Looser' | 'Same' | 'Worse';
export type Plan = {
  id: string; title: string; issue: string; why: string; note: string;
  limits: string[]; cap: number; mins: number; dose: Dose; pool: string[];
  days: string[]; today: { date: string; count: number } | null;
  level: -1 | 0 | 1; feel: { date: string; value: Feel } | null;
  reminders: string[]; // "HH:MM", empty when off
  when?: 'pre' | 'post' | 'desk'; // a warm-up or cool-down for an activity, or short desk breaks, rather than a daily routine
  hours?: [number, number]; // desk breaks: start and end of the workday, in hours
  activity?: string; // ACTIVITIES key
  parts?: string[]; // lifting: LIFT_PARTS keys trained that day
  remindDays?: number[]; // 0 is Sunday; missing means every day
};
export type Item = { id: string; key: boolean; rounds: number; hold: number };
export type Step = { id: string; hold: number; side: '' | 'Left side' | 'Right side'; round: number; rounds: number; prep: number };
export type Result = { ok: true; plan: Plan } | { ok: false; message: string };

const SETUP = 12, PREP = 6, REST = 10;
export const REP = 5; // seconds per slow rep

export const isMoving = (id: string) => T.dyn.has(id);
/** warm-up moves run for a time, at an easy pace that builds, rather than as slow reps */
export const isWarmUp = (id: string) => T.warm.has(id);
const sides = (id: string) => (LIB[id].two ? 2 : 1);
// a longer pause the first time, to get into position
const gap = (id: string, round: number, second = false) => (round > 1 ? (LIB[id].two ? PREP : REST) : second ? PREP : SETUP);

export const limitsFor = (text: string, chosen: string[]) => LIMITS.filter((l) => chosen.includes(l[0]) || l[2].test(text));
export function allowed(limits: Limit[]) {
  return (id: string) => limits.every(([, , , r]) =>
    r.keep?.split(' ').includes(id) ||
    !(r.p?.includes(LIB[id].pos) || LIB[id].loads.some((a) => r.j?.includes(a)) || r.m?.some((m) => T[m].has(id)) || r.x?.includes(id)));
}

/** What the builder saves: picked issue names, then the person's own words, joined with "; ". */
export const joinIssue = (picked: string[], text: string) => [...picked, text.trim()].filter(Boolean).join('; ');
const byName = (n: string) => ISSUES.find((i) => i.name.toLowerCase() === n.trim().toLowerCase());
export function splitIssue(issue: string) {
  const parts = issue.split(/\s*;\s*/).filter(Boolean);
  return { picked: parts.filter((x) => byName(x)).map((x) => byName(x)!.name), text: parts.filter((x) => !byName(x)).join('; ') };
}
/** Picked issues come first, in the order picked (where it's tight, then the person's day), then matches from their own words. */
export function findIssues(text: string): Issue[] {
  const { picked, text: own } = splitIssue(text);
  const first = picked.map((n) => byName(n)!);
  const more = own ? ISSUES.filter((i) => !first.includes(i) && i.match.test(own)) : [];
  return [...first, ...more].slice(0, 4);
}

// The most easily irritated problem sets the dose when several are mentioned.
const CAREFUL = ['disc', 'sten', 'frozen', 'sciatic', 'nervehand', 'preg', 'arth', 'plantar', 'jaw', 'tendon', 'pelvic', 'back', 'neck'];
export function doseKey(issues: Issue[], limits: Limit[]) {
  const keys = issues.map((i) => i.dose);
  if (limits.some((l) => l[0] === 'preg')) return 'preg';
  return CAREFUL.find((k) => keys.includes(k)) ?? keys[0] ?? 'mob';
}

export function pickStretches(issues: Issue[], limits: Limit[]): string[] {
  const ok = allowed(limits), ids: string[] = [];
  const add = (id?: string) => { if (id && ok(id) && !ids.includes(id)) ids.push(id); };
  for (let i = 0; i < 12; i++) for (const issue of issues) add(issue.ids[i]);
  if (ids.length < 7) {
    const want = issues.flatMap((i) => i.ids).map((id) => LIB[id].areas[0]);
    const score = (id: string) => LIB[id].areas.reduce((s, a, k) => s + want.filter((w) => w === a).length / (k + 1), 0);
    STRETCHES.map((s) => s.id).filter((id) => !ids.includes(id) && ok(id) && score(id) > 0)
      .sort((a, b) => score(b) - score(a)).slice(0, 7 - ids.length).forEach(add);
  }
  if (ids.length < 4) ISSUES.find((i) => i.dose === 'gentle')!.ids.filter((id) => ok(id) && !ids.includes(id)).slice(0, 5 - ids.length).forEach(add);
  return ids.slice(0, 12);
}

const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

export const STOP_MESSAGE = 'What you describe needs medical care now, not stretching. Call your local emergency number (911 in the US) or go to urgent care.';
/** `said` is what the person typed on the home screen: it is checked for warning signs even after their picks change. */
export function makePlan(text: string, mins: number, chosen: string[], old?: Plan, said = ''): Result {
  const t = text.trim(), all = `${t} ${said}`;
  if (!t) return { ok: false, message: 'Pick where it feels tight, or describe it, first.' };
  if (STOP.test(all)) return { ok: false, message: STOP_MESSAGE };
  const issues = findIssues(t);
  if (!issues.length) return { ok: false, message: 'Can you name the body part? For example: stiff neck, tight hips, sore calves. You can also pick from Browse.' };
  const limits = limitsFor(t, chosen), pool = pickStretches(issues, limits);
  if (pool.length < 3) return { ok: false, message: 'Those limits rule out most stretches for this. Ask a physical therapist for moves that fit you, or change the limits.' };
  const notes = limits.map((l) => l[4]).filter(Boolean) as string[];
  if (WARN.test(all)) notes.unshift('Have a clinician check this before you stretch it.');
  return {
    ok: true,
    plan: {
      id: old?.id ?? Date.now().toString(36), title: issues[0].name, issue: t,
      why: issues.length > 1 ? `Covers ${list(issues.map((i) => i.name.toLowerCase()))}.` : '',
      note: notes.join(' '), limits: chosen, cap: Math.min(60, ...limits.map((l) => l[3].cap ?? 60)), mins,
      dose: DOSE[doseKey(issues, limits)], pool, days: old?.days ?? [], today: old?.today ?? null, level: 0, feel: null,
      reminders: old?.reminders ?? [], remindDays: old?.remindDays,
    },
  };
}

const cost = (x: Item) => { let s = 0; for (let r = 1; r <= x.rounds; r++) s += x.hold + gap(x.id, r) + (LIB[x.id].two ? x.hold + gap(x.id, r, true) : 0); return s; };
export const seconds = (a: Item[]) => a.reduce((s, x) => s + cost(x), 0);

/** The first three stretches get the full rounds, the next three one fewer, the rest are support. */
export function session(p: Plan): Item[] {
  if (p.when === 'desk') return deskSession(p);
  const [R, H, N] = p.dose, time = p.mins * 60;
  const want = (i: number) => Math.max(1, Math.min(4, Math.max(1, R - (i < 3 ? 0 : i < 6 ? 1 : 2)) + (p.level > 0 && i < 3 ? 1 : 0)));
  const a: Item[] = p.pool.map((id, i) => isMoving(id)
    ? { id, key: i < 3, rounds: Math.min(2, want(i)), hold: N * REP }
    : { id, key: i < 3, rounds: want(i), hold: Math.min(p.cap, H) });
  while (a.length > 3 && seconds(a) > time * 1.08) a.pop();
  for (let k = a.length - 1; k >= 0; k--) while (a[k].rounds > 1 && seconds(a) > time * 1.1) a[k].rounds--;
  for (let m = 2; m <= R; m++) for (const x of a)
      if (!isMoving(x.id) && x.rounds === m - 1 && seconds(a) + sides(x.id) * (x.hold + gap(x.id, m)) <= time * 1.04) x.rounds = m;
  for (let k = 0; k < 3; k++) for (const x of a)
      if (!isMoving(x.id) && x.hold + 5 <= p.cap && seconds(a) + 5 * x.rounds * sides(x.id) <= time * 1.02) x.hold += 5;
  // after a bad check-in: the same stretches, one round fewer and shorter holds
  if (p.level < 0) for (const x of a) { x.rounds = Math.max(1, x.rounds - 1); x.hold = Math.max(10, x.hold - (isMoving(x.id) ? 2 * REP : 10)); }
  // a warm-up keeps its order: easy pulse-raisers first, sport-specific moves last
  return p.when === 'pre' ? a : a.sort((x, y) => POSITIONS.indexOf(LIB[x.id].pos) - POSITIONS.indexOf(LIB[y.id].pos));
}

export const steps = (p: Plan): Step[] => session(p).flatMap((x) =>
  Array.from({ length: x.rounds }, (_, r) => (LIB[x.id].two ? (['Left side', 'Right side'] as const) : ([''] as const))
    .map((side) => ({ id: x.id, hold: x.hold, side, round: r + 1, rounds: x.rounds, prep: gap(x.id, r + 1, side === 'Right side') }))).flat());

export const minutes = (p: Plan) => Math.max(1, Math.round(seconds(session(p)) / 60));
export const doseText = (x: Item) =>
  (x.rounds > 1 ? `${x.rounds} × ` : '') + (isWarmUp(x.id) ? `${x.hold} sec, keep moving` : isMoving(x.id) ? `${Math.round(x.hold / REP)} slow reps` : `${x.hold} sec`) + (LIB[x.id].two ? ' each side' : '');
/** The full walkthrough for one stretch, using the routine's dose when there is one. */
export function walkthrough(id: string, x?: { hold: number; rounds: number }): string[] {
  const l = LIB[id];
  return [
    ...l.steps,
    isWarmUp(id)
      ? `Keep going for ${x ? x.hold : 30 } seconds. Start small and build up`
      : isMoving(id)
      ? `Breathe steadily and do ${x ? `${Math.round(x.hold / REP)} slow reps` : '8 to 10 slow reps'}`
      : `Hold for ${x ? x.hold : '20 to 30'} seconds, breathing slowly. Ease off if the pull grows`,
    l.out,
    ...(l.two ? ['Change sides and repeat'] : []),
    ...(x && x.rounds > 1 ? [`Rest for a few breaths, then repeat until you’ve done ${x.rounds} rounds`] : []),
  ];
}
export const perDay = (n: number) => ['', 'Once', 'Twice', 'Three times'][n] + ' a day';
/** "Twice a day", or when a warm-up or cool-down is meant to be done. */
export const howOften = (p: Plan) => (p.when === 'pre' ? 'Right before you start' : p.when === 'post' ? 'Right after you finish' : p.when === 'desk' ? `${p.dose[3]} short breaks a workday` : perDay(p.dose[3]));

/** Which desk break is next: rotates through the areas, starting somewhere new each day. */
export function deskBreak(p: Plan, at = new Date()) {
  const day = Math.floor(at.getTime() / 864e5 - at.getTimezoneOffset() / 1440);
  for (let k = 0; k < DESK_BREAKS.length; k++) {
    const b = DESK_BREAKS[(day + doneToday(p) + k) % DESK_BREAKS.length], ids = b.ids.filter((id) => p.pool.includes(id));
    if (ids.length >= 2) return { name: b.name, ids };
  }
  return { name: 'Desk break', ids: p.pool.slice(0, 4) };
}
function deskSession(p: Plan): Item[] {
  const [, H, N] = p.dose, time = p.mins * 60, first = deskBreak(p);
  const item = (id: string, i: number): Item => ({ id, key: i < 2, rounds: 1, hold: isMoving(id) ? N * REP : Math.min(p.cap, H) });
  const a = first.ids.map(item);
  // a longer break borrows from the next area
  if (seconds(a) < time * 0.7) for (const id of p.pool) { if (seconds(a) >= time * 0.9) break; if (!a.some((x) => x.id === id) && !first.ids.includes(id)) a.push(item(id, a.length)); }
  while (a.length > 2 && seconds(a) > time * 1.1) a.pop();
  if (p.level < 0) for (const x of a) x.hold = Math.max(10, x.hold - (isMoving(x.id) ? 2 * REP : 10));
  return a;
}
/** Evenly spread break times across the workday, on the quarter hour. */
export function deskTimes(count: number, start: number, end: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const m = Math.round(((start + ((end - start) * (i + 1)) / (count + 1)) * 60) / 15) * 15;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  });
}
/** Short, rotating stretch breaks through a workday, with reminders. */
export function makeDeskPlan(count: number, hours: [number, number], mins: number, days: number[], chosen: string[], old?: Plan): Result {
  const limits = limitsFor('', chosen), ok = allowed(limits);
  const pool = DESK_BREAKS.flatMap((b) => b.ids).filter(ok);
  if (pool.length < 6) return { ok: false, message: 'Those limits rule out most desk stretches. Ask a physical therapist for moves that fit you, or change the limits.' };
  const notes = limits.map((l) => l[4]).filter(Boolean) as string[];
  const d = DOSE.deskbreak;
  return {
    ok: true,
    plan: {
      id: old?.id ?? Date.now().toString(36), title: 'Desk breaks', issue: 'Desk and computer work',
      why: 'A few minutes at a time through your workday. Each break works a different area, so the whole body gets a turn.',
      note: notes.join(' '), limits: chosen, cap: Math.min(60, ...limits.map((l) => l[3].cap ?? 60)), mins,
      dose: [d[0], d[1], d[2], count, d[4]], pool, days: old?.days ?? [], today: old?.today ?? null, level: old?.level ?? 0, feel: null,
      reminders: deskTimes(count, hours[0], hours[1]), remindDays: days, when: 'desk', hours,
    },
  };
}

/** A warm-up (pre) or cool-down (post) for a workout, practice or game. */
/** Takes from each list in turn, so every picked part gets its most useful moves first. */
const weave = (lists: string[][], max: number) => { const out: string[] = []; for (let i = 0; out.length < max && i < 6; i++) for (const l of lists) if (l[i] && !out.includes(l[i]) && out.length < max) out.push(l[i]); return out; };
/** A lifting warm-up or cool-down for the parts trained today. With none picked, the whole body. */
export function liftPool(parts: string[], when: 'pre' | 'post') {
  const picked = LIFT_PARTS.filter((x) => parts.includes(x.key)), use = picked.length ? picked : LIFT_PARTS;
  const lists = use.map((x) => (when === 'pre' ? x.pre : x.post));
  return when === 'pre' ? ['marchinplace', ...weave(lists, 9)] : weave(lists, 9);
}
export const readParts = (text: string) => LIFT_PARTS.filter((x) => x.match.test(text)).map((x) => x.key);
export const partsTitle = (parts: string[]) => { const n = LIFT_PARTS.filter((x) => parts.includes(x.key)).map((x) => x.name.toLowerCase()); return n.length && n.length < LIFT_PARTS.length ? list(n) : 'full body'; };

export function makeActivityPlan(key: string, when: 'pre' | 'post', mins: number, chosen: string[], old?: Plan, parts: string[] = []): Result {
  const a = ACTIVITIES.find((x) => x.key === key);
  if (!a) return { ok: false, message: 'Pick what you’re doing first.' };
  const limits = limitsFor('', chosen), ok = allowed(limits), lift = a.key === 'lift';
  const pool = (lift ? liftPool(parts, when) : when === 'pre' ? a.pre : a.post).filter(ok);
  if (pool.length < 3) return { ok: false, message: 'Those limits rule out most of this routine. Ask a physical therapist for moves that fit you, or change the limits.' };
  const notes = limits.map((l) => l[4]).filter(Boolean) as string[];
  return {
    ok: true,
    plan: {
      id: old?.id ?? Date.now().toString(36), title: lift ? `${when === 'pre' ? 'Before' : 'After'} lifting: ${partsTitle(parts)}` : `${when === 'pre' ? 'Before' : 'After'} ${a.short}`, issue: a.name,
      why: when === 'pre' ? 'A moving warm-up. Do it in the 15 minutes before you start, so you go in warm.' : 'A cool-down of easy holds, while your muscles are still warm.',
      note: notes.join(' '), limits: chosen, cap: Math.min(60, ...limits.map((l) => l[3].cap ?? 60)), mins,
      dose: DOSE[when === 'pre' ? 'warm' : 'cool'], pool, days: old?.days ?? [], today: old?.today ?? null, level: 0, feel: null,
      reminders: old?.reminders ?? [], remindDays: old?.remindDays, when, activity: a.key, ...(lift ? { parts } : {}),
    },
  };
}
export const findActivity = (text: string) => ACTIVITIES.find((a) => a.match.test(text));
/** "warm up before soccer" reads as a warm-up; "cool down after my run" as a cool-down. */
export const readWhen = (text: string): 'pre' | 'post' | null =>
  /\b(after|cool.?down|post.?(workout|game|run|practice))\b/i.test(text) ? 'post' : /\b(before|warm.?up|pre.?(workout|game|run|practice))\b/i.test(text) ? 'pre' : null;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
export const doneToday = (p: Plan) => (p.today?.date === dayKey() ? p.today.count : 0);
export function streak(p: Plan) { let n = 0, i = p.days.includes(dayKey()) ? 0 : 1; while (p.days.includes(dayKey(daysAgo(i++)))) n++; return n; }

export function completed(p: Plan): Plan {
  const d = dayKey();
  return { ...p, today: { date: d, count: doneToday(p) + 1 }, days: p.days.includes(d) ? p.days : [...p.days, d].slice(-400) };
}
export function checkIn(p: Plan, value: Feel): Plan {
  return { ...p, feel: { date: dayKey(), value }, level: value === 'Worse' ? -1 : value === 'Looser' && p.days.length >= 6 ? 1 : 0 };
}
export function swapFor(p: Plan, id: string): string | null {
  const l = LIB[id], ok = allowed(limitsFor(p.issue, p.limits));
  const score = (x: (typeof STRETCHES)[number]) => (x.areas[0] === l.areas[0] ? 3 : 0) + x.areas.filter((a) => l.areas.includes(a)).length + (x.pos === l.pos ? 0.5 : 0);
  const fits = (x: string) => (p.when === 'pre' ? isMoving(x) : p.when === 'post' ? !isMoving(x) : true);
  return STRETCHES.filter((x) => !p.pool.includes(x.id) && ok(x.id) && fits(x.id) && x.areas.some((a) => l.areas.includes(a))).sort((a, b) => score(b) - score(a))[0]?.id ?? null;
}
