import { createFileRoute, Link, type LinkProps } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { CalendarClock, Heart, Lock, MessageCircle, UserPlus, Users } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { useMarkAlertsRead, useNotifications } from '@/lib/api/notifications';
import { describeAlert } from '@/lib/domain/alerts';
import { cn } from '@/lib/utils';
export const Route = createFileRoute('/notifications')({ component: Alerts,
  head: () => ({ meta: [{ title: 'Alerts — LOCKEDIN' }, { name: 'description', content: 'What happened in your circle and your commitments.' }, { property: 'og:title', content: 'Alerts — LOCKEDIN' }, { property: 'og:description', content: 'What happened in your circle and your commitments.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
const iconFor = (t: string) => t.startsWith('team_') ? Users : t.startsWith('friend_re') || t.startsWith('friend_acc') ? UserPlus : t === 'daily_comment' ? MessageCircle : t === 'encouraged' || t === 'daily_reaction' ? Heart : t === 'reminder' || t === 'streak_warning' || t === 'buddy_missed' ? CalendarClock : Lock;
function ago(iso: string) { const s = Math.max(0, Math.floor((Date.now() - +new Date(iso)) / 1000)); return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : s < 604800 ? `${Math.floor(s / 86400)}d` : new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' }); }
function Alerts() {
  const alerts = useNotifications(); const { mutate: markRead } = useMarkAlertsRead(); const unread = alerts.data?.some(n => !n.read) ?? false;
  // The bell clears once they have been seen; the list keeps marking them as new until the next visit.
  const fresh = useRef(new Set<string>()); alerts.data?.forEach(n => { if (!n.read) fresh.current.add(n.id); });
  useEffect(() => { if (unread) markRead(); }, [unread, markRead]);
  return <div><TopBar title="Alerts" right={<BackButton fallback="/" />} />
    {alerts.isLoading ? <LoadingState label="Loading alerts" /> : alerts.isError ? <div className="p-5"><EmptyState message="Your alerts couldn’t load." action={<Button onClick={() => alerts.refetch()}>Try again</Button>} /></div> : !alerts.data?.length ? <div className="p-5"><EmptyState message="Nothing new. You’ll hear about requests, receipts and reveals here." action={<Button asChild variant="outline"><Link to="/settings">Choose your alerts</Link></Button>} /></div>
      : <ul className="divide-y divide-border px-5">{alerts.data.map(n => { const a = describeAlert(n.id, n.type, n.data); const Icon = iconFor(n.type); const isNew = fresh.current.has(n.id); return <li key={n.id}><Link {...({ to: a.to, search: a.search } as LinkProps)} className="flex min-h-16 items-start gap-4 py-4 hover:text-primary"><Icon className={cn('mt-0.5 h-5 w-5 shrink-0', isNew ? 'text-primary' : 'text-muted-foreground')} strokeWidth={1.6} aria-hidden /><span className="min-w-0 flex-1"><span className={cn('block break-words text-sm', isNew && 'font-semibold')}>{isNew && <span className="sr-only">New: </span>}{a.body}</span></span><time dateTime={n.created_at} className="shrink-0 text-xs text-muted-foreground">{ago(n.created_at)}</time></Link></li>; })}</ul>}
  </div>;
}
