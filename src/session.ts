// The running clock for a session. Pure, so it behaves the same in the app, on the Lock Screen and in tests.
import type { Step } from './plan.ts';

export type Phase = { i: number; prep: boolean; left: number; length: number }; // milliseconds
export type Cue = 'go' | 'rest';
export type Tick = { phase: Phase; cues: Cue[]; finished: boolean; slept: boolean };

/** A gap this long means iOS froze the app, so the session should wait rather than skip ahead. */
export const SLEPT = 5000;

export const begin = (steps: Step[], i: number, prep: boolean): Phase => {
  const length = (prep ? steps[i].prep : steps[i].hold) * 1000;
  return { i, prep, left: length, length };
};

export function advance(steps: Step[], phase: Phase, elapsed: number): Tick {
  if (elapsed > SLEPT) return { phase, cues: [], finished: false, slept: true };
  const cues: Cue[] = [];
  let p = phase, left = phase.left - elapsed;
  while (left <= 0) {
    if (p.prep) { p = begin(steps, p.i, false); cues.push('go'); }
    else if (p.i + 1 >= steps.length) return { phase: { ...p, left: 0 }, cues: ['rest'], finished: true, slept: false };
    else { p = begin(steps, p.i + 1, true); cues.push('rest'); }
    left += p.length;
  }
  return { phase: { ...p, left }, cues, finished: false, slept: false };
}
