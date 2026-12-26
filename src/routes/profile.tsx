import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Flame, Trophy, Lock, LogOut, Check, Shield, Snowflake, Camera, Loader2, Pin, Gift } from "lucide-react";
import { CountdownTimer } from "@/components/CountdownTimer";
import { Avatar } from "@/components/Avatar";
import { useMyGoals, useMyProfile } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/lib/api/admin";
import {
  useUploadAvatar,
  useUseStreakFreeze,
} from "@/lib/api/profile-settings";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/connection-error";
import { EnableNotifications } from "@/components/EnableNotifications";

export const Route = createFileRoute("/profile")({
  component: Profile,
  head: () => ({
    meta: [
      { title: "Profile — Your Vault Stats" },
      { name: "description", content: "View your vault score, streak, sealed posts, active locks, and revealed goals on LOCKEDIN." },
    ],
  }),
});

function Profile() {
  const { signOut } = useAuth();
  const profile = useMyProfile();
  const isAdmin = useIsAdmin();
  const myGoals = useMyGoals();
  const counts = useGoalPostCounts();
  const uploadAvatar = useUploadAvatar();
  const useFreeze = useUseStreakFreeze();
  const fileRef = useRef<HTMLInputElement>(null);
  const [freezeErr, setFreezeErr] = useState<string | null>(null);

  const now = Date.now();
  const active = myGoals.data.filter(g => new Date(g.deadline).getTime() > now);
  const revealed = myGoals.data.filter(g => new Date(g.deadline).getTime() <= now);
  const pinned = revealed.filter(g => (g as { pinned?: boolean }).pinned);
  const totalSealed = myGoals.data.reduce((acc, g) => acc + (counts.data?.[g.id] ?? 0), 0);

  const freezeUsedAt = profile.data?.streak_freeze_used_at
    ? new Date(profile.data.streak_freeze_used_at).getTime()
    : 0;
  const weeklyFreezeAvailable = !freezeUsedAt || Date.now() - freezeUsedAt > 7 * 86400_000;
  const bonusFreezes = profile.data?.bonus_freezes ?? 0;
  const freezeAvailable = weeklyFreezeAvailable || bonusFreezes > 0;

  async function handleFreeze() {
    setFreezeErr(null);
    try {
      await useFreeze.mutateAsync();
    } catch (e: unknown) {
      setFreezeErr(friendlyError(e, "couldn't use freeze"));
    }
  }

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
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative"
            aria-label="Change avatar"
          >
            <Avatar name={profile.data?.username} url={profile.data?.avatar_url} size="lg" />
            <div className="absolute -bottom-1 -right-1 rounded-full border border-border bg-background p-1.5">
              {uploadAvatar.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Camera className="h-3 w-3" />
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadAvatar.mutate(f);
                e.target.value = "";
              }}
            />
          </button>
          <div className="flex-1">
            <h2 className="font-display text-3xl leading-tight">@{profile.data?.username ?? "…"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Building, quietly.</p>
          </div>
        </div>

        {/* Hero session card */}
        <div className="relative mt-6 overflow-hidden rounded-3xl border border-border bg-[var(--color-surface-raised)] px-6 py-7">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-60 blur-3xl"
            style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--color-primary) 35%, transparent), transparent 70%)" }}
            aria-hidden
          />
          <div className="relative">
            <div className="text-label">Today's vault</div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-7xl leading-none tracking-tight text-foreground">
                {profile.data?.streak ?? 0}
              </span>
              <span className="font-display text-3xl text-muted-foreground">d streak</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{totalSealed} seals committed</p>

            <div className="my-6 h-px w-full bg-border" />

            <div className="flex items-center justify-between">
              <span className="text-label">Weekly streak</span>
              <span className="flex items-center gap-1.5 font-mono text-xs text-primary">
                <Flame className="h-3.5 w-3.5" />
                {profile.data?.streak ?? 0} days
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
                const filled = i < Math.min(7, profile.data?.streak ?? 0);
                const isToday = i === Math.min(6, (profile.data?.streak ?? 1) - 1);
                return (
                  <div
                    key={i}
                    className={cn(
                      "flex h-10 flex-1 items-center justify-center rounded-xl text-xs font-medium transition-all",
                      filled
                        ? "bg-primary text-primary-foreground shadow-[0_0_18px_-4px_color-mix(in_oklab,var(--color-primary)_60%,transparent)]"
                        : "border border-border bg-[var(--color-surface-secondary)] text-muted-foreground",
                      filled && isToday && "ring-2 ring-primary/40 ring-offset-2 ring-offset-[var(--color-surface-raised)]",
                    )}
                  >
                    {d}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Stat tiles */}
        <div className="mt-3 grid grid-cols-3 gap-3">
          <BigStat value={String(active.length)} label="active locks" />
          <BigStat value={String(totalSealed)} label="total seals" />
          <BigStat value={(profile.data?.vault_score ?? 0).toLocaleString()} label="vault score" accent />
        </div>

        {(profile.data?.streak ?? 0) === 0 && (
          <>
            <button
              onClick={handleFreeze}
              disabled={!freezeAvailable || useFreeze.isPending}
              className={cn(
                "mt-3 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-sm transition-colors",
                freezeAvailable
                  ? "border-primary/40 bg-primary/10 text-foreground hover:bg-primary/20"
                  : "border-border bg-muted/40 text-muted-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <Snowflake className="h-4 w-4" />
                {freezeAvailable ? "Streak ended — use freeze to save it" : "Freeze used this week"}
              </span>
              <span className="text-[11px] text-muted-foreground">1 / week</span>
            </button>
            {freezeErr && <p className="mt-2 text-[12px] text-destructive">{freezeErr}</p>}
          </>
        )}

        {(profile.data?.bonus_freezes ?? 0) > 0 && (
          <div className="mt-3 flex w-full items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <Gift className="h-4 w-4 text-primary" />
              {profile.data?.bonus_freezes} bonus freeze{profile.data?.bonus_freezes !== 1 ? 's' : ''} available
            </span>
            <span className="text-[11px] text-muted-foreground">from admin</span>
          </div>
        )}
      </section>


      <section className="mt-6 px-5">
        <EnableNotifications />
      </section>

      {pinned.length > 0 && (
        <section className="mt-8 px-5">
          <h3 className="mb-3 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">


            <Pin className="h-3 w-3" /> Pinned
          </h3>
          <div className="flex flex-col gap-2">
            {pinned.map(g => (
              <Link
                to="/reveal/$goalId"
                params={{ goalId: g.id }}
                key={g.id}
                className="surface flex items-center justify-between rounded-2xl border-primary/40 px-4 py-3 transition-colors hover:border-foreground/40"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-primary">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{counts.data?.[g.id] ?? 0} posts unlocked</div>
                </div>
                <Pin className="h-4 w-4 text-primary" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8 px-5">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">In progress</h3>
        {active.length === 0 ? (
          <Empty msg="No active locks." />
        ) : (
          <div className="flex flex-col gap-2">
            {active.map(g => (
              <div
                key={g.id}
                className="surface flex items-center justify-between rounded-2xl px-4 py-3"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{counts.data?.[g.id] ?? 0} sealed · locked until reveal</div>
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
              <Link
                to="/reveal/$goalId"
                params={{ goalId: g.id }}
                key={g.id}
                className="surface flex items-center justify-between rounded-2xl px-4 py-3 transition-colors hover:border-foreground/40"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{counts.data?.[g.id] ?? 0} posts unlocked</div>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Check className="h-3 w-3" /> open
                </span>
              </Link>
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

      <section className="mt-8 px-5 pb-8" />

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

function BigStat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className={cn(
      "rounded-2xl border px-4 py-4 transition-colors",
      accent
        ? "border-primary/40 bg-primary/10"
        : "border-border bg-[var(--color-surface-raised)]",
    )}>
      <div className={cn("font-display text-3xl leading-none", accent && "text-primary")}>{value}</div>
      <div className="mt-2 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
