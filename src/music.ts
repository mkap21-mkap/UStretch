// Background music for sessions. Original loops made by scripts/make-music.py (synthesised, no samples), so there is nothing to license.
export const TRACKS = [
  { key: 'drift', name: 'Drift', file: require('../assets/music/drift.m4a') },
  { key: 'tide', name: 'Tide', file: require('../assets/music/tide.m4a') },
  { key: 'glow', name: 'Glow', file: require('../assets/music/glow.m4a') },
] as const;
export type Track = (typeof TRACKS)[number]['key'];
export const trackOf = (key: string) => TRACKS.find((t) => t.key === key) ?? TRACKS[0];
export const nextTrack = (key: string): Track => TRACKS[(TRACKS.findIndex((t) => t.key === key) + 1) % TRACKS.length].key;
export const MUSIC_VOLUME = 0.4;
