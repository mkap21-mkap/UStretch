import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTIVITIES, DESK_BREAKS, DOSE, LIFT_PARTS, ISSUES, LIB, LIMITS, SOURCES, STOP, STRETCHES, T } from '../src/data.ts';
import { figure } from '../src/figures.ts';
import { allowed, checkIn, completed, dayKey, deskBreak, deskTimes, findActivity, makeDeskPlan, readParts, isMoving, joinIssue, makeActivityPlan, readWhen, limitsFor, makePlan, minutes, session, splitIssue, steps, swapFor, type Plan } from '../src/plan.ts';
import { BODY_GROUPS, COMMON, DAY, readWords, SPOTS } from '../src/spots.ts';
import { clock, MAX_TIMES, nextTime, planReminders } from '../src/reminderTimes.ts';
import { advance, begin, SLEPT } from '../src/session.ts';

const plan = (text: string, mins = 10, limits: string[] = []): Plan => { const r = makePlan(text, mins, limits); assert.ok(r.ok, `${text}: ${r.ok ? '' : r.message}`); return r.plan; };

test('library is consistent', () => {
  assert.equal(new Set(STRETCHES.map((s) => s.id)).size, STRETCHES.length);
  for (const i of ISSUES) { assert.ok(DOSE[i.dose], i.name); for (const id of i.ids) assert.ok(LIB[id], `${i.name}: ${id}`); }
  for (const k in T) for (const id of T[k]) assert.ok(LIB[id], `${k}: ${id}`);
  assert.ok(SOURCES.every(([, u]) => u.startsWith('https://')));
});
test('every stretch has a full walkthrough', () => {
  for (const s of STRETCHES) {
    assert.ok(s.steps.length >= 5 && s.out && s.feel && s.avoid, s.id);
    for (const t of [...s.steps, s.out, s.feel, s.avoid]) assert.ok(/^[A-Z]/.test(t) && !/[.;|]$/.test(t), `${s.id}: ${t}`);
  }
});
test('every figure draws without bad numbers', () => {
  for (const s of STRETCHES) { const f = figure(s.id); assert.ok(f.length > 3, s.id); assert.ok(!JSON.stringify(f).match(/NaN|undefined|null,/), s.id); }
});
test('every issue builds a routine that fits the time, with and without each limit', () => {
  for (const i of ISSUES) for (const m of [5, 10, 15, 25]) { const n = minutes(plan(i.name, m)); assert.ok(n <= m * 1.2, `${i.name} ${m} -> ${n}`); }
  for (const i of ISSUES) for (const l of LIMITS) { const p = plan(i.name, 10, [l[0]]), ok = allowed(limitsFor(i.name, [l[0]])); assert.ok(p.pool.every(ok), `${l[0]} leaked into ${i.name}`); }
});
test('emergencies are never given a routine', () => {
  for (const t of ['worst headache of my life', 'stiff neck and fever', 'my calf is swollen and red', 'back pain and I lost bladder control', 'chest pain down my arm']) assert.equal(makePlan(t, 10, []).ok, false, t);
  for (const i of ISSUES) assert.ok(!STOP.test(i.name), i.name);
});
test('dose follows the issue', () => {
  assert.equal(plan('plantar fasciitis').dose[3], 3);
  assert.ok(plan('tight hamstrings').dose[1] > plan('frozen shoulder').dose[1]);
  assert.equal(plan('herniated disc and tight hips').dose, DOSE.disc);
});
test('check-ins change the next session', () => {
  let p = completed(plan('tight hips')); const before = steps(p).length;
  assert.ok(steps(checkIn(p, 'Worse')).length < before);
  assert.equal(checkIn(p, 'Looser').level, 0);
  p = { ...p, days: ['1', '2', '3', '4', '5', '6'] }; assert.equal(checkIn(p, 'Looser').level, 1);
});
test('swaps respect limits', () => {
  const p = plan('tight hips', 10, ['knee']), ok = allowed(limitsFor(p.issue, p.limits));
  for (const id of p.pool) { const to = swapFor(p, id); if (to) assert.ok(ok(to) && !p.pool.includes(to)); }
});
test('reminders match the chosen times and days', () => {
  assert.deepEqual(planReminders('x', ['07:45']), [{ key: 'x-07:45', hour: 7, minute: 45 }]);
  const week = planReminders('x', ['10:00', '16:30'], [1, 5]);
  assert.deepEqual(week.map((r) => [r.weekday, r.hour, r.minute]), [[2, 10, 0], [6, 10, 0], [2, 16, 30], [6, 16, 30]]);
  assert.equal(new Set(week.map((r) => r.key)).size, 4);
  assert.equal(planReminders('x', ['10:00', '10:00']).length, 1);
  let t: string[] = []; for (let i = 0; i < MAX_TIMES; i++) t = [...t, nextTime(t)];
  assert.equal(new Set(t).size, MAX_TIMES);
});
test('every spot and shortcut opens a real issue', () => {
  for (const x of SPOTS) { assert.ok(LIB[x.figure] && x.issues.length >= 3, x.key); for (const n of x.issues) assert.ok(ISSUES.some((i) => i.name === n), n); }
  for (const n of COMMON) assert.ok(ISSUES.some((i) => i.name === n), n);
  assert.deepEqual(['00:05', '12:00', '16:30'].map(clock), ['12:05 AM', '12:00 PM', '4:30 PM']);
});
test('the session clock keeps time, carries over, and waits after a freeze', () => {
  const s = steps(plan('tight hips'));
  let p = begin(s, 0, true), time = 0, done = false, cues = 0;
  while (!done) { const r = advance(s, p, 730); time += 730; p = r.phase; done = r.finished; cues += r.cues.length; assert.ok(time < 3_600_000); }
  const want = s.reduce((n, x) => n + (x.prep + x.hold) * 1000, 0);
  assert.ok(Math.abs(time - want) <= 730, `${time} vs ${want}`);
  assert.equal(cues, s.length * 2);
  const start = begin(s, 0, true), r = advance(s, start, SLEPT + 1);
  assert.ok(r.slept && r.phase === start);
});
test('picked areas lead, the day is added, and own words still count', () => {
  const r = makePlan(joinIssue(['Tight shoulders', 'Desk and computer work'], 'my hamstrings too'), 10, []);
  assert.ok(r.ok); const p = r.plan;
  assert.equal(p.title, 'Tight shoulders');
  assert.match(p.why, /desk and computer work/); assert.match(p.why, /hamstrings/);
  assert.ok(ISSUES.find((i) => i.name === 'Tight shoulders')!.ids.includes(p.pool[0]));
  assert.deepEqual(splitIssue(p.issue), { picked: ['Tight shoulders', 'Desk and computer work'], text: 'my hamstrings too' });
  for (const n of [...COMMON, ...DAY, ...BODY_GROUPS.flatMap((g) => g.issues)]) assert.ok(ISSUES.some((i) => i.name === n), n);
  assert.equal(makePlan(joinIssue([], ''), 10, []).ok, false);
  assert.equal(makePlan(joinIssue(['Stiff neck'], 'and a fever'), 10, []).ok, false);
});
test('words typed on the home screen pre-pick the builder', () => {
  const r = readWords('tension headaches from sitting at my desk all day, and my knee hurts');
  assert.equal(r.picked[0], 'Tension headaches');
  assert.ok(r.picked.includes('Desk and computer work'), r.picked.join());
  assert.deepEqual(r.limits, ['knee']);
  assert.deepEqual(readWords('blah').picked, []);
  // warning signs in what was typed still block a routine after the picks change
  assert.equal(makePlan('Stiff neck', 10, [], undefined, 'stiff neck and fever').ok, false);
});
test('warm-ups move, cool-downs hold, for every activity and limit', () => {
  for (const a of ACTIVITIES) {
    for (const id of [...a.pre, ...a.post]) assert.ok(LIB[id], `${a.key}: ${id}`);
    assert.ok(a.pre.every((id) => isMoving(id)), `${a.key} warm-up has a still hold`);
    assert.ok(a.post.every((id) => !isMoving(id)), `${a.key} cool-down has a moving stretch`);
    for (const when of ['pre', 'post'] as const) for (const m of [5, 10, 15]) {
      const r = makeActivityPlan(a.key, when, m, []); assert.ok(r.ok, a.key);
      const s = session(r.plan); assert.ok(minutes(r.plan) <= m * 1.2, `${a.key} ${when} ${m} -> ${minutes(r.plan)}`);
      if (when === 'pre') { assert.equal(s[0].id, r.plan.pool[0]); assert.ok(s.every((x) => x.rounds === 1)); }
    }
    for (const l of LIMITS) { const r = makeActivityPlan(a.key, 'pre', 10, [l[0]]); if (r.ok) assert.ok(r.plan.pool.every(allowed(limitsFor('', [l[0]]))), `${l[0]} leaked into ${a.key}`); }
  }
  assert.equal(readWhen('warm up before soccer practice'), 'pre');
  assert.equal(readWhen('cool down after my run'), 'post');
  assert.equal(findActivity('soccer practice')?.key, 'court');
  assert.equal(readWhen('tight hamstrings'), null);
});
test('desk breaks rotate, stay off the floor, fit the time and respect limits', () => {
  for (const b of DESK_BREAKS) for (const id of b.ids) { assert.ok(LIB[id], id); assert.ok(['sit', 'stand'].includes(LIB[id].pos), `${id} is on the floor`); }
  assert.deepEqual(deskTimes(4, 9, 17), ['10:30', '12:15', '13:45', '15:30']);
  const r = makeDeskPlan(5, [9, 17], 3, [1, 2, 3, 4, 5], []); assert.ok(r.ok); const p = r.plan;
  assert.equal(p.reminders.length, 5); assert.equal(planReminders(p.id, p.reminders, p.remindDays).length, 25);
  const seen = new Set<string>();
  for (let n = 0; n < 6; n++) {
    const q = { ...p, today: { date: dayKey(), count: n } }, s = session(q);
    seen.add(deskBreak(q).name); assert.ok(s.length >= 2 && minutes(q) <= 4, `break ${n}: ${minutes(q)} min`);
  }
  assert.equal(seen.size, 6);
  for (const m of [2, 5]) assert.ok(minutes({ ...p, mins: m }) <= m * 1.2, `${m} min`);
  for (const l of LIMITS) { const x = makeDeskPlan(4, [9, 17], 3, [1, 2, 3, 4, 5], [l[0]]); if (x.ok) assert.ok(x.plan.pool.every(allowed(limitsFor('', [l[0]]))), l[0]); }
});
test('lifting warm-ups follow the body parts trained today', () => {
  for (const x of LIFT_PARTS) { assert.ok([...x.pre, ...x.post].every((id) => LIB[id]), x.key); assert.ok(x.pre.every(isMoving), x.key); assert.ok(!x.post.some(isMoving), x.key); }
  const legs = makeActivityPlan('lift', 'pre', 10, [], undefined, ['legs', 'glutes']); assert.ok(legs.ok);
  assert.equal(legs.plan.title, 'Before lifting: legs and glutes'); assert.equal(legs.plan.pool[0], 'marchinplace');
  assert.ok(legs.plan.pool.includes('bodysquat') && !legs.plan.pool.includes('wallslide'));
  const upper = makeActivityPlan('lift', 'post', 10, [], undefined, ['chest', 'arms']); assert.ok(upper.ok);
  assert.ok(upper.plan.pool.includes('doorway') && upper.plan.pool.includes('triceps') && !upper.plan.pool.includes('standquad'));
  const all = makeActivityPlan('lift', 'pre', 10, []); assert.ok(all.ok); assert.match(all.plan.title, /full body/);
  assert.deepEqual(readParts('leg day, squats and some core'), ['legs', 'core']);
  assert.deepEqual(readParts('bench and triceps'), ['chest', 'arms']);
});
