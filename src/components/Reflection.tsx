import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useAuth } from '@/hooks/useAuth';
import { useProfiles } from '@/lib/api/goals';
import { useReflections, useSaveReflection, type ReflectionInput } from '@/lib/api/reflections';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { LoadingState } from '@/components/ui/state';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
const outcomes = { completed: 'Completed', partial: 'Partially completed', not_completed: 'Not completed' } as const;
export function Reflection({ id, group = false, canWrite, title }: { id: string; group?: boolean; canWrite: boolean; title: string }) {
  const { user } = useAuth(); const q = useReflections(id, group); const save = useSaveReflection(id, group);
  const cards = useProfiles((q.data ?? []).map(r => r.user_id));
  const mine = q.data?.find(r => r.user_id === user?.id);
  const [form, setForm] = useState<ReflectionInput>({ outcome: 'partial', body: '', changed: '', learned: '', next_time: '', shared: false });
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (mine) setForm({ outcome: mine.outcome as ReflectionInput['outcome'], body: mine.body ?? '', changed: mine.changed ?? '', learned: mine.learned ?? '', next_time: mine.next_time ?? '', shared: mine.shared }); }, [mine]);
  return <section className="mt-8 border-t border-border pt-6">
    <h2 className="font-display text-3xl">How did it really go?</h2><p className="mt-2 text-sm text-muted-foreground">The receipts show your effort. Only you can say what you achieved.</p>
    {q.isLoading ? <LoadingState label="Loading reflections" /> : q.isError ? <Button variant="outline" onClick={() => q.refetch()}>Retry reflections</Button> : <>
    {(q.data ?? []).filter(r => !editing || r.user_id !== user?.id).map(r => <article className="my-4 border-l-2 border-primary pl-4" key={r.id}>
      <p className="text-sm text-muted-foreground">@{cards.data?.[r.user_id]?.username ?? 'member'} · {outcomes[r.outcome as keyof typeof outcomes]}{r.user_id === user?.id && !r.shared && ' · only you'}</p>
      {r.body && <p className="mt-2 whitespace-pre-wrap font-display text-2xl">{r.body}</p>}
      {(['changed','learned','next_time'] as const).map(k => r[k] && <p key={k} className="mt-3 whitespace-pre-wrap text-sm"><span className="text-muted-foreground">{k === 'changed' ? 'What changed' : k === 'learned' ? 'What I learned' : 'Next time'}: </span>{r[k]}</p>)}
    </article>)}
    {canWrite && (!mine || editing ? <form className="mt-5 space-y-4" onSubmit={async e => { e.preventDefault(); try { await save.mutateAsync(form); setEditing(false); toast.success('Reflection saved.'); } catch {} }}>
      <fieldset><legend className="mb-2 text-sm">Actual outcome</legend><div className="flex flex-wrap gap-2">{Object.entries(outcomes).map(([key, label]) => <Button key={key} type="button" aria-pressed={form.outcome === key} variant={form.outcome === key ? 'default' : 'outline'} onClick={() => setForm(v => ({ ...v, outcome: key as ReflectionInput['outcome'] }))}>{label}</Button>)}</div></fieldset>
      <Field label="Your reflection (optional)"><Textarea maxLength={2000} value={form.body} onChange={e => setForm(v => ({ ...v, body: e.target.value }))} placeholder="Compare where you started with where you are now." /></Field>
      <details><summary className="min-h-11 cursor-pointer text-sm text-primary">Go a little deeper</summary><div className="space-y-4 pt-3">{(['changed','learned','next_time'] as const).map(k => <Field key={k} label={k === 'changed' ? 'What changed?' : k === 'learned' ? 'What did you learn?' : 'What would you do differently?'}><Textarea maxLength={2000} value={form[k]} onChange={e => setForm(v => ({ ...v, [k]: e.target.value }))} /></Field>)}</div></details>
      <label className="flex min-h-11 items-center justify-between gap-4 text-sm">Share with this commitment’s reveal audience<Switch checked={form.shared} onCheckedChange={shared => setForm(v => ({ ...v, shared }))} /></label>
      {save.isError && <p role="alert" className="text-sm text-destructive">{friendlyError(save.error)}</p>}
      <Button loading={save.isPending}>Save reflection</Button>{mine && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}
    </form> : <Button variant="outline" onClick={() => setEditing(true)}>Edit reflection</Button>)}
    {canWrite && <Button asChild className="mt-4" variant="ghost"><Link to="/create" search={{ followup: title }}>Begin a follow-up commitment →</Link></Button>}
    </>}
  </section>;
}
