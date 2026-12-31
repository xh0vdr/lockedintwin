import { Link } from '@tanstack/react-router';
import { Plus, ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CountdownTimer } from '@/components/CountdownTimer';
import { commitmentState } from '@/lib/domain/commitment';
import type { GoalRow } from '@/lib/api/goals';
export function CommitmentCard({ goal, now, count, mine = false, username, checkin = false }: { goal: GoalRow; now: number; count: number; mine?: boolean; username?: string; checkin?: boolean }) {
  const state = commitmentState(goal, now);
  return <article className="rounded-2xl border border-border bg-card p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{goal.category}{username && ` · @${username}`}</span><Badge variant={state === 'revealed' ? 'revealed' : 'active'}>{state === 'scheduled' ? 'Starts soon' : state === 'revealed' ? 'Revealed' : 'In progress'}</Badge></div>
    <h3 className="mt-3 font-display text-3xl leading-tight"><Link to="/lock/$id" params={{ id: goal.id }} className="hover:text-primary">{goal.title}</Link></h3>
    <p className="mt-3 text-sm text-muted-foreground">{count} accepted receipt{count === 1 ? '' : 's'} · {new Date(goal.deadline).toLocaleString([], { month:'short', day:'numeric', hour:'numeric', minute:'2-digit' })}</p>
    {state === 'active' && <div className="mt-2 flex flex-wrap justify-between gap-2"><CountdownTimer target={+new Date(goal.deadline)} size="sm" />{mine && checkin && <span className="text-xs text-muted-foreground">Ready for a check-in</span>}</div>}
    <div className="mt-4 flex flex-wrap gap-2">{mine && state === 'active' && <Button asChild size="sm"><Link to="/create" search={{ goal: goal.id }}><Plus />Add seal</Link></Button>}
      <Button asChild size="sm" variant="outline"><Link to={state === 'revealed' ? '/reveal/$goalId' : '/lock/$id'} params={state === 'revealed' ? { goalId: goal.id } : { id: goal.id }}>{state === 'revealed' ? 'Open reveal' : 'View commitment'}<ArrowUpRight /></Link></Button>
    </div>
  </article>;
}
