import { CountdownTimer } from "./CountdownTimer";
import { cn } from "@/lib/utils";
import type { GoalRow } from "@/lib/api/goals";

export function GoalChip({
  goal, username, sealedCount, compact = false,
}: { goal: GoalRow; username?: string; sealedCount?: number; compact?: boolean }) {
  return (
    <div className={cn("surface min-w-[220px] shrink-0 rounded-2xl px-4 py-3", compact && "min-w-[180px]")}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{goal.category}</span>
        {username && <span className="font-mono text-[10px] text-muted-foreground">@{username}</span>}
      </div>
      <h3 className="mt-1.5 line-clamp-1 font-display text-xl leading-tight">{goal.title}</h3>
      <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
        <CountdownTimer target={new Date(goal.deadline).getTime()} size="sm" />
        <span className="text-[10px] text-muted-foreground">{sealedCount ?? 0} sealed</span>
      </div>
    </div>
  );
}
