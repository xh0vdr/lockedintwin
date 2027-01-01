import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Check, LogOut, Plus, Trash2, UserPlus } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CountdownTimer } from '@/components/CountdownTimer';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Encourage } from '@/components/Encourage';
import { Reflection } from '@/components/Reflection';
import { ReportButton } from '@/components/ReportButton';
import { RevealPlayer } from '@/components/RevealPlayer';
import { useAuth } from '@/hooks/useAuth';
import { useServerClock } from '@/hooks/useServerClock';
import { useIsAdmin, useAdminRemove } from '@/lib/api/admin';
import { useFriendIds } from '@/lib/api/friends';
import { useProfiles } from '@/lib/api/goals';
import { useReflections } from '@/lib/api/reflections';
import { useLeaveChallenge } from '@/lib/api/social';
import { useInviteToTeam, useTeamChallengeDetail } from '@/lib/api/teams';
import { fetchRevealedChallenge } from '@/lib/challenge.functions';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
export const Route = createFileRoute('/group/$id')({ component: ChallengeDetail,
  head: () => ({ meta: [{ title: 'Group challenge — LOCKEDIN' }, { name: 'description', content: 'A shared commitment, with everyone’s work kept sealed until the same moment.' }, { property: 'og:title', content: 'Group challenge — LOCKEDIN' }, { property: 'og:description', content: 'A shared commitment, with everyone’s work kept sealed until the same moment.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
const outcomes: Record<string, string> = { completed: 'Says: completed', partial: 'Says: partly completed', not_completed: 'Says: not completed' };
function ChallengeDetail() {
  const { id } = Route.useParams(); const nav = useNavigate(); const { user } = useAuth(); const now = useServerClock();
  const detail = useTeamChallengeDetail(id); const isAdmin = useIsAdmin(); const leave = useLeaveChallenge(id); const adminRemove = useAdminRemove();
  const [inviting, setInviting] = useState(false); const fetchReveal = useServerFn(fetchRevealedChallenge);
  const revealed = !!detail.data && +new Date(detail.data.challenge.deadline) <= now; const isMember = !!detail.data?.members.some(m => m.user_id === user?.id);
  const reveal = useQuery({ queryKey: ['challenge-reveal', id, revealed], queryFn: () => fetchReveal({ data: { challengeId: id } }), enabled: isMember });
  const reflections = useReflections(id, true); const waiting = detail.data?.invites.filter(i => i.status === 'pending') ?? []; const waitingCards = useProfiles(waiting.map(i => i.receiver_id));
  const back = <BackButton />;
  if (detail.isLoading) return <><TopBar title="Group challenge" right={back} /><LoadingState label="Loading the challenge" /></>;
  if (!detail.data) return <><TopBar title="Group challenge" right={back} /><div className="p-5"><EmptyState message={detail.isError ? 'This challenge couldn’t load.' : 'This challenge is private or no longer exists.'} action={detail.isError ? <Button onClick={() => detail.refetch()}>Try again</Button> : undefined} /></div></>;
  const { challenge, members, posts } = detail.data; const organiser = challenge.owner_id === user?.id; const nameOf = (uid: string) => members.find(m => m.user_id === uid)?.profile?.username ?? 'member';
  const sealedMembers = members.filter(m => m.sealCount > 0).length; const mine = members.find(m => m.user_id === user?.id);
  const receipts = (reveal.data?.posts ?? []).filter(p => revealed || p.user_id === user?.id).map(p => ({ ...p, author: nameOf(p.user_id) }));
  const goCircle = () => nav({ to: '/circle', search: { tab: 'challenges' } });
  return <div><TopBar title="Group challenge" subtitle={challenge.category} right={back} /><div className="mx-auto max-w-2xl space-y-8 px-5 py-7">
    <header><Badge variant={revealed ? 'revealed' : 'active'}>{revealed ? 'Revealed' : 'In progress'}</Badge><h2 className="mt-3 font-display text-4xl leading-tight">{challenge.title}</h2>{challenge.description && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{challenge.description}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-border py-4"><span className="text-sm text-muted-foreground">{revealed ? 'Opened' : 'Opens for everyone'} {new Date(challenge.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>{!revealed && <CountdownTimer target={+new Date(challenge.deadline)} size="md" />}</div>
      {!revealed && isMember && <Button asChild className="mt-5 w-full"><Link to="/create" search={{ challenge: id }}><Plus />Add my seal{mine && mine.sealCount > 0 ? ` · ${mine.sealCount} so far` : ''}</Link></Button>}
    </header>
    {revealed && <section><h3 className="font-display text-3xl">What everyone sealed</h3>{!isMember ? <p className="mt-3 text-sm text-muted-foreground">Only members can open these receipts.</p> : reveal.isLoading ? <LoadingState label="Opening the reveal" /> : reveal.isError ? <Button variant="outline" className="mt-3" onClick={() => reveal.refetch()}>Retry the reveal</Button> : receipts.length === 0 ? <EmptyState className="mt-4" message="Nobody added a receipt this time." /> : <div className="mt-5"><RevealPlayer posts={receipts} format="reel" /></div>}</section>}
    <section><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-display text-2xl">The group</h3><p className="text-sm text-muted-foreground">{sealedMembers} of {members.length} {members.length === 1 ? 'member has' : 'members have'} sealed something</p></div>{!revealed && isMember && <Button variant="outline" size="sm" onClick={() => setInviting(true)}><UserPlus />Invite friends</Button>}</div>
      <ul className="mt-4 divide-y divide-border border-y border-border">{members.map(m => { const name = m.profile?.username ?? 'member'; const latest = posts.filter(p => p.user_id === m.user_id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]; const outcome = reflections.data?.find(r => r.user_id === m.user_id)?.outcome;
        return <li key={m.user_id} className="flex flex-wrap items-center gap-3 py-4"><Avatar name={name} url={m.profile?.avatar_url} size="md" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">@{name}{m.user_id === user?.id && ' · you'}{m.user_id === challenge.owner_id && <span className="font-normal text-muted-foreground"> · organiser</span>}</p><p className="text-sm text-muted-foreground">{m.sealCount === 0 ? (revealed ? 'No receipts submitted' : 'No receipts yet') : `${m.sealCount} receipt${m.sealCount === 1 ? '' : 's'}`}{revealed && outcome && ` · ${outcomes[outcome]}`}</p></div>
          {!revealed && isMember && m.user_id !== user?.id && latest && <Encourage postId={latest.id} name={name} />}
          {!revealed && organiser && m.user_id !== user?.id && <ConfirmDialog trigger={open => <Button variant="ghost" size="sm" onClick={open}>Remove</Button>} title={`Remove @${name}?`} description="They lose access to this challenge and its reveal. Their receipts leave with them." confirmLabel="Remove from challenge" onConfirm={async () => { await leave.mutateAsync(m.user_id); toast.success(`@${name} was removed.`); }} />}</li>; })}
        {!revealed && waiting.map(i => <li key={i.id} className="flex items-center gap-3 py-4 text-sm text-muted-foreground"><Avatar name={waitingCards.data?.[i.receiver_id]?.username} size="md" />@{waitingCards.data?.[i.receiver_id]?.username ?? 'friend'} · invited, no answer yet</li>)}</ul>
      <p className="mt-3 text-sm text-muted-foreground">Receipts show effort. Only each member can say how it went.</p>
    </section>
    {!revealed && receipts.length > 0 && <section><h3 className="font-display text-2xl">Your own receipts</h3><p className="mb-4 mt-1 text-sm text-muted-foreground">Only you can see these before the deadline.</p><RevealPlayer posts={receipts.map(({ author: _author, ...p }) => p)} format="reel" /></section>}
    {revealed && isMember && <Reflection id={id} group canWrite title={challenge.title} />}
    <div className="flex flex-wrap gap-2 border-t border-border pt-5">
      {isMember && members.length > 1 && <ConfirmDialog trigger={open => <Button variant="ghost" size="sm" onClick={open}><LogOut />Leave challenge</Button>} title="Leave this challenge?" description={`You lose access to it, and your receipts are no longer shown to the group.${organiser ? ' The longest-standing member becomes the organiser.' : ''}`} confirmLabel="Leave challenge" onConfirm={async () => { await leave.mutateAsync(undefined); toast.success('You left the challenge.'); goCircle(); }} />}
      {!organiser && <ReportButton type="challenge" id={id} userId={challenge.owner_id} />}
      {isAdmin.data && !revealed && <ConfirmDialog trigger={open => <Button variant="destructive" size="sm" onClick={open}><Trash2 />Delete as admin</Button>} title="Delete this challenge for everyone?" description="Every member loses it. The reason is kept in the admin record." reasonLabel="Why are you deleting it?" confirmLabel="Delete challenge" onConfirm={async reason => { await adminRemove.mutateAsync({ type: 'challenge', id, reason }); goCircle(); }} />}
    </div>
  </div>
  <InviteDialog challengeId={id} taken={[...members.map(m => m.user_id), ...waiting.map(i => i.receiver_id)]} open={inviting} onOpenChange={setInviting} /></div>;
}
function InviteDialog({ challengeId, taken, open, onOpenChange }: { challengeId: string; taken: string[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const friends = useFriendIds(); const eligible = friends.data.filter(id => !taken.includes(id)); const cards = useProfiles(eligible); const invite = useInviteToTeam(); const [selected, setSelected] = useState<string[]>([]);
  async function send() { try { await invite.mutateAsync({ challengeId, userIds: selected }); toast.success(selected.length === 1 ? 'Invitation sent.' : 'Invitations sent.'); setSelected([]); onOpenChange(false); } catch { /* shown below */ } }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogTitle>Invite friends</DialogTitle><DialogDescription>They see the group once they accept. Everyone’s receipts stay sealed until the deadline.</DialogDescription>
    {friends.isLoading || (eligible.length > 0 && cards.isLoading) ? <LoadingState label="Loading friends" /> : eligible.length === 0 ? <EmptyState message={friends.data.length === 0 ? 'Add friends in Circle before inviting them.' : 'All of your friends are already in or invited.'} /> : <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">{eligible.map(fid => { const on = selected.includes(fid); return <Button key={fid} variant={on ? 'default' : 'outline'} aria-pressed={on} className="justify-between" onClick={() => setSelected(v => on ? v.filter(x => x !== fid) : [...v, fid])}>@{cards.data?.[fid]?.username ?? 'friend'}{on && <Check />}</Button>; })}</div>}
    {invite.isError && <p role="alert" className="text-sm text-destructive">{friendlyError(invite.error)}</p>}
    <Button disabled={selected.length === 0} loading={invite.isPending} onClick={send}>Send {selected.length || ''} invitation{selected.length === 1 ? '' : 's'}</Button></DialogContent></Dialog>;
}
