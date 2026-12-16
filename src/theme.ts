import type { Pos } from './data.ts';
export const C = { ink: '#1d110c', paper: '#fffaf0', soft: '#f6ecd9', mut: '#6d5d52', red: '#f2492f', sun: '#ffc233', note: '#ffe3a3', line: '#1d110c1f', white: '#fff' };
export const POS_COLOR: Record<Pos, string> = { sit: '#ffc233', stand: '#8fd0ff', kneel: '#ffb9d2', floor: '#ff9a76' };
export const F = { r: 'Gabarito_400Regular', m: 'Gabarito_500Medium', b: 'Gabarito_700Bold', x: 'Gabarito_900Black' };
/** mix ink into a background colour */
export const tint = (bg: string, amount: number) => {
  const n = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return 'rgb(' + [1, 3, 5].map((i) => Math.round(n(C.ink, i) * amount + n(bg, i) * (1 - amount))).join(',') + ')';
};
