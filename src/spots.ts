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
/** "Where does it feel tight?" when no body part was tapped. */
export const COMMON = ['Tension headaches', 'Stiff neck', 'Tight shoulders', 'Upper back tightness', 'Lower back stiffness', 'Tight hips', 'Tight hamstrings', 'Tight calves', 'Morning stiffness', 'All-over tightness'];
/** "What does your day look like?": habits and sports that load the body, so the routine can cover them too. */
export const DAY = ['Desk and computer work', 'On my feet all day', 'Long drives or flights', 'Lifting or yard work', 'Carrying a baby or feeding', 'Unwinding before bed', ...group('Sports')];
/** Every body-part issue, by area, for "Show every area". */
export const BODY_GROUPS = ['Head and neck', 'Shoulders and arms', 'Back', 'Hips and pelvis', 'Legs and feet', 'Life stages'].map((g) => ({ g, issues: group(g) }));
