import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { Users, Plus, Loader2, Check, X, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/connection-error";
import {
  useMyChallenges,
  useMyTeamInvites,
  useRespondTeamInvite,
  useCreateChallenge,
} from "@/lib/api/teams";
import { useFriendIds } from "@/lib/api/friends";
import { useProfiles } from "@/lib/api/goals";
import { CountdownTimer } from "@/components/CountdownTimer";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/group/")({
  component: GroupPage,
  head: () => ({
    meta: [
      { title: "Group Challenges — LOCKEDIN" },
      { name: "description", content: "Create team challenges, invite friends, and seal your progress together." },
      { property: "og:title", content: "Group Challenges — LOCKEDIN" },
      { property: "og:description", content: "Create team challenges, invite friends, and seal your progress together." },
    ],
  }),
});

const categories = ["Career", "Fitness", "Creative", "Academic", "Personal", "Side Hustle", "Mental Health"] as const;

function GroupPage() {
  const { user } = useAuth();
  const challenges = useMyChallenges();
  const invites = useMyTeamInvites();
  const respond = useRespondTeamInvite();
  const inviteSenderIds = (invites.data ?? []).map((i) => i.sender_id);
  const inviteChallengeIds = (invites.data ?? []).map((i) => i.challenge_id);
  const senderProfiles = useProfiles(inviteSenderIds);
  const [creating, setCreating] = useState(false);

  if (creating) return <NewChallengeForm onClose={() => setCreating(false)} />;

  const now = Date.now();
  const active = (challenges.data ?? []).filter((c) => new Date(c.deadline).getTime() > now);
  const past = (challenges.data ?? []).filter((c) => new Date(c.deadline).getTime() <= now);

  // Pull challenge titles for invite cards
  const challengeTitleMap: Record<string, string> = {};
  for (const c of (challenges.data ?? [])) challengeTitleMap[c.id] = c.title;

  return (
    <div>
      <TopBar title="Group" subtitle="seal together" />
      <div className="flex flex-col gap-5 px-5 pt-5">
        <button
          onClick={() => setCreating(true)}
          className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary py-4 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
        >
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-primary-foreground/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" /> New team challenge
        </button>

        {(invites.data ?? []).length > 0 && (
          <section>
            <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">Invites</div>
            <div className="flex flex-col gap-2">
              {(invites.data ?? []).map((inv) => {
                const prof = senderProfiles.data?.[inv.sender_id];
                return (
                  <div key={inv.id} className="surface rounded-2xl px-4 py-3">
                    <div className="text-sm">
                      <span className="font-medium">@{prof?.username ?? "someone"}</span> invited you to
                      <span className="font-display"> {`"${challengeTitleMap[inv.challenge_id] ?? "a challenge"}"`}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => respond.mutate({ id: inv.id, accept: true })}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary py-2 text-xs font-medium text-primary-foreground"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        onClick={() => respond.mutate({ id: inv.id, accept: false })}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-border py-2 text-xs"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section>
          <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">Active</div>
          {challenges.isLoading && <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}
          {!challenges.isLoading && active.length === 0 && (
            <div className="surface-subtle rounded-2xl px-4 py-8 text-center text-[12px] text-muted-foreground">
              No active team challenges. Start one ↑
            </div>
          )}
          <div className="flex flex-col gap-2">
            {active.map((c) => (
              <ChallengeCard key={c.id} c={c} />
            ))}
          </div>
        </section>

        {past.length > 0 && (
          <section>
            <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">Revealed</div>
            <div className="flex flex-col gap-2">
              {past.map((c) => (
                <ChallengeCard key={c.id} c={c} revealed />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function ChallengeCard({ c, revealed }: { c: { id: string; title: string; category: string; deadline: string; owner_id: string }; revealed?: boolean }) {
  return (
    <Link
      to="/group/$id"
      params={{ id: c.id }}
      className={cn(
        "group relative flex items-center justify-between overflow-hidden rounded-2xl px-4 py-4 transition-all duration-300 active:scale-[0.98] cursor-pointer animate-fade-in",
        "border border-border bg-card hover:border-foreground/50",
        revealed
          ? "before:absolute before:inset-0 before:bg-gradient-to-br before:from-accent/10 before:via-transparent before:to-transparent before:opacity-100"
          : "before:absolute before:inset-0 before:bg-gradient-to-br before:from-primary/10 before:via-transparent before:to-foreground/5 before:opacity-0 before:transition-opacity hover:before:opacity-100"
      )}
    >
      <div className="relative flex-1 min-w-0">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
          {!revealed && <span className="relative inline-flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
          </span>}
          {c.category}
        </div>
        <div className="mt-0.5 font-display text-lg leading-tight truncate transition-transform group-hover:translate-x-0.5">{c.title}</div>
      </div>
      <div className="relative ml-3 flex flex-col items-end gap-1 shrink-0">
        <Users className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
        {revealed ? (
          <span className="text-[10px] uppercase tracking-widest text-accent">revealed · tap to view</span>
        ) : (
          <CountdownTimer target={new Date(c.deadline).getTime()} size="sm" />
        )}
      </div>
    </Link>
  );
}

function NewChallengeForm({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const friendIds = useFriendIds();
  const friendProfiles = useProfiles(friendIds.data ?? []);
  const create = useCreateChallenge();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [cat, setCat] = useState<string>(categories[0]);
  const [days, setDays] = useState(7);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    setErr(null);
    if (!title.trim()) { setErr("Give it a title."); return; }
    try {
      await create.mutateAsync({
        title: title.trim(),
        description: desc.trim() || undefined,
        category: cat,
        deadlineDays: days,
        inviteeIds: Array.from(selected),
      });
      onClose();
    } catch (e: any) {
      setErr(friendlyError(e));
    }
  }

  const friends = Object.values(friendProfiles.data ?? {}).filter((p) =>
    !q.trim() || p.username.toLowerCase().includes(q.trim().toLowerCase())
  );

  return (
    <div>
      <TopBar title="New challenge" subtitle="team up" />
      <div className="flex flex-col gap-5 px-5 pt-5">
        <Field label="Title">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="30-day workout streak…"
            className="w-full rounded-lg border border-border bg-input px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-foreground"
          />
        </Field>
        <Field label="Description (optional)">
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            rows={3}
            placeholder="What's the team committing to?"
            className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-sm outline-none focus:border-foreground"
          />
        </Field>
        <Field label="Category">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                  cat === c ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                )}
              >{c}</button>
            ))}
          </div>
        </Field>
        <Field label={`Deadline · ${days} day${days === 1 ? "" : "s"}`}>
          <input type="range" min={1} max={60} value={days} onChange={(e) => setDays(+e.target.value)} className="w-full accent-foreground" />
        </Field>

        <Field label={`Invite friends · ${selected.size} selected`}>
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search friends"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          {friends.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted-foreground">
              No friends yet. Add some from the Friends tab.
            </div>
          ) : (
            <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
              {friends.map((p) => {
                const on = selected.has(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggle(p.id)}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                      on ? "border-foreground bg-foreground/10" : "border-border"
                    )}
                  >
                    <span>@{p.username}</span>
                    {on && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          )}
        </Field>

        {err && <p className="text-[12px] text-destructive">{err}</p>}
        <div className="flex gap-2 pb-6">
          <button onClick={onClose} className="flex-1 rounded-xl border border-border py-3 text-sm">Cancel</button>
          <button
            onClick={submit}
            disabled={create.isPending || !title.trim()}
            className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create challenge
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
