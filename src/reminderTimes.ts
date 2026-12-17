// Which notifications a routine needs. No phone code in here, so it can be tested alone.
export const MAX_TIMES = 6;
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_TIMES: Record<number, string[]> = { 1: ['18:00'], 2: ['10:00', '16:00'], 3: ['08:00', '13:00', '19:00'] };

export type Reminder = { key: string; hour: number; minute: number; weekday?: number }; // weekday: 1 is Sunday, as iOS counts

export function planReminders(id: string, times: string[], days: number[] = EVERY_DAY): Reminder[] {
  return [...new Set(times)].slice(0, MAX_TIMES).flatMap((t) => {
    const [hour, minute] = t.split(':').map(Number);
    if (days.length === 7) return [{ key: `${id}-${t}`, hour, minute }];
    return days.map((d) => ({ key: `${id}-${t}-${d}`, hour, minute, weekday: d + 1 }));
  });
}

/** A sensible next time to offer: two hours after the last one, staying within the day. */
export function nextTime(times: string[]): string {
  let h = times.length ? Number([...times].sort()[times.length - 1].split(':')[0]) + 2 : 18;
  for (let i = 0; i < 24; i++, h++) { const t = `${String(h % 24).padStart(2, '0')}:00`; if (h % 24 >= 7 && h % 24 <= 21 && !times.includes(t)) return t; }
  return '12:00';
}

/** "16:30" as "4:30 PM" */
export function clock(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
