import { CountdownTimer } from "./CountdownTimer";
import { type Goal, userById } from "@/lib/mockData";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function GoalChip({ goal, compact = false }: { goal: Goal; compact?: boolean }) {
  const user = userById(goal.userId);
  return (
    <div className={cn("frost-strong min-w-[220px] shrink-0 rounded-xl px-4 py-3", compact && "min-w-[180px]")}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-widest text-primary">{goal.category}</span>
        <span className="font-mono text-[10px] uppercase text-muted-foreground">@{user.handle}</span>
      </div>
      <h3 className="mt-1 line-clamp-1 font-display text-lg tracking-wide">{goal.title}</h3>
      <div className="mt-2 flex items-center justify-between">
        <CountdownTimer target={goal.deadline} size="sm" />
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <span>{goal.sealedCount} sealed</span>
          {goal.buddy && <Users className="h-3 w-3" />}
        </div>
      </div>
    </div>
  );
}
