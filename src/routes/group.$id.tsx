import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BackButton } from "@/components/BackButton";
import { TopBar } from "@/components/TopBar";
import { LoadingState } from "@/components/ui/state";
import { Plus, Loader2, Check, X, Trash2, UserPlus, Search, Lock, Play, Pause } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTeamChallengeDetail, useInviteToTeam, useDeleteChallenge } from "@/lib/api/teams";
import { useFriendIds } from "@/lib/api/friends";
import { useProfiles } from "@/lib/api/goals";
import { useIsAdmin } from "@/lib/api/admin";
import { CountdownTimer } from "@/components/CountdownTimer";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "@/components/Avatar";
import { fetchRevealedChallenge } from "@/lib/challenge.functions";
import { useRef, useEffect } from "react";

export const Route = createFileRoute("/group/$id")({
  component: ChallengeDetail,
  head: () => ({ meta: [
    { title: "Team Challenge — LOCKEDIN" },
    { name: "description", content: "Track your shared commitment and return to your circle." },
    { property: "og:title", content: "Team Challenge — LOCKEDIN" },
    { property: "og:description", content: "Track your shared commitment and return to your circle." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function ChallengeDetail() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const detail = useTeamChallengeDetail(id);
  const del = useDeleteChallenge();
  const [showInvite, setShowInvite] = useState(false);
  const isAdmin = useIsAdmin();

  const fetchReveal = useServerFn(fetchRevealedChallenge);
  const reveal = useQuery({
    queryKey: ["challenge-reveal", id],
    queryFn: () => fetchReveal({ data: { challengeId: id } }),
    enabled: !!id,
  });

  if (detail.isLoading) {
    return (
      <div>
        <TopBar title="Challenge" right={<BackButton />} />
        <LoadingState />
      </div>
    );
  }
  if (!detail.data) {
    return (
      <div>
        <TopBar title="Challenge" right={<BackButton />} />
        <div className="px-5 pt-10 text-center text-sm text-muted-foreground">Not found.</div>
      </div>
    );
  }

  const { challenge, members } = detail.data;
  const deadlineMs = new Date(challenge.deadline).getTime();
  const revealed = deadlineMs <= Date.now();
  const myMember = members.find((m) => m.user_id === user?.id);
  const mySealCount = myMember?.sealCount ?? 0;

  // Group posts by user
  const postsByUser: Record<string, NonNullable<typeof reveal.data>["posts"]> = {};
  for (const p of reveal.data?.posts ?? []) (postsByUser[p.user_id] ||= []).push(p);

  async function handleDelete() {
    if (!confirm("Delete this challenge for everyone?")) return;
    await del.mutateAsync(id);
    nav({ to: "/circle", search: { tab: "challenges" } });
  }

  return (
    <div>
      <TopBar title="Team challenge" subtitle={challenge.category} right={<BackButton />} />
      <div className="flex flex-col gap-5 px-5 pt-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-4 py-4 animate-fade-in">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative font-display text-2xl leading-tight">{challenge.title}</div>
          {challenge.description && (
            <p className="mt-2 text-sm text-muted-foreground">{challenge.description}</p>
          )}
          <div className="mt-3 flex items-center justify-between">
            <span className="label-meta">
              {revealed ? "Revealed" : "Reveals in"}
            </span>
            <CountdownTimer target={deadlineMs} size="md" />
          </div>
        </div>

        {!revealed && myMember && (
          <Link
            to="/create"
            search={{ challenge: id } as any}
            className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary py-4 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 transition-all active:scale-[0.98] animate-fade-in"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-primary-foreground/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" /> Add my seal {mySealCount > 0 && <span className="rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs">{mySealCount}</span>}
          </Link>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <div className="label-section">Team · {members.length}</div>
            {!revealed && myMember && (
              <button
                onClick={() => setShowInvite((v) => !v)}
                className="flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" /> Invite more
              </button>
            )}
          </div>
          <div className="flex flex-col gap-3">
            {members.map((m) => {
              const completed = m.sealCount > 0;
              const userPosts = postsByUser[m.user_id] ?? [];
              return (
                <div key={m.user_id} className="surface rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={m.profile?.username ?? null} url={m.profile?.avatar_url ?? null} size="md" />
                    <div className="flex-1">
                      <div className="text-sm font-medium">@{m.profile?.username ?? "user"}</div>
                      {!revealed && (
                        <div className="text-xs text-muted-foreground">
                          {m.sealCount === 0 ? "no seals yet" : `${m.sealCount} sealed`}
                        </div>
                      )}
                      {revealed && (
                        <div className={cn("text-xs", completed ? "text-accent" : "text-destructive")}>
                          {completed ? `✅ ${m.sealCount} seal${m.sealCount === 1 ? "" : "s"}` : "❌ didn't finish"}
                        </div>
                      )}
                    </div>
                    {m.user_id === challenge.owner_id && (
                      <span className="rounded-full border border-border px-2 py-0.5 label-meta">Owner</span>
                    )}
                  </div>
                  {revealed && userPosts.length > 0 && (
                    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
                      {userPosts.map((p) => (
                        <SealView key={p.id} post={p} />
                      ))}
                    </div>
                  )}
                  {revealed && completed && !myMember && (
                    <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                      <Lock className="h-3 w-3" /> only members can open these
                    </div>
                  )}
                  {revealed && !completed && (
                    <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                      <Lock className="h-3 w-3" /> nothing sealed
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {showInvite && !revealed && (
          <InvitePanel challengeId={id} memberIds={members.map((m) => m.user_id)} onClose={() => setShowInvite(false)} />
        )}

        {isAdmin.data && !revealed && (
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

function SealView({ post }: { post: { id: string; content_type: string; text_content: string | null; caption: string | null; mediaUrls: string[]; audioUrl: string | null; } }) {
  return (
    <div className="flex flex-col gap-2">
      {post.mediaUrls.length > 0 && (
        <div className={cn("grid gap-1.5", post.mediaUrls.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {post.mediaUrls.map((u, i) => (
            isGroupVideoUrl(u) ? (
              <video key={i} src={u} controls playsInline className="aspect-square w-full rounded-lg object-cover bg-black" />
            ) : (
              <img key={i} src={u} alt="" className="aspect-square w-full rounded-lg object-cover" />
            )
          ))}
        </div>
      )}
      {post.text_content && (
        <p className="whitespace-pre-wrap rounded-lg bg-muted/40 px-3 py-2 text-sm">{post.text_content}</p>
      )}
      {post.audioUrl && <AudioPlayer src={post.audioUrl} />}
      {post.caption && <p className="text-xs italic text-muted-foreground">"{post.caption}"</p>}
    </div>
  );
}

function isGroupVideoUrl(url: string) {
  try {
    const u = new URL(url);
    return /\.(mp4|webm|mov|ogv|ogg|m4v)(\?|$)/i.test(u.pathname);
  } catch {
    return /\.(mp4|webm|mov|ogv|ogg|m4v)(\?|$)/i.test(url);
  }
}

function AudioPlayer({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { ref.current?.pause(); }, []);
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2">
      <button
        type="button"
        onClick={() => {
          const a = ref.current; if (!a) return;
          if (playing) { a.pause(); setPlaying(false); } else { a.play(); setPlaying(true); }
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <span className="text-xs text-muted-foreground">Voice note</span>
      <audio ref={ref} src={src} onEnded={() => setPlaying(false)} hidden />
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
        <button onClick={onClose} aria-label="Close" className="tap text-muted-foreground"><X className="h-4 w-4" /></button>
      </div>
      <div className="mb-2 flex items-center gap-2 rounded-lg border border-field bg-input focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/60 px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search friends"
          className="flex-1 bg-transparent min-h-8 min-w-0 text-base outline-none placeholder:text-subtle-foreground"
        />
      </div>
      {list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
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
                  on ? "border-primary bg-primary/10" : "border-border"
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
