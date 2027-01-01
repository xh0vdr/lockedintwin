export type Lifecycle = 'scheduled' | 'active' | 'revealed';
export function commitmentState(c: { deadline: string; starts_at?: string }, now: number): Lifecycle {
  if (new Date(c.deadline).getTime() <= now) return 'revealed';
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return 'scheduled';
  return 'active';
}
export function dateKey(iso: string | number, timezone: string) {
  const p = new Intl.DateTimeFormat('en', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  return `${p.find(v => v.type === 'year')!.value}-${p.find(v => v.type === 'month')!.value}-${p.find(v => v.type === 'day')!.value}`;
}
/** How someone says a commitment went. Never derived from how much they sealed. */
export const OUTCOMES = { completed: 'Completed', partial: 'Partly completed', not_completed: 'Not completed' } as const;
/** The last seven calendar days in the person's timezone. `days` are the server's recorded sealing days (YYYY-MM-DD). */
export function calendarWeek(days: string[], now: number, timezone: string) {
  const today = dateKey(now, timezone);
  const end = new Date(today + 'T12:00:00Z');
  const recorded = new Set(days);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(end.getTime() - (6 - i) * 86400000);
    const key = day.toISOString().slice(0, 10);
    return { key, label: day.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }), today: key === today, filled: recorded.has(key) };
  });
}
export function needsCheckin(c: { checkin_every?: string }, last: string | undefined, now: number) {
  const days: Record<string, number> = { daily: 1, every_other: 2, weekly: 7 };
  const window = days[c.checkin_every ?? 'daily'];
  return !!window && (!last || now - +new Date(last) >= window * 86400000);
}
