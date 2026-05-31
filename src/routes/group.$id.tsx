import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { ArrowLeft, Plus, Loader2, Check, X, Trash2, UserPlus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTeamChallengeDetail, useInviteToTeam, useDeleteChallenge } from "@/lib/api/teams";
import { useFriendIds } from "@/lib/api/friends";
import { useProfiles } from "@/lib/api/goals";
import { CountdownTimer } from "@/components/CountdownTimer";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "@/components/Avatar";

export const Route = createFileRoute("/group/$id")({
  component: ChallengeDetail,
  head: () => ({
    meta: [
      { title: "Team Challenge — LOCKEDIN" },
      { name: "description", content: "Track teammates' progress on a shared sealed challenge until reveal." },
    ],
  }),
});

function ChallengeDetail() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const detail = useTeamChallengeDetail(id);
  const del = useDeleteChallenge();
  const [showInvite, setShowInvite] = useState(false);

  if (detail.isLoading) {
    return (
      <div>
        <TopBar title="Challenge" />
        <div className="flex justify-center pt-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      </div>
    );
  }
  if (!detail.data) {
    return (
      <div>
        <TopBar title="Challenge" />
        <div className="px-5 pt-10 text-center text-sm text-muted-foreground">Not found.</div>
      </div>
    );
  }

  const { challenge, members } = detail.data;
  const deadlineMs = new Date(challenge.deadline).getTime();
  const revealed = deadlineMs <= Date.now();
  const isOwner = user?.id === challenge.owner_id;
  const myMember = members.find((m) => m.user_id === user?.id);
  const mySealCount = myMember?.sealCount ?? 0;

  async function handleDelete() {
    if (!confirm("Delete this challenge for everyone?")) return;
    await del.mutateAsync(id);
    nav({ to: "/group" });
  }

  return (
    <div>
      <div className="flex items-center gap-2 px-5 pt-5">
        <Link to="/group" className="rounded-full p-2 hover:bg-muted"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Team challenge</div>
      </div>
      <div className="flex flex-col gap-5 px-5 pt-3">
        <div className="surface rounded-2xl px-4 py-4">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{challenge.category}</div>
          <div className="mt-0.5 font-display text-2xl leading-tight">{challenge.title}</div>
          {challenge.description && (
            <p className="mt-2 text-sm text-muted-foreground">{challenge.description}</p>
          )}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {revealed ? "Revealed" : "Reveals in"}
            </span>
            <CountdownTimer target={deadlineMs} size="md" />
          </div>
        </div>

        {!revealed && myMember && (
          <Link
            to="/create"
            search={{ challenge: id } as any}
            className="flex items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-sm font-medium text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Add my seal {mySealCount > 0 && `(${mySealCount} so far)`}
          </Link>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Team · {members.length}</div>
            {!revealed && myMember && (
              <button
                onClick={() => setShowInvite((v) => !v)}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" /> Invite more
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {members.map((m) => {
              const completed = m.sealCount > 0;
              return (
                <div key={m.user_id} className="surface flex items-center gap-3 rounded-2xl px-4 py-3">
                  <Avatar name={m.profile?.username ?? null} url={m.profile?.avatar_url ?? null} size="md" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">@{m.profile?.username ?? "user"}</div>
                    {!revealed && (
                      <div className="text-[11px] text-muted-foreground">
                        {m.sealCount === 0 ? "no seals yet" : `${m.sealCount} sealed`}
                      </div>
                    )}
                    {revealed && (
                      <div className={cn("text-[11px]", completed ? "text-accent" : "text-destructive")}>
                        {completed ? `✅ ${m.sealCount} seal${m.sealCount === 1 ? "" : "s"}` : "❌ didn't finish"}
                      </div>
                    )}
                  </div>
                  {m.user_id === challenge.owner_id && (
                    <span className="rounded-full border border-border px-2 py-0.5 text-[9px] uppercase tracking-widest text-muted-foreground">owner</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {showInvite && !revealed && (
          <InvitePanel challengeId={id} memberIds={members.map((m) => m.user_id)} onClose={() => setShowInvite(false)} />
        )}

        {isOwner && !revealed && (
          <button
            onClick={handleDelete}
            className="flex items-center justify-center gap-2 rounded-xl border border-destructive/40 py-3 text-sm text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Delete challenge
          </button>
        )}
      </div>
    </div>
  );
}

function InvitePanel({ challengeId, memberIds, onClose }: { challengeId: string; memberIds: string[]; onClose: () => void }) {
  const friendIds = useFriendIds();
  const eligible = (friendIds.data ?? []).filter((id) => !memberIds.includes(id));
  const profs = useProfiles(eligible);
  const invite = useInviteToTeam();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");

  const list = Object.values(profs.data ?? {}).filter((p) =>
    !q.trim() || p.username.toLowerCase().includes(q.trim().toLowerCase())
  );

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function send() {
    await invite.mutateAsync({ challengeId, userIds: Array.from(selected) });
    onClose();
  }

  return (
    <div className="surface rounded-2xl px-4 py-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-medium">Invite friends</div>
        <button onClick={onClose} className="p-1 text-muted-foreground"><X className="h-4 w-4" /></button>
      </div>
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search friends"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[12px] text-muted-foreground">
          {(friendIds.data ?? []).length === 0 ? "No friends to invite." : "Everyone's already on the team."}
        </div>
      ) : (
        <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
          {list.map((p) => {
            const on = selected.has(p.id);
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm",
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
      <button
        onClick={send}
        disabled={selected.size === 0 || invite.isPending}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {invite.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Send {selected.size} invite{selected.size === 1 ? "" : "s"}
      </button>
    </div>
  );
}
