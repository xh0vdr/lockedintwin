import { createFileRoute, Link } from '@tanstack/react-router';
import { Check, MessageSquare, UserPlus } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CommitmentCard } from '@/components/CommitmentCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ReportButton } from '@/components/ReportButton';
import { useAuth } from '@/hooks/useAuth';
import { useServerClock } from '@/hooks/useServerClock';
import { useGoals } from '@/lib/api/goals';
import { useGoalPostCounts } from '@/lib/api/posts';
import { useProfileCard } from '@/lib/api/settings';
import { useBlockPerson, useBlocks } from '@/lib/api/social';
import { useFriendRequests, useRelationStatus, useRemoveFriend, useRespondFriendRequest, useSendFriendRequest } from '@/lib/api/friends';
import { commitmentState } from '@/lib/domain/commitment';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
export const Route = createFileRoute('/u/$username')({ component: PersonPage,
  head: () => ({ meta: [{ title: 'Profile — LOCKEDIN' }, { name: 'description', content: 'Someone in your circle, and what they have shared with you.' }, { property: 'og:title', content: 'Profile — LOCKEDIN' }, { property: 'og:description', content: 'Someone in your circle, and what they have shared with you.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
function PersonPage() {
  const { username } = Route.useParams(); const { user } = useAuth(); const now = useServerClock(); const card = useProfileCard(username); const person = card.data; const goals = useGoals(); const counts = useGoalPostCounts();
  const status = useRelationStatus(person?.id); const requests = useFriendRequests(); const send = useSendFriendRequest(); const respond = useRespondFriendRequest(); const remove = useRemoveFriend(); const block = useBlockPerson(); const blocks = useBlocks();
  const back = <BackButton />; const failed = { onError: (e: Error) => toast.error(friendlyError(e)) };
  if (card.isLoading || requests.isLoading) return <><TopBar title="Profile" right={back} /><LoadingState label="Loading profile" /></>;
  if (!person) return <><TopBar title="Profile" right={back} /><div className="p-5"><EmptyState message={card.isError ? 'This profile couldn’t load.' : 'Nobody here with that username.'} action={card.isError ? <Button onClick={() => card.refetch()}>Try again</Button> : undefined} /></div></>;
  const blocked = blocks.data?.some(b => b.blocked_id === person.id) ?? false; const me = person.id === user?.id; const row = requests.data?.find(r => r.sender_id === person.id && r.receiver_id === user?.id);
  const shared = (goals.data ?? []).filter(g => g.user_id === person.id); const open = shared.filter(g => commitmentState(g, now) !== 'revealed'); const revealed = shared.filter(g => commitmentState(g, now) === 'revealed').reverse();
  const list = (title: string, rows: typeof shared) => rows.length > 0 && <section><h3 className="font-display text-2xl">{title}</h3><div className="mt-4 grid gap-4 lg:grid-cols-2">{rows.map(g => <CommitmentCard key={g.id} goal={g} now={now} count={counts.data?.[g.id] ?? 0} />)}</div></section>;
  return <div><TopBar title={`@${person.username}`} right={back} /><div className="space-y-8 px-5 py-7">
    <header className="flex items-center gap-4"><Avatar name={person.username} url={person.avatar_url} size="lg" /><div className="min-w-0"><h2 className="truncate font-display text-4xl leading-tight">{person.display_name || person.username}</h2><p className="text-sm text-muted-foreground">{me ? 'This is how others see you' : blocked ? 'You blocked them' : status === 'friends' ? 'In your circle' : status === 'outgoing' ? 'Request sent' : status === 'incoming' ? 'Wants to join your circle' : status === 'declined' ? 'Your request wasn’t accepted' : 'Not in your circle'}</p></div></header>
    {me ? <Button asChild variant="outline"><Link to="/profile">Go to your page</Link></Button> : <div className="flex flex-wrap gap-2">
      {blocked ? <Button variant="outline" loading={block.isPending} onClick={() => block.mutate({ id: person.id, unblock: true }, failed)}>Unblock</Button>
        : status === 'friends' ? <><Button asChild><Link to="/messages/$friendId" params={{ friendId: person.id }}><MessageSquare />Message</Link></Button><ConfirmDialog trigger={o => <Button variant="outline" onClick={o}>Remove friend</Button>} title={`Remove @${person.username}?`} description="You both lose access to what you shared with each other. Becoming friends again doesn’t bring it back." confirmLabel="Remove friend" onConfirm={() => remove.mutateAsync(person.id)} /></>
        : status === 'incoming' && row ? <><Button loading={respond.isPending} onClick={() => respond.mutate({ id: row.id, accept: true }, failed)}><Check />Accept</Button><Button variant="outline" disabled={respond.isPending} onClick={() => respond.mutate({ id: row.id, accept: false }, failed)}>Decline</Button></>
        : status === 'outgoing' ? <Button variant="outline" loading={remove.isPending} onClick={() => remove.mutate(person.id, failed)}>Cancel request</Button>
        : status === 'none' && <Button loading={send.isPending} onClick={() => send.mutate(person.id, failed)}><UserPlus />Add to your circle</Button>}
    </div>}
    {!me && !blocked && (status === 'friends' ? <>{goals.isLoading ? <LoadingState /> : shared.length === 0 ? <EmptyState message={`@${person.username} hasn’t shared a commitment with you yet.`} /> : <>{list('In progress', open)}{list('Revealed', revealed)}</>}</> : <EmptyState message="You’ll see what they choose to share once you’re in each other’s circle." />)}
    {!me && <div className="flex flex-wrap gap-2 border-t border-border pt-5"><ReportButton type="user" id={person.id} userId={person.id} />{!blocked && <ConfirmDialog trigger={o => <Button variant="ghost" size="sm" onClick={o}>Block</Button>} title={`Block @${person.username}?`} description="They leave your circle, lose access to everything you shared, and can’t find or add you. They aren’t told." confirmLabel="Block" onConfirm={async () => { await block.mutateAsync({ id: person.id }); toast.success(`@${person.username} is blocked. You can undo this in Settings.`); }} />}</div>}
  </div></div>;
}
