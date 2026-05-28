import { CountdownTimer } from "./CountdownTimer";
import { cn } from "@/lib/utils";
import type { GoalRow } from "@/lib/api/goals";

export function GoalChip({
  goal, username, sealedCount, compact = false,
}: { goal: GoalRow; username?: string; sealedCount?: number; compact?: boolean }) {
  return (
    <div className={cn("frost-strong min-w-[220px] shrink-0 rounded-xl px-4 py-3", compact && "min-w-[180px]")}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-widest text-primary">{goal.category}</span>
        {username && <span className="font-mono text-[10px] uppercase text-muted-foreground">@{username}</span>}
      </div>
      <h3 className="mt-1 line-clamp-1 font-display text-lg tracking-wide">{goal.title}</h3>
      <div className="mt-2 flex items-center justify-between">
        <CountdownTimer target={new Date(goal.deadline).getTime()} size="sm" />
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <span>{sealedCount ?? 0} sealed</span>
        </div>
      </div>
    </div>
  );
}
