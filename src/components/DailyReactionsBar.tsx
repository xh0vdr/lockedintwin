import { REACTION_EMOJI, useDailyReactions, useToggleDailyReaction } from "@/lib/api/daily-reactions";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const ORDER = ["fire", "heart", "clap", "eyes"] as const;

export function DailyReactionsBar({ postId }: { postId: string }) {
  const { user } = useAuth();
  const q = useDailyReactions(postId);
  const toggle = useToggleDailyReaction(postId);
  const counts: Record<string, number> = {};
  const mine = new Set<string>();
  for (const r of q.data ?? []) {
    counts[r.reaction] = (counts[r.reaction] ?? 0) + 1;
    if (r.user_id === user?.id) mine.add(r.reaction);
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2">
      {ORDER.map((r) => {
        const c = counts[r] ?? 0;
        const active = mine.has(r);
        return (
          <button
            key={r}
            aria-label={`React with ${r}`}
            aria-pressed={active}
            onClick={() => toggle.mutate(r)}
            disabled={toggle.isPending}
            className={cn(
              "flex items-center min-h-11 min-w-11 justify-center gap-1 rounded-full border px-3 text-sm transition-colors",
              active
                ? "border-primary/50 bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <span>{REACTION_EMOJI[r]}</span>
            {c > 0 && <span className="font-mono">{c}</span>}
          </button>
        );
      })}
    </div>
  );
}
