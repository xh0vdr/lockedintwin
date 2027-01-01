import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
const MINUTE = 60_000; const DAY = 86_400_000;
const presets = [['5 minutes', 5 * MINUTE], ['1 hour', 60 * MINUTE], ['1 day', DAY], ['1 week', 7 * DAY], ['2 weeks', 14 * DAY], ['30 days', 30 * DAY]] as const;
/** The value a date-and-time box takes, in the device's own timezone. Rounds up, so "5 minutes" is never less. */
export function localInput(ms: number) { const up = Math.ceil(ms / MINUTE) * MINUTE; return new Date(up - new Date(up).getTimezoneOffset() * MINUTE).toISOString().slice(0, 16); }
export function DeadlineField({ value, onChange, now }: { value: string; onChange: (value: string) => void; now: number }) {
  const date = value ? new Date(value) : null;
  return <div className="space-y-4"><fieldset><legend className="mb-2 text-sm font-medium">Opens in</legend><div className="flex flex-wrap gap-2">{presets.map(([label, ms]) => { const on = value === localInput(now + ms); return <Button key={label} type="button" size="sm" variant={on ? 'default' : 'outline'} aria-pressed={on} onClick={() => onChange(localInput(now + ms))}>{label}</Button>; })}</div><p className="mt-2 text-sm text-muted-foreground">Want to see how it works first? Five minutes gives you a real lock and a real reveal.</p></fieldset>
    <Field label="Exact opening date and time" hint={date && !Number.isNaN(+date) ? `${date.toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}, your time (${Intl.DateTimeFormat().resolvedOptions().timeZone}).` : 'Choose when everything opens.'}><Input type="datetime-local" value={value} onChange={e => onChange(e.target.value)} required /></Field></div>;
}
