import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { CountdownTimer } from "@/components/CountdownTimer";
import { Zap } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useGoals, useProfiles } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";

export const Route = createFileRoute("/drops")({ component: Drops });

const filters = ["Soon", "Just Unlocked"] as const;

function Drops() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Soon");
  const goals = useGoals();
  const counts = useGoalPostCounts();
  const all = goals.data ?? [];
  const now = Date.now();
  const upcoming = [...all]
    .filter(g => new Date(g.deadline).getTime() > now)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 6);
  const unlocked = [...all]
    .filter(g => new Date(g.deadline).getTime() <= now)
    .sort((a, b) => +new Date(b.deadline) - +new Date(a.deadline))
    .slice(0, 10);
  const profiles = useProfiles(all.map(g => g.user_id));

  return (
    <div>
      <TopBar title="DROPS" subtitle="live reveal feed" right={<Zap className="h-5 w-5 text-primary" />} />

      <div className="flex gap-2 px-5 pt-4">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all",
              filter === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/30 text-muted-foreground"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {filter === "Soon" && (
        <section className="px-5 pt-6">
          <h2 className="mb-3 font-display text-sm tracking-[0.25em] text-muted-foreground">DROPPING SOON</h2>
          <div className="flex flex-col gap-2">
            {upcoming.length === 0 && <Empty msg="nothing scheduled. start a lock." />}
            {upcoming.map(g => {
              const u = profiles.data?.[g.user_id];
              return (
                <div key={g.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">{u?.avatar_emoji ?? "🔥"}</div>
                    <div>
                      <div className="text-sm font-semibold">@{u?.username ?? "…"}</div>
                      <div className="font-mono text-[10px] uppercase text-muted-foreground">{g.title}</div>
                    </div>
                  </div>
                  <CountdownTimer target={new Date(g.deadline).getTime()} size="sm" />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {filter === "Just Unlocked" && (
        <section className="px-5 pt-6">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">JUST UNLOCKED</h2>
            <span className="font-mono text-[10px] text-primary animate-pulse-lock">● LIVE</span>
          </div>
          <div className="flex flex-col gap-3">
            {unlocked.length === 0 && <Empty msg="no reveals yet. be the first to crack." />}
            {unlocked.map(g => {
              const u = profiles.data?.[g.user_id];
              const c = counts.data?.[g.id] ?? 0;
              const won = c > 0;
              return (
                <article key={g.id} className={cn("relative overflow-hidden rounded-2xl border bg-card", won ? "border-primary/30" : "border-destructive/40")}>
                  <div className={cn("relative aspect-[16/9] overflow-hidden", won ? "bg-gradient-to-br from-primary/20 via-card to-card" : "bg-gradient-to-br from-destructive/30 via-card to-card")}>
                    <div className="absolute inset-0 grid-noise opacity-30" />
                    <div className="relative flex h-full flex-col items-center justify-center gap-2">
                      <div className="text-7xl">{won ? "🔓" : "💀"}</div>
                      <div className={cn("font-display text-xl tracking-widest", won ? "text-primary text-glow" : "text-destructive")}>
                        {won ? "VAULT CRACKED ✓" : "GOAL MISSED ✗"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">{u?.avatar_emoji ?? "🔥"}</div>
                      <div>
                        <div className="text-sm font-semibold">@{u?.username ?? "…"}</div>
                        <div className="font-mono text-[10px] uppercase text-muted-foreground">{g.title}</div>
                      </div>
                    </div>
                    <div className="text-right font-mono text-[10px] uppercase text-muted-foreground">
                      <div>{c} posts</div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="frost rounded-xl px-4 py-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{msg}</p>
    </div>
  );
}
