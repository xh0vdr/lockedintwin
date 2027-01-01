import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CountdownTimer } from '@/components/CountdownTimer';
import { useAuth } from '@/hooks/useAuth';
import { useServerClock } from '@/hooks/useServerClock';
import { useCommitment, useCommitmentReceipts, useViewers, useShareGoal } from '@/lib/api/commitments';
import { useLiveReceipts } from '@/lib/api/posts';
import { useFriendIds } from '@/lib/api/friends';
import { useProfiles } from '@/lib/api/goals';
import { commitmentState } from '@/lib/domain/commitment';
import { revealFormat } from '@/lib/domain/reveal';
import { Encourage } from '@/components/Encourage';
import { ReportButton } from '@/components/ReportButton';
import { friendlyError } from '@/lib/connection-error';
export const Route = createFileRoute('/lock/$id')({ component: Commitment,
head: () => ({ meta: [{ title: 'Commitment — LOCKEDIN' }, { name:'description', content:'A private timeline of your accepted progress and its reveal.' }, { property:'og:title', content:'Commitment — LOCKEDIN' }, { property:'og:description', content:'An honest journey, one receipt at a time.' }, { property:'og:type', content:'website' }, { name:'twitter:card', content:'summary' }] }) });
function Commitment() {
  const { id } = Route.useParams(); const { user } = useAuth(); const now = useServerClock(); const goal = useCommitment(id); const receipts = useCommitmentReceipts(id); const viewers = useViewers(id); const share = useShareGoal(id); const friends = useFriendIds(); const cards = useProfiles(friends.data); const [manage,setManage] = useState(false); useLiveReceipts();
  const mine = goal.data?.user_id === user?.id; const owner = useProfiles(goal.data && !mine ? [goal.data.user_id] : []);
  if (goal.isLoading) return <><TopBar title="Commitment" right={<BackButton fallback="/drops" />} /><LoadingState /></>;
  if (!goal.data) return <><TopBar title="Commitment" right={<BackButton fallback="/drops" />} /><div className="p-5"><EmptyState message={goal.isError ? 'This commitment couldn’t load.' : 'This commitment is private or unavailable.'} action={goal.isError ? <Button onClick={() => goal.refetch()}>Try again</Button> : undefined} /></div></>;
  const g = goal.data; const state = commitmentState(g,now); const latest = receipts.data?.at(-1);
  return <div><TopBar title="Commitment" subtitle={g.category} right={<BackButton fallback="/drops" />} /><div className="space-y-6 px-5 py-7">
    <p className="text-sm text-primary">{state === 'revealed' ? 'Revealed' : state === 'scheduled' ? 'Starts soon' : 'In progress'}</p><h2 className="font-display text-4xl">{g.title}</h2>{!mine && owner.data?.[g.user_id] && <Link to="/u/$username" params={{ username: owner.data[g.user_id].username }} className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">by @{owner.data[g.user_id].username}</Link>}{g.why && <p className="font-display text-2xl text-muted-foreground">“{g.why}”</p>}{g.description && <p className="whitespace-pre-wrap text-sm">{g.description}</p>}
    {g.success_criterion && <div><h3 className="label-section">What success looks like</h3><p className="mt-1 text-sm">{g.success_criterion}</p></div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-4"><span className="text-sm text-muted-foreground">Opens {new Date(g.deadline).toLocaleString()}</span><CountdownTimer target={+new Date(g.deadline)} size="sm" /></div>
    <p className="text-sm text-muted-foreground">{revealFormat(g.format).name} · {revealFormat(g.format).explains} Receipts show effort; only you can say what you achieved.</p>
    <div className="flex flex-wrap gap-2">{mine && state === 'active' && <Button asChild><Link to="/create" search={{ goal:id }}>Add seal</Link></Button>}{(mine ? state !== 'scheduled' : state === 'revealed') && <Button asChild variant="outline"><Link to="/reveal/$goalId" params={{ goalId:id }}>{state === 'revealed' ? 'Open reveal and reflect' : 'Preview my receipts'}</Link></Button>}{mine && <Button variant="ghost" onClick={() => setManage(v => !v)}>Manage audience</Button>}{!mine && state === 'active' && latest && <Encourage postId={latest.id} name={owner.data?.[g.user_id]?.username ?? 'them'} />}{!mine && <ReportButton type="goal" id={id} userId={g.user_id} />}</div>
    {manage && mine && <section className="space-y-3 rounded-2xl border border-border p-5"><h3 className="font-display text-2xl">People you trust</h3><p className="text-sm text-muted-foreground">Remove access at any time. Downloaded content cannot be recalled. Partners see progress only unless you allow the reveal.</p>{friends.isLoading || viewers.isLoading ? <LoadingState /> : friends.data.map(friend => { const v = viewers.data?.find(v => v.user_id === friend); return <div key={friend} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"><span className="text-sm">@{cards.data?.[friend]?.username ?? 'friend'}{v?.is_partner && ' · partner'}</span><div className="flex flex-wrap gap-1"><Button variant="outline" size="sm" disabled={share.isPending} onClick={() => share.mutate({ userId:friend, access:v?.access === 'reveal' ? 'progress' : 'reveal', partner:v?.is_partner ?? false })}>{v?.access === 'reveal' ? 'Reveal allowed' : v ? 'Progress only' : 'Share reveal'}</Button><Button variant="ghost" size="sm" disabled={share.isPending} onClick={() => share.mutate({ userId:friend, access:(v?.access ?? 'progress') as 'progress'|'reveal', partner:!v?.is_partner })}>{v?.is_partner ? 'Remove partner' : 'Make partner'}</Button>{v && <Button variant="ghost" size="sm" disabled={share.isPending} onClick={() => share.mutate({ userId:friend, access:'progress', partner:false, remove:true })}>Revoke</Button>}</div></div>; })}{share.isError && <p role="alert" className="text-sm text-destructive">{friendlyError(share.error)}</p>}</section>}
    <section><h3 className="font-display text-2xl">Commitment timeline</h3><p className="mt-2 text-sm text-muted-foreground">The story of your effort, with original acceptance times.</p><ol className="mt-5 border-l border-border pl-5"><li className="pb-5"><p className="text-sm">Commitment started</p><time className="text-xs text-muted-foreground">{new Date(g.created_at).toLocaleString()}</time></li>
      {receipts.isLoading ? <LoadingState /> : receipts.isError ? <Button variant="outline" onClick={() => receipts.refetch()}>Retry receipts</Button> : receipts.data?.map((p,i) => <li className="pb-5" key={p.id}><p className="text-sm">Receipt {i+1} · {state === 'revealed' ? 'Accepted' : 'Sealed'}</p><time className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</time><p className="mt-1 break-all font-mono text-xs text-muted-foreground">{p.id}</p></li>)}
      <li><p className="text-sm">{state === 'revealed' ? 'Reveal opened' : 'Reveal scheduled'}</p><time className="text-xs text-muted-foreground">{new Date(g.deadline).toLocaleString()}</time></li></ol>
    </section>
  </div></div>;
}
