import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TopBar } from '@/components/TopBar';
import { CommitmentCard } from '@/components/CommitmentCard';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { Button } from '@/components/ui/button';
import { useGoals, useProfiles } from '@/lib/api/goals';
import { useGoalPostCounts } from '@/lib/api/posts';
import { useMyChallenges } from '@/lib/api/teams';
import { useServerClock } from '@/hooks/useServerClock';
import { commitmentState } from '@/lib/domain/commitment';
import { CountdownTimer } from '@/components/CountdownTimer';
export const Route = createFileRoute('/drops')({ validateSearch: (s: Record<string,unknown>): { tab?: string } => typeof s['tab'] === 'string' ? { tab: s['tab'] } : {}, component: Drops,
  head: () => ({ meta: [{ title: 'Drops — LOCKEDIN' }, { name: 'description', content: 'Upcoming, newly opened and historical reveals from your trusted circle.' }, { property: 'og:title', content: 'Drops — LOCKEDIN' }, { property: 'og:description', content: 'Return to the journey, not just its finish.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
function Drops() {
  const search = Route.useSearch(); const now = useServerClock(); const qc = useQueryClient(); const goals = useGoals(); const counts = useGoalPostCounts(); const teams = useMyChallenges();
  const tabs = { upcoming: 'Upcoming', new: 'Newly revealed', history: 'History', empty: 'No receipts' };
  const tab = search.tab && search.tab in tabs ? search.tab as keyof typeof tabs : 'upcoming';
  const revealed = (goals.data ?? []).filter(g => commitmentState(g,now) === 'revealed');
  const visible = (goals.data ?? []).filter(g => tab === 'upcoming' ? commitmentState(g,now) !== 'revealed' :
    tab === 'empty' ? commitmentState(g,now) === 'revealed' && !(counts.data?.[g.id] ?? 0) :
    commitmentState(g,now) === 'revealed' && (tab === 'new' ? now - +new Date(g.deadline) <= 7 * 86400000 : true));
  const cards = useProfiles(visible.map(g => g.user_id));
  const phaseKey = (goals.data ?? []).map(g => `${g.id}:${commitmentState(g,now)}`).join(',');
  useEffect(() => { qc.invalidateQueries({ queryKey:['reveal'] }); qc.invalidateQueries({ queryKey:['challenge-reveal'] }); },[phaseKey,qc]);
  return <div><TopBar title="Drops" subtitle="Every chapter has an opening." /><nav aria-label="Drop sections" className="flex flex-wrap gap-2 px-5 pt-5">{Object.entries(tabs).map(([key,label]) => <Button asChild key={key} variant={tab === key ? 'default' : 'outline'} size="sm"><Link to="/drops" search={{ tab:key }}>{label}</Link></Button>)}</nav>
    <section className="space-y-4 px-5 py-6"><h2 className="font-display text-3xl">{tabs[tab]}</h2><p className="text-sm text-muted-foreground">{tab === 'upcoming' ? 'The work stays quiet until its deadline.' : 'A receipt records effort. Reflection records the real outcome.'}</p>
      {goals.isLoading || counts.isLoading ? <LoadingState label="Loading drops" /> : goals.isError || counts.isError ? <EmptyState message="Drops couldn’t load." action={<Button onClick={() => { goals.refetch(); counts.refetch(); }}>Try again</Button>} /> : <>
        {!visible.length && <EmptyState message={tab === 'upcoming' ? 'No upcoming reveals. Start a commitment or join a challenge.' : tab === 'new' && revealed.length ? 'No reveals in the past week. Your older chapters are in History.' : 'Nothing in this section yet.'} />}
        <div className="grid gap-4 lg:grid-cols-2">{[...visible].sort((a,b) => tab === 'upcoming' ? a.deadline.localeCompare(b.deadline) : b.deadline.localeCompare(a.deadline)).map(g => <CommitmentCard key={g.id} goal={g} now={now} count={counts.data?.[g.id] ?? 0} username={cards.data?.[g.user_id]?.username} />)}</div>
      </>}
      <h2 className="pt-4 label-section">Group chapters</h2>{teams.isLoading ? <LoadingState /> : teams.isError ? <EmptyState message="Group chapters couldn’t load." action={<Button variant="outline" onClick={() => teams.refetch()}>Try again</Button>} /> : tab === 'empty' ? <p className="text-sm text-muted-foreground">Open a group to see each member’s receipts.</p> : (teams.data ?? []).filter(c => tab === 'upcoming' ? +new Date(c.deadline)>now : tab === 'new' ? +new Date(c.deadline)<=now && now - +new Date(c.deadline)<=7*86400000 : +new Date(c.deadline)<=now).map(c => <Link key={c.id} to="/group/$id" params={{ id:c.id }} className="flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"><span className="font-display text-xl">{c.title}</span><CountdownTimer target={+new Date(c.deadline)} size="sm" /></Link>)}
    </section>
  </div>;
}
