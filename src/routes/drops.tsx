import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { CountdownTimer } from "@/components/CountdownTimer";
import { reveals, goals, goalById, userById, sealedPosts } from "@/lib/mockData";
import { Zap, Users, Globe, Lock } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/drops")({ component: Drops });

const filters = ["Following", "Everyone", "Your Goals"] as const;

function Drops() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Following");
  const upcoming = [...goals].sort((a, b) => a.deadline - b.deadline).slice(0, 4);

  return (
    <div>
      <TopBar title="DROPS" subtitle="live reveal feed" right={<Zap className="h-5 w-5 text-primary" />} />

      <div className="flex gap-2 px-5 pt-4">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-4 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-all",
              filter === f
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-secondary/30 text-muted-foreground"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Dropping soon */}
      <section className="px-5 pt-6">
        <h2 className="mb-3 font-display text-sm tracking-[0.25em] text-muted-foreground">DROPPING SOON</h2>
        <div className="flex flex-col gap-2">
          {upcoming.map((g) => {
            const u = userById(g.userId);
            return (
              <div key={g.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">{u.avatar}</div>
                  <div>
                    <div className="text-sm font-semibold">@{u.handle}</div>
                    <div className="font-mono text-[10px] uppercase text-muted-foreground">{g.title}</div>
                  </div>
                </div>
                <CountdownTimer target={g.deadline} size="sm" />
              </div>
            );
          })}
        </div>
      </section>

      {/* Just unlocked */}
      <section className="mt-7 px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">JUST UNLOCKED</h2>
          <span className="font-mono text-[10px] text-primary animate-pulse-lock">● LIVE</span>
        </div>
        <div className="flex flex-col gap-4">
          {reveals.map((r) => {
            const g = goalById(r.goalId);
            const u = userById(r.userId);
            const won = r.outcome === "won";
            const mins = Math.floor((Date.now() - r.revealedAt) / 60000);
            return (
              <article key={r.id} className={cn("relative overflow-hidden rounded-2xl border bg-card", won ? "border-primary/30" : "border-destructive/40")}>
                {/* preview row */}
                <div className={cn("relative aspect-[16/9] overflow-hidden", won ? "bg-gradient-to-br from-primary/20 via-card to-card" : "bg-gradient-to-br from-destructive/30 via-card to-card")}>
                  <div className="absolute inset-0 grid-noise opacity-30" />
                  <div className="relative flex h-full flex-col items-center justify-center gap-2">
                    <div className="text-7xl">{r.preview}</div>
                    <div className={cn("font-display text-xl tracking-widest", won ? "text-primary text-glow" : "text-destructive")}>
                      {won ? "VAULT CRACKED ✓" : "GOAL MISSED ✗"}
                    </div>
                  </div>
                  <div className="absolute right-3 top-3 rounded-full bg-background/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur">
                    {mins}m ago
                  </div>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">{u.avatar}</div>
                    <div>
                      <div className="text-sm font-semibold">@{u.handle}</div>
                      <div className="font-mono text-[10px] uppercase text-muted-foreground">{g.title}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[10px] uppercase text-muted-foreground">
                    <div>{r.postsCount} posts</div>
                    <div className="text-primary">🔥 {r.hype}</div>
                  </div>
                </div>
                {/* verdict poll */}
                <div className="border-t border-border px-4 py-3">
                  <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">vault verdict — did they lock in?</div>
                  <div className="flex gap-2">
                    {[
                      { l: "YES", v: won ? 72 : 22 },
                      { l: "KINDA", v: won ? 21 : 38 },
                      { l: "NAH", v: won ? 7 : 40 },
                    ].map((opt) => (
                      <button key={opt.l} className="group relative flex-1 overflow-hidden rounded-md border border-border bg-secondary/40 px-2 py-1.5">
                        <div className="absolute inset-y-0 left-0 bg-primary/15" style={{ width: `${opt.v}%` }} />
                        <div className="relative flex items-center justify-between font-mono text-[10px] uppercase">
                          <span>{opt.l}</span>
                          <span className="text-muted-foreground">{opt.v}%</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
