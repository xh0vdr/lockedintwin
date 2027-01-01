import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Lock, LockOpen, Pin, PinOff, Send, Trash2 } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { Avatar } from '@/components/Avatar';
import { RevealPlayer } from '@/components/RevealPlayer';
import { Reflection } from '@/components/Reflection';
import { ReportButton } from '@/components/ReportButton';
import { fetchRevealedGoal } from '@/lib/reveal.functions';
import { useRevealComments, useAddRevealComment, useDeleteRevealComment, useTogglePin, useSetHighlight } from '@/lib/api/reveal';
import { useAuth } from '@/hooks/useAuth';
import { revealFormat } from '@/lib/domain/reveal';
import { friendlyError } from '@/lib/connection-error';
export const Route = createFileRoute('/reveal/$goalId')({ component: RevealScreen,
  head: () => ({ meta: [{ title: 'Reveal — LOCKEDIN' }, { name: 'description', content: 'Revisit the receipts of a commitment, in order or all at once.' }, { property: 'og:title', content: 'Reveal — LOCKEDIN' }, { property: 'og:description', content: 'Revisit the receipts of a commitment, in order or all at once.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
const fullDate = (iso: string) => new Date(iso).toLocaleDateString([], { dateStyle: 'medium' });
function RevealScreen() {
  const { goalId } = Route.useParams(); const fetcher = useServerFn(fetchRevealedGoal);
  const reveal = useQuery({ queryKey: ['reveal', goalId], queryFn: () => fetcher({ data: { goalId } }), refetchInterval: query => query.state.data?.revealed && !query.state.data.locked ? false : 1000 });
  const togglePin = useTogglePin(); const setHighlight = useSetHighlight(goalId);
  const [opened, setOpened] = useState<boolean | null>(null); const seenKey = `lockedin-opened-${goalId}`;
  useEffect(() => { setOpened(sessionStorage.getItem(seenKey) === '1'); }, [seenKey]);
  const open = () => { sessionStorage.setItem(seenKey, '1'); setOpened(true); window.scrollTo({ top: 0 }); };
  const back = <BackButton fallback="/drops" />;
  if (reveal.isLoading || opened === null) return <><TopBar title="Reveal" right={back} /><LoadingState label="Opening the reveal" /></>;
  const data = reveal.data;
  if (!data) return <><TopBar title="Reveal" right={back} /><div className="p-5"><EmptyState message="This reveal couldn’t load." action={<Button onClick={() => reveal.refetch()}>Try again</Button>} /></div></>;
  if (!data.revealed) return <><TopBar title="Reveal" right={back} /><div className="p-5"><EmptyState message={data.reason === 'not_shared' ? 'The owner hasn’t shared this reveal with you.' : 'Still sealed, or not shared with you. It opens at its deadline.'} action={<Button asChild variant="outline"><Link to="/drops">See your drops</Link></Button>} /></div></>;
  const { goal, posts, isOwner, locked } = data; const format = revealFormat(goal.format); const name = data.profile?.username ?? 'member';
  if (!locked && !opened) return <><TopBar title="Reveal" right={back} /><section className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
    <LockOpen className="h-14 w-14 animate-lock-seal text-primary" strokeWidth={1.2} aria-hidden />
    <p className="mt-8 text-sm text-muted-foreground">@{name} locked this on {fullDate(goal.created_at)}</p>
    <h2 className="mt-3 max-w-xl font-display text-5xl leading-[1.05]">{goal.title}</h2>
    <p className="mt-5 text-sm text-muted-foreground">It opened {fullDate(goal.deadline)} · {format.name}</p>
    <Button size="lg" className="mt-8" onClick={open}>Open the reveal</Button></section></>;
  return <div><TopBar title="Reveal" subtitle={locked ? 'Your private preview' : `Opened ${fullDate(goal.deadline)}`} right={<>{back}{isOwner && !locked && <Button variant="outline" size="icon" aria-pressed={goal.pinned} aria-label={goal.pinned ? 'Unpin from your profile' : 'Pin to your profile'} disabled={togglePin.isPending} onClick={() => togglePin.mutate({ goalId, pinned: !goal.pinned })}>{goal.pinned ? <PinOff /> : <Pin />}</Button>}</>} />
    <div className="mx-auto max-w-2xl px-5 py-7">
      <div className="flex flex-wrap items-center gap-2"><Link to={isOwner ? '/profile' : '/u/$username'} params={isOwner ? {} : { username: name }} className="flex min-h-11 items-center gap-2 text-sm font-medium"><Avatar name={name} url={data.profile?.avatar_url} size="sm" />@{name}</Link><Badge variant="category">{goal.category}</Badge><Badge variant="revealed">{format.name}</Badge>{goal.pinned && <Badge><Pin className="h-3 w-3" aria-hidden />Pinned</Badge>}</div>
      <h2 className="mt-4 font-display text-4xl leading-tight">{goal.title}</h2>
      {goal.why && <p className="mt-3 font-display text-xl text-muted-foreground">“{goal.why}”</p>}
      {locked && <p className="mt-5 flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />Only you can see this preview. Everyone else waits until {new Date(goal.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.</p>}
      {isOwner && goal.format === 'highlights' && posts.length > 0 && !posts.some(p => p.shared) && <p className="mt-5 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">You haven’t marked a highlight, so others {locked ? 'will see' : 'see'} nothing here. Mark the receipts you want to share.</p>}
      <div className="mt-7">{posts.length === 0 ? <EmptyState message={data.sealCount > 0 ? 'No highlights were chosen for this reveal.' : 'No receipts were sealed for this commitment.'} /> : <RevealPlayer posts={posts} format={goal.format} footer={isOwner && (goal.format === 'final' || goal.format === 'highlights') ? post => <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3"><span className="text-sm text-muted-foreground">{post.shared ? (locked ? 'Others will see this one' : 'Others can see this one') : 'Only you can see this one'}</span>{goal.format === 'highlights' && <Button size="sm" variant="outline" aria-pressed={post.isHighlight} loading={setHighlight.isPending} onClick={() => setHighlight.mutate({ postId: post.id, on: !post.isHighlight })}>{post.isHighlight ? 'Remove highlight' : 'Mark as highlight'}</Button>}</div> : undefined} />}</div>
      {!locked && <><Reflection id={goalId} title={goal.title} canWrite={isOwner} /><Comments goalId={goalId} />{!isOwner && <div className="mt-8"><ReportButton type="goal" id={goalId} userId={goal.user_id} /></div>}</>}
    </div>
  </div>;
}
function Comments({ goalId }: { goalId: string }) {
  const { user } = useAuth(); const comments = useRevealComments(goalId); const add = useAddRevealComment(goalId); const remove = useDeleteRevealComment(goalId); const [draft, setDraft] = useState('');
  async function submit(e: FormEvent) { e.preventDefault(); if (!draft.trim() || add.isPending) return; try { await add.mutateAsync(draft); setDraft(''); } catch { /* shown under the field */ } }
  return <section className="mt-10 border-t border-border pt-6"><h2 className="font-display text-3xl">Comments</h2>
    {comments.isLoading ? <LoadingState label="Loading comments" /> : comments.isError ? <Button variant="outline" className="mt-3" onClick={() => comments.refetch()}>Retry comments</Button> : <ul className="mt-4 space-y-4">{comments.data?.length === 0 && <li className="text-sm text-muted-foreground">No comments yet. A few honest words go a long way.</li>}
      {comments.data?.map(c => <li key={c.id} className="flex items-start gap-3"><Avatar name={c.author?.username} url={c.author?.avatar_url} size="sm" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">@{c.author?.username ?? 'member'} <span className="font-normal text-muted-foreground">· {fullDate(c.created_at)}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.body}</p></div>{user?.id === c.user_id ? <Button variant="ghost" size="icon" aria-label="Delete your comment" disabled={remove.isPending} onClick={() => remove.mutate(c.id)}><Trash2 /></Button> : <ReportButton type="comment" id={c.id} userId={c.user_id} compact />}</li>)}</ul>}
    <form onSubmit={submit} className="mt-6 space-y-3"><Field label="Add a comment" error={add.error ? friendlyError(add.error) : null}><Textarea value={draft} onChange={e => setDraft(e.target.value)} maxLength={500} rows={2} /></Field><Button disabled={!draft.trim()} loading={add.isPending}><Send />Post comment</Button></form>
  </section>;
}
