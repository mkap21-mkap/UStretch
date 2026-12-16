// The six places on the home screen, and the issues each one opens.
import { ISSUES } from './data.ts';

export type Spot = { key: string; name: string; figure: string; title: string; issues: string[] };
const group = (g: string) => ISSUES.filter((i) => i.group === g).map((i) => i.name);
const GLUTES = ['Deep glute or piriformis pain', 'Outer hip or IT band', 'Sciatica'];

export const SPOTS: Spot[] = [
  { key: 'neck', name: 'Neck', figure: 'eartoshoulder', title: 'What’s up with your neck?', issues: group('Head and neck') },
  { key: 'shoulders', name: 'Shoulders', figure: 'crossbody', title: 'Shoulders, arms or hands?', issues: group('Shoulders and arms') },
  { key: 'back', name: 'Back', figure: 'catcow', title: 'What’s up with your back?', issues: group('Back') },
  { key: 'hips', name: 'Hips', figure: 'hipflexor', title: 'What’s up with your hips?', issues: group('Hips and pelvis').filter((n) => !GLUTES.includes(n)) },
  { key: 'legs', name: 'Legs', figure: 'wallcalf', title: 'Legs or feet?', issues: group('Legs and feet') },
  { key: 'glutes', name: 'Glutes', figure: 'lyingfour', title: 'What’s up with your glutes?', issues: GLUTES },
];
export const COMMON = ['Desk and computer work', 'Long drives or flights', 'On my feet all day', 'Morning stiffness', 'Unwinding before bed', 'Running', 'Weight training', 'All-over tightness'];
