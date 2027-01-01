import { createFileRoute, Link } from '@tanstack/react-router';
import { Camera, ChevronRight, Loader2, Settings, Shield, Snowflake } from 'lucide-react';
import { useRef } from 'react';
import { TopBar } from '@/components/TopBar';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { CommitmentCard } from '@/components/CommitmentCard';
import { useMyGoals, useMyProfile } from '@/lib/api/goals';
import { useGoalPostCounts } from '@/lib/api/posts';
import { useVaultSummary } from '@/lib/api/drafts';
import { useSettings } from '@/lib/api/settings';
import { useIsAdmin } from '@/lib/api/admin';
import { useUploadAvatar, useUseStreakFreeze } from '@/lib/api/profile-settings';
import { useServerClock } from '@/hooks/useServerClock';
import { calendarWeek, commitmentState } from '@/lib/domain/commitment';
import { freezeState } from '@/lib/domain/streak';
import { friendlyError } from '@/lib/connection-error';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
export const Route = createFileRoute('/profile')({ component: Profile,
  head: () => ({ meta: [{ title: 'You — LOCKEDIN' }, { name: 'description', content: 'Your commitments, your real sealing days and the chapters worth keeping.' }, { property: 'og:title', content: 'You — LOCKEDIN' }, { property: 'og:description', content: 'Your commitments, your real sealing days and the chapters worth keeping.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
function Profile() {
  const now = useServerClock(); const profile = useMyProfile(); const goals = useMyGoals(); const counts = useGoalPostCounts(); const summary = useVaultSummary(); const settings = useSettings(); const isAdmin = useIsAdmin();
  const upload = useUploadAvatar(); const useFreeze = useUseStreakFreeze(); const fileRef = useRef<HTMLInputElement>(null);
  const active = goals.data.filter(g => commitmentState(g, now) === 'active'); const pinned = goals.data.filter(g => g.pinned && commitmentState(g, now) === 'revealed');
  const freeze = profile.data ? freezeState(profile.data, now) : { restorable: 0, available: false }; const week = calendarWeek(summary.data?.activity ?? [], now, settings.data?.timezone ?? 'UTC'); const streak = profile.data?.streak ?? 0;
  const facts = [['Open', summary.data?.active], ['Receipts', summary.data?.seals], ['Revealed', summary.data?.revealed], ['Reflections', summary.data?.reflections]] as const;
  async function restore() { try { await useFreeze.mutateAsync(); toast.success('Your streak is back. Seal something today to keep it going.'); } catch { /* shown below */ } }
  return <div><TopBar title="You" subtitle={profile.data ? `@${profile.data.username}` : undefined} right={<Button asChild variant="outline" size="icon"><Link to="/settings" aria-label="Settings"><Settings /></Link></Button>} />
    <div className="space-y-9 px-5 py-7">
      <header className="flex items-center gap-4"><button type="button" onClick={() => fileRef.current?.click()} className="relative shrink-0 rounded-full" aria-label="Change your profile photo" disabled={upload.isPending}><Avatar name={profile.data?.username} url={profile.data?.avatar_url} size="lg" /><span className="absolute -bottom-1 -right-1 rounded-full border border-border bg-background p-2">{upload.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}</span></button><input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) upload.mutate(f, { onSuccess: () => toast.success('Photo updated.'), onError: err => toast.error(friendlyError(err)) }); e.target.value = ''; }} />
        <div className="min-w-0"><h2 className="truncate font-display text-4xl leading-tight">{profile.data?.display_name || profile.data?.username || '…'}</h2><p className="text-sm text-muted-foreground">Building, quietly.</p></div></header>
      <section aria-labelledby="week"><div className="flex items-baseline justify-between gap-3"><h3 id="week" className="font-display text-2xl">Your last seven days</h3><p className="text-sm text-muted-foreground">{streak > 0 ? `${streak}-day streak` : 'No streak right now'}</p></div>
        {summary.isLoading ? <LoadingState /> : summary.isError ? <Button variant="outline" className="mt-3" onClick={() => summary.refetch()}>Retry your activity</Button> : <ol className="mt-4 grid grid-cols-7 gap-2">{week.map(d => <li key={d.key} className="text-center"><span aria-hidden className={cn('flex aspect-square items-center justify-center rounded-xl border text-sm', d.filled ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground', d.today && !d.filled && 'border-dashed border-field')}>{Number(d.key.slice(8))}</span><span className="mt-1.5 block text-xs text-muted-foreground" aria-hidden>{d.today ? 'Today' : d.label}</span><span className="sr-only">{d.label} {d.key}: {d.filled ? 'sealed' : 'nothing sealed'}</span></li>)}</ol>}
        <p className="mt-3 text-sm text-muted-foreground">Filled days are days you sealed something. A missed day is just a day.</p>
        {freeze.restorable > 0 && <div className="mt-4 rounded-xl border border-border p-4"><p className="text-sm">Your {freeze.restorable}-day streak ended. {freeze.available ? 'A freeze brings it back. It adds no receipts.' : 'You already used this week’s freeze.'}</p>{freeze.available && <Button variant="outline" className="mt-3" loading={useFreeze.isPending} onClick={restore}><Snowflake />Use a freeze</Button>}{useFreeze.isError && <p role="alert" className="mt-2 text-sm text-destructive">{friendlyError(useFreeze.error)}</p>}</div>}
        {(profile.data?.bonus_freezes ?? 0) > 0 && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Snowflake className="h-4 w-4 text-primary" aria-hidden />{profile.data?.bonus_freezes} extra freeze{profile.data?.bonus_freezes === 1 ? '' : 's'} saved for later</p>}
      </section>
      <dl className="grid grid-cols-4 border-y border-border py-5">{facts.map(([label, value]) => <div key={label} className="text-center"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-display text-3xl">{value ?? '–'}</dd></div>)}</dl>
      {pinned.length > 0 && <section><h3 className="font-display text-2xl">Kept close</h3><div className="mt-4 grid gap-4 lg:grid-cols-2">{pinned.map(g => <CommitmentCard key={g.id} goal={g} now={now} mine count={counts.data?.[g.id] ?? 0} />)}</div></section>}
      <section><h3 className="font-display text-2xl">In progress</h3><div className="mt-4">{goals.isLoading ? <LoadingState /> : goals.isError ? <Button variant="outline" onClick={() => goals.refetch()}>Retry commitments</Button> : active.length === 0 ? <EmptyState message="Nothing is locked right now." action={<Button asChild><Link to="/create">Start a lock</Link></Button>} /> : <div className="grid gap-4 lg:grid-cols-2">{active.map(g => <CommitmentCard key={g.id} goal={g} now={now} mine count={counts.data?.[g.id] ?? 0} />)}</div>}</div></section>
      <nav aria-label="More about you" className="divide-y divide-border border-y border-border">{[['/history', 'Your archive', 'Every commitment and what you wrote about it'], ['/settings', 'Settings', 'Privacy, alerts, password and your data'], ['/welcome', 'How it works', 'Replay the one-minute sample']].map(([to, label, hint]) => <Link key={to} to={to} className="flex min-h-16 items-center justify-between gap-3 py-3"><span><span className="block text-sm font-medium">{label}</span><span className="text-sm text-muted-foreground">{hint}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /></Link>)}
        {isAdmin.data && <Link to="/admin" className="flex min-h-16 items-center justify-between gap-3 py-3"><span className="flex items-center gap-2 text-sm font-medium"><Shield className="h-4 w-4 text-primary" aria-hidden />Admin</span><ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden /></Link>}</nav>
    </div>
  </div>;
}
