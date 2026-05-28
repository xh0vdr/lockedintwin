import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Flame, Trophy, Lock, LogOut, Check, Shield } from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { Avatar } from "@/components/Avatar";
import { useMyGoals, useMyProfile } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/lib/api/admin";

export const Route = createFileRoute("/profile")({
  component: Profile,
  head: () => ({
    meta: [
      { title: "Profile — Your Vault Stats" },
      { name: "description", content: "View your vault score, streak, sealed posts, active locks, and revealed goals on LOCKEDIN." },
      { property: "og:title", content: "Profile — Your Vault Stats" },
      { property: "og:description", content: "View your vault score, streak, sealed posts, active locks, and revealed goals on LOCKEDIN." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/profile" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/profile" },
    ],
  }),
});

function Profile() {
  const { signOut } = useAuth();
  const profile = useMyProfile();
  const isAdmin = useIsAdmin();
  const myGoals = useMyGoals();
  const counts = useGoalPostCounts();
  const now = Date.now();
  const active = myGoals.data.filter(g => new Date(g.deadline).getTime() > now);
  const revealed = myGoals.data.filter(g => new Date(g.deadline).getTime() <= now);
  const totalSealed = myGoals.data.reduce((acc, g) => acc + (counts.data?.[g.id] ?? 0), 0);

  return (
    <div>
      <TopBar
        title="Profile"
        subtitle={profile.data ? `@${profile.data.username}` : "…"}
        right={
          <button onClick={signOut} className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </button>
        }
      />

      <section className="px-5 pt-6">
        <div className="flex items-center gap-4">
          <Avatar name={profile.data?.username} size="lg" />
          <div className="flex-1">
            <h2 className="font-display text-3xl leading-tight">@{profile.data?.username ?? "…"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Building, quietly.</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <Stat icon={Trophy} label="Score" value={(profile.data?.vault_score ?? 0).toLocaleString()} />
          <Stat icon={Flame} label="Streak" value={`${profile.data?.streak ?? 0}d`} />
          <Stat icon={Lock} label="Sealed" value={String(totalSealed)} />
        </div>
      </section>

      <section className="mt-8 px-5">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">In progress</h3>
        {active.length === 0 ? (
          <Empty msg="No active locks." />
        ) : (
          <div className="flex flex-col gap-2">
            {active.map(g => (
              <div key={g.id} className="surface flex items-center justify-between rounded-2xl px-4 py-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{counts.data?.[g.id] ?? 0} sealed</div>
                </div>
                <CountdownTimer target={new Date(g.deadline).getTime()} size="sm" />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 px-5">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Revealed</h3>
        {revealed.length === 0 ? (
          <Empty msg="Nothing revealed yet." />
        ) : (
          <div className="flex flex-col gap-2">
            {revealed.map(g => (
              <div key={g.id} className="surface flex items-center justify-between rounded-2xl px-4 py-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{counts.data?.[g.id] ?? 0} posts unlocked</div>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Check className="h-3 w-3" /> revealed
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {isAdmin.data && (
        <section className="mt-8 px-5">
          <Link
            to="/admin"
            className="flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm"
          >
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Admin console
            </span>
            <span className="text-[11px] text-muted-foreground">manage everything →</span>
          </Link>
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

function Stat({ icon: Icon, label, value }: { icon: typeof Flame; label: string; value: string }) {
  return (
    <div className="surface rounded-2xl px-3 py-3">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <div className="mt-2 font-display text-2xl leading-none">{value}</div>
      <div className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
