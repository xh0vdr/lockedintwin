import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { TopBar } from '@/components/TopBar';
import { CommitmentCard } from '@/components/CommitmentCard';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { Button } from '@/components/ui/button';
import { DailyFeed } from '@/components/DailyFeed';
import { PullToRefresh } from '@/components/PullToRefresh';
import { useGoals, useMyProfile, useProfiles } from '@/lib/api/goals';
import { useGoalPostCounts, useGoalLatestSeals, useLiveReceipts } from '@/lib/api/posts';
import { useServerClock } from '@/hooks/useServerClock';
import { useAuth } from '@/hooks/useAuth';
import { commitmentState, needsCheckin } from '@/lib/domain/commitment';
import { useVaultSummary } from '@/lib/api/drafts';
export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): { tab?: string } => typeof s['tab'] === 'string' ? { tab: s['tab'] } : {}, component: Vault,
  head: () => ({ meta: [{ title: 'Vault — LOCKEDIN' }, { name: 'description', content: 'Your commitments, the work in progress and the next meaningful action.' }, { property: 'og:title', content: 'Your personal Vault — LOCKEDIN' }, { property: 'og:description', content: 'Post to commit, not to perform.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
});
function Vault() {
  const { user } = useAuth(); const now = useServerClock(); const qc = useQueryClient(); const search = Route.useSearch();
  const goals = useGoals(); const profile = useMyProfile(); const summary = useVaultSummary(); const counts = useGoalPostCounts(); const latest = useGoalLatestSeals(); useLiveReceipts();
  const mine = (goals.data ?? []).filter(g => g.user_id === user?.id); const active = mine.filter(g => commitmentState(g,now) === 'active');
  const scheduled = mine.filter(g => commitmentState(g,now) === 'scheduled'); const revealed = mine.filter(g => commitmentState(g,now) === 'revealed').sort((a,b) => b.deadline.localeCompare(a.deadline));
  const circle = (goals.data ?? []).filter(g => g.user_id !== user?.id).sort((a,b) => (latest.data?.[b.id] ?? '').localeCompare(latest.data?.[a.id] ?? ''));
  const cards = useProfiles(circle.map(g => g.user_id)); const daily = search.tab === 'daily';
  return <div><PullToRefresh onRefresh={async () => { await qc.invalidateQueries(); }} /><TopBar title="Vault" subtitle="Your work. Your timeline." />
    <section className="px-5 pt-7"><p className="text-sm text-muted-foreground">{profile.data ? `Welcome back, ${profile.data.display_name || profile.data.username}.` : 'Your personal space.'}</p><h2 className="mt-2 font-display text-4xl leading-tight">Small steps.<br /><span className="text-primary">Honest receipts.</span></h2>
      {summary.data && <p className="mt-3 text-sm text-muted-foreground">{summary.data.active} open commitment{summary.data.active === 1 ? '' : 's'} · {summary.data.seals} accepted receipts</p>}
    </section>
    <section className="space-y-4 px-5 pt-7"><div className="flex items-center justify-between gap-2"><h2 className="label-section">Your commitments</h2><Button asChild variant="ghost" size="sm"><Link to="/create">Start a lock →</Link></Button></div>
      {goals.isLoading || counts.isLoading ? <LoadingState label="Loading commitments" /> : goals.isError || counts.isError ? <EmptyState message="Your commitments couldn’t load." action={<Button variant="outline" onClick={() => { goals.refetch(); counts.refetch(); }}>Try again</Button>} /> : <>
        {!active.length && !scheduled.length && <EmptyState message={mine.length ? 'No open commitments. Revisit a reveal or begin the next chapter.' : 'Choose something that matters. Start a lock, then seal your first small step.'} action={mine.length ? <Button asChild><Link to="/create">Start a lock</Link></Button> : <div className="flex flex-wrap justify-center gap-2"><Button asChild><Link to="/welcome">Try a one-minute sample</Link></Button><Button asChild variant="outline"><Link to="/create">Start a lock</Link></Button></div>} />}
        <div className="grid gap-4 lg:grid-cols-2">{[...active,...scheduled].map(g => <CommitmentCard key={g.id} goal={g} now={now} mine count={counts.data?.[g.id] ?? 0} checkin={needsCheckin(g,latest.data?.[g.id],now)} />)}</div>
        {revealed.length > 0 && <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5"><p className="text-sm text-muted-foreground">{now - +new Date(revealed[0].deadline) < 7 * 86400000 ? 'Just opened' : 'Your latest reveal'}</p><h3 className="mt-1 font-display text-2xl">{revealed[0].title}</h3><Button asChild className="mt-3" variant="outline"><Link to="/reveal/$goalId" params={{ goalId: revealed[0].id }}>Open reveal and reflect</Link></Button></div>}
      </>}
    </section>
    <section className="space-y-4 px-5 py-8"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="label-section">From your circle</h2><nav aria-label="Vault activity" className="flex gap-1 rounded-full bg-secondary p-1">{[['seals','Commitments'],['daily','Daily']].map(([tab,label]) => <Button asChild key={tab} variant={(daily ? 'daily' : 'seals') === tab ? 'default' : 'ghost'} size="sm"><Link to="/" search={{ tab }} resetScroll={false}>{label}</Link></Button>)}</nav></div>
      {daily ? <DailyFeed scope="friends" /> : goals.isLoading || latest.isLoading ? <LoadingState label="Loading circle activity" /> : !circle.length ? <EmptyState message="No shared commitments yet. Add someone you trust to your circle." action={<Button asChild variant="outline"><Link to="/circle">Find friends</Link></Button>} /> : <div className="grid gap-4 lg:grid-cols-2">{circle.slice(0,10).map(g => <CommitmentCard key={g.id} goal={g} now={now} count={counts.data?.[g.id] ?? 0} username={cards.data?.[g.user_id]?.username} />)}</div>}
    </section>
  </div>;
}
