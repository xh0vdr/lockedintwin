import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { CountdownTimer } from "@/components/CountdownTimer";
import { Avatar } from "@/components/Avatar";
import { Zap, Unlock, X, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useGoals, useProfiles } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";
import { useFriendIds } from "@/lib/api/friends";
import { useIsAdmin } from "@/lib/api/admin";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/drops")({
  component: Drops,
  head: () => ({
    meta: [
      { title: "Drops — Reveals & Unlock Feed" },
      { name: "description", content: "See what's dropping soon and what just unlocked from your circle on LOCKEDIN." },
      { property: "og:title", content: "Drops — Reveals & Unlock Feed" },
      { property: "og:description", content: "See what's dropping soon and what just unlocked from your circle on LOCKEDIN." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/drops" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/drops" },
    ],
  }),
});

const filters = ["Soon", "Just Unlocked"] as const;

function Drops() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Soon");
  const goals = useGoals();
  const counts = useGoalPostCounts();
  const friendIds = useFriendIds();
  const isAdmin = useIsAdmin();
  const { user } = useAuth();
  const allowed = new Set<string>([...(friendIds.data ?? []), ...(user ? [user.id] : [])]);
  const all = (goals.data ?? []).filter(g => isAdmin.data ? true : allowed.has(g.user_id));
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
      <TopBar title="Drops" subtitle="live reveal feed" right={<Zap className="h-4 w-4 text-muted-foreground" />} />

      <div className="flex gap-2 px-5 pt-4">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[11px] transition-colors",
              filter === f ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {filter === "Soon" && (
        <section className="px-5 pt-6">
          <h2 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Dropping soon</h2>
          <div className="flex flex-col gap-2">
            {upcoming.length === 0 && <Empty msg="Nothing scheduled." />}
            {upcoming.map(g => {
              const u = profiles.data?.[g.user_id];
              return (
                <div key={g.id} className="surface flex items-center justify-between rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={u?.username} size="sm" />
                    <div>
                      <div className="text-sm font-medium">@{u?.username ?? "…"}</div>
                      <div className="text-[11px] text-muted-foreground">{g.title}</div>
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
            <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Just unlocked</h2>
            <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-soft" /> live
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {unlocked.length === 0 && <Empty msg="No reveals yet." />}
            {unlocked.map(g => {
              const u = profiles.data?.[g.user_id];
              const c = counts.data?.[g.id] ?? 0;
              const won = c > 0;
              const Icon = won ? Unlock : X;
              return (
                <Link key={g.id} to="/reveal/$goalId" params={{ goalId: g.id }} className="surface relative block overflow-hidden rounded-2xl transition-transform active:scale-[0.99]">
                  <article>

                  <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-muted">
                    <div className="absolute inset-0 grid-noise opacity-40" />
                    <div className="relative flex h-full flex-col items-center justify-center gap-3">
                      <Icon className={cn("h-9 w-9", won ? "text-foreground" : "text-destructive")} strokeWidth={1.4} />
                      <div className={cn("text-[11px] uppercase tracking-[0.3em]", won ? "text-muted-foreground" : "text-destructive")}>
                        {won ? "vault opened" : "goal missed"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u?.username} size="sm" />
                      <div>
                        <div className="text-sm font-medium">@{u?.username ?? "…"}</div>
                        <div className="text-[11px] text-muted-foreground">{g.title}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      {won && <Check className="h-3 w-3" />}
                      <span>{c} posts</span>
                    </div>
                  </div>
                  </article>
                </Link>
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
    <div className="surface-subtle rounded-2xl px-4 py-6 text-center">
      <p className="text-[12px] text-muted-foreground">{msg}</p>
    </div>
  );
}
