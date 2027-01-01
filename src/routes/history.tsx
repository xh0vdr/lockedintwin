import { createFileRoute, Link } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CommitmentCard } from '@/components/CommitmentCard';
import { useGoalPostCounts } from '@/lib/api/posts';
import { useHistory, useMyReflections } from '@/lib/api/settings';
import { useServerClock } from '@/hooks/useServerClock';
import type { GoalRow } from '@/lib/api/goals';
import { OUTCOMES } from '@/lib/domain/commitment';
export const Route = createFileRoute('/history')({
  validateSearch: (s: Record<string, unknown>): { tab?: string; q?: string; page?: number } => ({ ...(s['tab'] === 'reflections' ? { tab: 'reflections' } : {}), ...(typeof s['q'] === 'string' && s['q'] ? { q: s['q'] } : {}), ...(Number(s['page']) > 1 ? { page: Math.floor(Number(s['page'])) } : {}) }),
  component: Archive,
  head: () => ({ meta: [{ title: 'Your archive — LOCKEDIN' }, { name: 'description', content: 'Every commitment you made, and what you wrote when it opened.' }, { property: 'og:title', content: 'Your archive — LOCKEDIN' }, { property: 'og:description', content: 'Every commitment you made, and what you wrote when it opened.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
function Archive() {
  const search = Route.useSearch(); const navigate = Route.useNavigate(); const now = useServerClock(); const tab = search.tab ?? 'commitments'; const page = search.page ?? 1; const q = search.q ?? '';
  const history = useHistory(page - 1, q); const counts = useGoalPostCounts(); const reflections = useMyReflections(); const pages = Math.max(1, Math.ceil((history.data?.count ?? 0) / 20));
  return <div><TopBar title="Your archive" subtitle="Nothing here is ranked." right={<BackButton fallback="/profile" />} /><div className="space-y-6 px-5 py-7">
    <nav aria-label="Archive sections" className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1">{[['commitments', 'Commitments'], ['reflections', 'Reflections']].map(([key, label]) => <Link key={key} to="/history" search={key === 'reflections' ? { tab: key } : {}} aria-current={tab === key ? 'page' : undefined} className={`flex min-h-11 items-center justify-center rounded-xl text-sm font-medium ${tab === key ? 'bg-background text-foreground' : 'text-muted-foreground'}`}>{label}</Link>)}</nav>
    {tab === 'commitments' ? <>
      <Field label="Find a commitment"><Input type="search" value={q} placeholder="Part of its title" onChange={e => navigate({ search: e.target.value ? { q: e.target.value } : {}, replace: true, resetScroll: false })} /></Field>
      {history.isLoading ? <LoadingState label="Loading your archive" /> : history.isError ? <EmptyState message="Your archive couldn’t load." action={<Button onClick={() => history.refetch()}>Try again</Button>} /> : !history.data?.rows.length ? <EmptyState message={q ? `Nothing matches “${q}”.` : 'Your first commitment will be kept here.'} action={q ? <Button variant="outline" onClick={() => navigate({ search: {} })}><Search />Show everything</Button> : <Button asChild><Link to="/create">Start a lock</Link></Button>} /> : <div className="grid gap-4 lg:grid-cols-2">{(history.data.rows as GoalRow[]).map(g => <CommitmentCard key={g.id} goal={g} now={now} mine count={counts.data?.[g.id] ?? 0} />)}</div>}
      {pages > 1 && <div className="flex items-center justify-between gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => navigate({ search: { ...(q ? { q } : {}), ...(page > 2 ? { page: page - 1 } : {}) } })}>Newer</Button><span className="text-sm text-muted-foreground">Page {page} of {pages}</span><Button variant="outline" disabled={page >= pages} onClick={() => navigate({ search: { ...(q ? { q } : {}), page: page + 1 } })}>Older</Button></div>}
    </> : reflections.isLoading ? <LoadingState label="Loading reflections" /> : reflections.isError ? <EmptyState message="Your reflections couldn’t load." action={<Button onClick={() => reflections.refetch()}>Try again</Button>} /> : !reflections.data?.length ? <EmptyState message="When a commitment opens, you can write how it really went. Those notes gather here." /> : <ul className="divide-y divide-border border-y border-border">{reflections.data.map(r => <li key={r.id} className="py-5"><p className="text-sm text-muted-foreground">{OUTCOMES[r.outcome as keyof typeof OUTCOMES]} · {new Date(r.created_at).toLocaleDateString([], { dateStyle: 'medium' })}</p><p className="mt-1 font-display text-2xl">{r.title}</p>{r.body && <p className="mt-2 whitespace-pre-wrap text-sm">{r.body}</p>}{r.goal_id ? <Link to="/reveal/$goalId" params={{ goalId: r.goal_id }} className="mt-1 inline-flex min-h-11 items-center text-sm text-primary">Open the reveal</Link> : r.challenge_id && <Link to="/group/$id" params={{ id: r.challenge_id }} className="mt-1 inline-flex min-h-11 items-center text-sm text-primary">Open the challenge</Link>}</li>)}</ul>}
  </div></div>;
}
