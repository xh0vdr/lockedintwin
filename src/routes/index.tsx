import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { SealedTile } from "@/components/SealedTile";
import { GoalChip } from "@/components/GoalChip";
import { sealedPosts, goals, currentUser } from "@/lib/mockData";
import { Flame } from "lucide-react";

export const Route = createFileRoute("/")({ component: Vault });

function Vault() {
  const myGoals = goals.filter((g) => g.userId === "u0");
  return (
    <div>
      <TopBar
        title="LOCKEDIN"
        subtitle="the vault · feed"
        right={
          <div className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5">
            <Flame className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-sm font-bold text-primary">{currentUser.streak}</span>
          </div>
        }
      />

      {/* My active locks */}
      <section className="px-5 pt-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">YOUR ACTIVE LOCKS</h2>
          <span className="font-mono text-[10px] text-muted-foreground">{myGoals.length} live</span>
        </div>
        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 scrollbar-none">
          {myGoals.map((g) => <GoalChip key={g.id} goal={g} />)}
        </div>
      </section>

      {/* Feed */}
      <section className="mt-6 px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">FRESH SEALS</h2>
          <span className="font-mono text-[10px] uppercase text-muted-foreground">from your circle</span>
        </div>
        <div className="flex flex-col gap-4">
          {sealedPosts.slice(0, 8).map((p) => <SealedTile key={p.id} post={p} />)}
        </div>
      </section>
    </div>
  );
}
