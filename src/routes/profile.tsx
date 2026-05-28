import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { currentUser, goals, reveals } from "@/lib/mockData";
import { Flame, Trophy, Lock, Calendar, Zap } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CountdownTimer } from "@/components/CountdownTimer";

export const Route = createFileRoute("/profile")({ component: Profile });

const badges = [
  { emoji: "🔓", label: "First Drop" },
  { emoji: "🔒", label: "7-Day Lock" },
  { emoji: "🫡", label: "No Cap Completer" },
  { emoji: "👻", label: "Ghost Grinder" },
  { emoji: "⚡", label: "12-Day Streak" },
  { emoji: "💀", label: "L Take Survivor" },
];

function Heatmap() {
  // 26 weeks × 7 days
  const cells = Array.from({ length: 26 * 7 }, (_, i) => {
    const v = Math.floor((Math.sin(i * 0.7) + 1) * 2.5);
    return Math.min(4, v + (i % 11 === 0 ? 2 : 0));
  });
  const colors = ["bg-secondary/40", "bg-primary/20", "bg-primary/40", "bg-primary/70", "bg-primary"];
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
      {cells.map((v, i) => (
        <div key={i} className={cn("h-2.5 w-2.5 rounded-[2px]", colors[v])} />
      ))}
    </div>
  );
}

function Profile() {
  const [tab, setTab] = useState<"active" | "revealed">("active");
  const myGoals = goals.filter((g) => g.userId === "u0");

  return (
    <div>
      <TopBar title="PROFILE" subtitle={`@${currentUser.handle}`} />

      {/* identity */}
      <section className="px-5 pt-6">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary text-4xl ring-1 ring-primary/30">
            {currentUser.avatar}
          </div>
          <div className="flex-1">
            <h2 className="font-display text-2xl tracking-wide">@{currentUser.handle}</h2>
            <p className="mt-1 text-sm italic text-muted-foreground">
              "building or quitting — no third option."
            </p>
          </div>
        </div>

        {/* stats */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat icon={Trophy} label="Vault Score" value={currentUser.vaultScore.toLocaleString()} />
          <Stat icon={Flame} label="Streak" value={`${currentUser.streak}d`} />
          <Stat icon={Lock} label="Reveals" value="14" />
        </div>
      </section>

      {/* heatmap */}
      <section className="mt-7 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm tracking-[0.25em] text-muted-foreground">SEAL ACTIVITY</h3>
          <span className="font-mono text-[10px] uppercase text-muted-foreground">last 6 mo</span>
        </div>
        <div className="frost overflow-x-auto rounded-xl p-4">
          <Heatmap />
        </div>
      </section>

      {/* badges */}
      <section className="mt-7 px-5">
        <h3 className="mb-3 font-display text-sm tracking-[0.25em] text-muted-foreground">BADGES</h3>
        <div className="grid grid-cols-3 gap-2">
          {badges.map((b) => (
            <div key={b.label} className="frost flex flex-col items-center gap-1.5 rounded-xl py-4">
              <span className="text-3xl">{b.emoji}</span>
              <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{b.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* tabs */}
      <section className="mt-7 px-5">
        <div className="mb-3 flex gap-2 border-b border-border">
          {(["active", "revealed"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "relative -mb-px border-b-2 px-3 pb-2 font-mono text-[11px] uppercase tracking-widest",
                tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground"
              )}
            >
              {t === "active" ? "In Progress" : "Revealed"}
            </button>
          ))}
        </div>
        {tab === "active" ? (
          <div className="flex flex-col gap-2">
            {myGoals.map((g) => (
              <div key={g.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-primary">{g.category}</div>
                  <div className="text-sm font-semibold">{g.title}</div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">{g.sealedCount} sealed</div>
                </div>
                <CountdownTimer target={g.deadline} size="sm" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {reveals.slice(0, 3).map((r) => (
              <div key={r.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{r.preview}</span>
                  <div>
                    <div className="text-sm font-semibold">Past reveal</div>
                    <div className="font-mono text-[10px] text-muted-foreground">{r.postsCount} posts · 🔥 {r.hype}</div>
                  </div>
                </div>
                <span className={cn("font-mono text-[10px] uppercase tracking-widest", r.outcome === "won" ? "text-primary" : "text-destructive")}>
                  {r.outcome === "won" ? "✓ won" : "✗ missed"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Flame; label: string; value: string }) {
  return (
    <div className="frost rounded-xl px-3 py-3">
      <Icon className="h-4 w-4 text-primary" />
      <div className="mt-2 font-display text-xl tracking-wide">{value}</div>
      <div className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
