import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Flame, Trophy, Lock, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountdownTimer } from "@/components/CountdownTimer";
import { useMyGoals, useMyProfile } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/profile")({ component: Profile });

function Profile() {
  const { signOut } = useAuth();
  const profile = useMyProfile();
  const myGoals = useMyGoals();
  const counts = useGoalPostCounts();
  const now = Date.now();
  const active = myGoals.data.filter(g => new Date(g.deadline).getTime() > now);
  const revealed = myGoals.data.filter(g => new Date(g.deadline).getTime() <= now);
  const totalSealed = myGoals.data.reduce((acc, g) => acc + (counts.data?.[g.id] ?? 0), 0);

  return (
    <div>
      <TopBar
        title="PROFILE"
        subtitle={profile.data ? `@${profile.data.username}` : "…"}
        right={
          <button onClick={signOut} className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </button>
        }
      />

      <section className="px-5 pt-6">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary text-4xl ring-1 ring-primary/30">
            {profile.data?.avatar_emoji ?? "🔥"}
          </div>
          <div className="flex-1">
            <h2 className="font-display text-2xl tracking-wide">@{profile.data?.username ?? "…"}</h2>
            <p className="mt-1 text-sm italic text-muted-foreground">"building or quitting — no third option."</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat icon={Trophy} label="Vault Score" value={(profile.data?.vault_score ?? 0).toLocaleString()} />
          <Stat icon={Flame} label="Streak" value={`${profile.data?.streak ?? 0}d`} />
          <Stat icon={Lock} label="Sealed" value={String(totalSealed)} />
        </div>
      </section>

      <section className="mt-7 px-5">
        <h3 className="mb-3 font-display text-sm tracking-[0.25em] text-muted-foreground">IN PROGRESS</h3>
        {active.length === 0 ? (
          <Empty msg="no active locks." />
        ) : (
          <div className="flex flex-col gap-2">
            {active.map(g => (
              <div key={g.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-primary">{g.category}</div>
                  <div className="text-sm font-semibold">{g.title}</div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">{counts.data?.[g.id] ?? 0} sealed</div>
                </div>
                <CountdownTimer target={new Date(g.deadline).getTime()} size="sm" />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-7 px-5">
        <h3 className="mb-3 font-display text-sm tracking-[0.25em] text-muted-foreground">REVEALED</h3>
        {revealed.length === 0 ? (
          <Empty msg="nothing revealed yet." />
        ) : (
          <div className="flex flex-col gap-2">
            {revealed.map(g => (
              <div key={g.id} className="frost flex items-center justify-between rounded-xl px-4 py-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-primary">{g.category}</div>
                  <div className="text-sm font-semibold">{g.title}</div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">{counts.data?.[g.id] ?? 0} posts unlocked</div>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-primary">✓ revealed</span>
              </div>
            ))}
          </div>
        )}
      </section>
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

function Stat({ icon: Icon, label, value }: { icon: typeof Flame; label: string; value: string }) {
  return (
    <div className="frost rounded-xl px-3 py-3">
      <Icon className="h-4 w-4 text-primary" />
      <div className="mt-2 font-display text-xl tracking-wide">{value}</div>
      <div className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
