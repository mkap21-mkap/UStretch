// Background music for sessions. All original and synthesised from scratch (no samples), so there is nothing to license:
// calm loops from scripts/make-music.py, upbeat warm-up loops from scripts/make-workout-music.py.
import type { Plan } from './plan';

export type Mood = 'calm' | 'pump';
export const TRACKS = [
  { key: 'drift', mood: 'calm', name: 'Drift', file: require('../assets/music/drift.m4a') },
  { key: 'tide', mood: 'calm', name: 'Tide', file: require('../assets/music/tide.m4a') },
  { key: 'glow', mood: 'calm', name: 'Glow', file: require('../assets/music/glow.m4a') },
  { key: 'pulse', mood: 'pump', name: 'Pulse', file: require('../assets/music/pulse.m4a') },
  { key: 'drive', mood: 'pump', name: 'Drive', file: require('../assets/music/drive.m4a') },
] as const;
/** Warm-ups get upbeat workout music; everything else gets calm music. */
export const moodFor = (p: Pick<Plan, 'when'>): Mood => (p.when === 'pre' ? 'pump' : 'calm');
const of = (mood: Mood) => TRACKS.filter((t) => t.mood === mood);
export const trackOf = (key: string, mood: Mood = 'calm') => of(mood).find((t) => t.key === key) ?? of(mood)[0];
export const nextTrack = (key: string, mood: Mood = 'calm') => { const a = of(mood); return a[(a.findIndex((t) => t.key === key) + 1) % a.length].key; };
export const volumeFor = (mood: Mood) => (mood === 'pump' ? 0.5 : 0.4);
