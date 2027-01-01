import { Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CountdownTimer } from '@/components/CountdownTimer';
import { DeadlineField, localInput } from '@/components/DeadlineField';
import { useCreateChallenge, useMyChallenges, useMyTeamInvites, useRespondTeamInvite, type TeamChallengeRow } from '@/lib/api/teams';
import { useFriendIds } from '@/lib/api/friends';
import { useProfiles } from '@/lib/api/goals';
import { useServerClock } from '@/hooks/useServerClock';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
const categories = ['Career', 'Fitness', 'Creative', 'Academic', 'Personal', 'Side Hustle', 'Mental Health'];
export function CircleChallenges() {
  const challenges = useMyChallenges(); const invites = useMyTeamInvites(); const respond = useRespondTeamInvite(); const now = useServerClock(); const senders = useProfiles((invites.data ?? []).map(i => i.sender_id)); const [creating, setCreating] = useState(false);
  if (creating) return <NewChallenge onClose={() => setCreating(false)} />;
  if (challenges.isLoading || invites.isLoading) return <LoadingState label="Loading challenges" />;
  if (challenges.isError || invites.isError) return <div className="p-5"><EmptyState message="Challenges couldn’t load." action={<Button variant="outline" onClick={() => { challenges.refetch(); invites.refetch(); }}>Try again</Button>} /></div>;
  const open = (challenges.data ?? []).filter(c => +new Date(c.deadline) > now); const past = (challenges.data ?? []).filter(c => +new Date(c.deadline) <= now).reverse();
  return <div className="space-y-8 px-5 py-6"><Button className="w-full" onClick={() => setCreating(true)}><Plus />Start a group challenge</Button>
    {!!invites.data?.length && <section><h2 className="font-display text-2xl">Invitations</h2><ul className="mt-3 divide-y divide-border border-y border-border">{invites.data.map(i => <li key={i.id} className="space-y-3 py-5"><p className="text-sm text-muted-foreground">@{senders.data?.[i.sender_id]?.username ?? 'A friend'} invited you to</p><p className="font-display text-2xl">{i.challenge?.title ?? 'A group challenge'}</p>{i.challenge && <p className="text-sm text-muted-foreground">{i.challenge.description && `${i.challenge.description} · `}Opens {new Date(i.challenge.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>}<div className="flex gap-2"><Button size="sm" disabled={respond.isPending} onClick={() => respond.mutate({ id: i.id, accept: true }, { onSuccess: () => toast.success('You’re in.'), onError: e => toast.error(friendlyError(e)) })}><Check />Join</Button><Button size="sm" variant="outline" disabled={respond.isPending} onClick={() => respond.mutate({ id: i.id, accept: false })}>Not this time</Button></div></li>)}</ul></section>}
    <section><h2 className="font-display text-2xl">In progress</h2><div className="mt-3">{open.length === 0 ? <EmptyState message="Commit to something together. Everyone’s receipts open at the same moment." /> : <Rows list={open} />}</div></section>
    {past.length > 0 && <section><h2 className="font-display text-2xl">Revealed</h2><div className="mt-3"><Rows list={past} revealed /></div></section>}</div>;
}
function Rows({ list, revealed = false }: { list: TeamChallengeRow[]; revealed?: boolean }) {
  return <ul className="divide-y divide-border border-y border-border">{list.map(c => <li key={c.id}><Link to="/group/$id" params={{ id: c.id }} className="flex min-h-16 items-center justify-between gap-4 py-4 hover:text-primary"><span className="min-w-0"><span className="block truncate font-display text-xl">{c.title}</span><span className="text-sm text-muted-foreground">{c.category}</span></span><span className="shrink-0">{revealed ? <Badge variant="revealed">Open</Badge> : <CountdownTimer target={+new Date(c.deadline)} size="sm" />}</span></Link></li>)}</ul>;
}
function NewChallenge({ onClose }: { onClose: () => void }) {
  const now = useServerClock(); const friends = useFriendIds(); const cards = useProfiles(friends.data); const create = useCreateChallenge();
  const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [category, setCategory] = useState('Personal'); const [deadline, setDeadline] = useState(''); const [invited, setInvited] = useState<string[]>([]); const [error, setError] = useState<string | null>(null);
  useEffect(() => { setDeadline(localInput(Date.now() + 7 * 86400000)); }, []);
  async function submit(e: FormEvent) { e.preventDefault(); if (!title.trim()) return setError('Give the challenge a title.'); if (!deadline || +new Date(deadline) <= now) return setError('Choose a deadline in the future.'); setError(null);
    try { await create.mutateAsync({ title: title.trim(), description: description.trim() || undefined, category, deadline: new Date(deadline).toISOString(), inviteeIds: invited }); toast.success('The challenge has started.'); onClose(); } catch (err) { setError(friendlyError(err)); } }
  return <form onSubmit={submit} className="space-y-6 px-5 py-6"><h2 className="font-display text-3xl">A group challenge</h2>
    <Field label="Title"><Input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} placeholder="Thirty days of drawing" required /></Field>
    <Field label="What is everyone committing to? (optional)"><Textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={1000} rows={3} /></Field>
    <Field label="Category"><Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></Field>
    <DeadlineField value={deadline} onChange={setDeadline} now={now} />
    <fieldset><legend className="mb-2 text-sm font-medium">Invite friends</legend>{friends.isLoading ? <LoadingState /> : friends.data.length === 0 ? <p className="text-sm text-muted-foreground">No friends yet. You can invite them later.</p> : <div className="flex flex-wrap gap-2">{friends.data.map(id => { const on = invited.includes(id); return <Button key={id} type="button" size="sm" variant={on ? 'default' : 'outline'} aria-pressed={on} onClick={() => setInvited(v => on ? v.filter(x => x !== id) : [...v, id])}>@{cards.data?.[id]?.username ?? 'friend'}</Button>; })}</div>}</fieldset>
    <p className="text-sm text-warning">The title and deadline can’t be changed once it starts.</p>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button loading={create.isPending}>Start the challenge</Button><Button type="button" variant="outline" disabled={create.isPending} onClick={onClose}>Cancel</Button></div></form>;
}
