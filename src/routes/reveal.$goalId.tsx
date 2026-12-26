import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  Lock,
  ChevronUp,
  ChevronDown,
  Pin,
  PinOff,
  Send,
  Trash2,
  MessageCircle,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { fetchRevealedGoal } from "@/lib/reveal.functions";
import {
  useRevealComments,
  useAddRevealComment,
  useDeleteRevealComment,
  useTogglePin,
} from "@/lib/api/reveal";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/connection-error";

export const Route = createFileRoute("/reveal/$goalId")({
  component: RevealScreen,
  head: () => ({
    meta: [{ title: "Reveal — LOCKEDIN" }],
  }),
});

function RevealScreen() {
  const { goalId } = Route.useParams();
  const { user } = useAuth();
  const fetcher = useServerFn(fetchRevealedGoal);
  const { data, isLoading } = useQuery({
    queryKey: ["reveal", goalId],
    queryFn: () => fetcher({ data: { goalId } }),
  });

  const [idx, setIdx] = useState(0);
  const [draft, setDraft] = useState("");
  const comments = useRevealComments(goalId);
  const addComment = useAddRevealComment(goalId);
  const delComment = useDeleteRevealComment(goalId);
  const togglePin = useTogglePin();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
        loading…
      </div>
    );
  }

  if (!data?.revealed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <Lock className="h-10 w-10 text-foreground/60" strokeWidth={1.4} />
        <p className="text-sm text-muted-foreground">Not unlocked yet.</p>
        <Link to="/" className="rounded-full border border-border px-4 py-2 text-sm">
          Back to vault
        </Link>
      </div>
    );
  }

  const allPosts = data.posts;
  const format = (data.goal as { format?: string }).format ?? "reel";
  // "final" → only the last sealed post. "highlights" → top 3 most recent.
  // "reel" (default) → every post.
  const posts =
    format === "final" && allPosts.length > 0
      ? [allPosts[allPosts.length - 1]]
      : format === "highlights"
        ? allPosts.slice(-3)
        : allPosts;
  const total = posts.length;
  const current = posts[Math.min(idx, Math.max(0, total - 1))];
  const profile = data.profile;
  const goal = data.goal;

  const next = () => setIdx((i) => Math.min(total - 1, i + 1));
  const prev = () => setIdx((i) => Math.max(0, i - 1));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    try {
      await addComment.mutateAsync(draft);
      setDraft("");
    } catch {
      /* surface via mutation state below */
    }
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur">
        <Link to="/" className="rounded-full border border-border p-2 text-muted-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex items-center gap-2.5">
          <Avatar name={profile?.username} url={profile?.avatar_url} size="sm" />
          <div className="text-left">
            <div className="text-sm font-medium leading-tight">@{profile?.username ?? "…"}</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {goal.category} · revealed
            </div>
          </div>
        </div>
        {data.isOwner ? (
          <button
            onClick={() => togglePin.mutate({ goalId, pinned: !goal.pinned })}
            className={cn(
              "rounded-full border p-2 transition-colors",
              goal.pinned
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border text-muted-foreground",
            )}
            aria-label={goal.pinned ? "Unpin from profile" : "Pin to profile"}
          >
            {goal.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </button>
        ) : (
          <div className="w-9" />
        )}
      </div>

      <div className="flex gap-1 px-4 pt-3">
        {posts.map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-0.5 flex-1 rounded-full",
              i < idx ? "bg-foreground/60" : i === idx ? "bg-foreground" : "bg-foreground/15",
            )}
          />
        ))}
      </div>

      <div className="px-5 pt-3">
        <h1 className="font-display text-3xl leading-tight">{goal.title}</h1>
        {goal.why && <p className="mt-1 text-[12px] text-muted-foreground">&ldquo;{goal.why}&rdquo;</p>}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {goal.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-primary">
              <Pin className="h-3 w-3" /> pinned
            </span>
          )}
          <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
            {format === "final" ? "final drop" : format === "highlights" ? "highlights" : "full reel"}
          </span>
        </div>
        {data.locked && data.isOwner && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] text-foreground/90">
            <Lock className="h-3.5 w-3.5 text-primary" />
            Only you can see this — sealed until reveal.
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="mx-5 mt-6 rounded-2xl border border-border bg-muted/40 px-6 py-12 text-center text-sm text-muted-foreground">
          Sealed but nothing was posted.
        </div>
      ) : (
        <div className="relative mt-3 px-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-muted">
            {current.mediaUrls && current.mediaUrls.length > 0 ? (
              <PostImages urls={current.mediaUrls} />
            ) : current.mediaUrl ? (
              isVideoUrl(current.mediaUrl) ? (
                <video src={current.mediaUrl} controls playsInline className="absolute inset-0 h-full w-full object-contain bg-black" />
              ) : (
                <img src={current.mediaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )
            ) : current.text_content ? (
              <div className="absolute inset-0 flex items-center justify-center overflow-auto p-8 text-center">
                <p className="font-display text-3xl leading-snug whitespace-pre-wrap">{current.text_content}</p>
              </div>
            ) : current.audioUrl ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-foreground/30 bg-foreground/5">
                  <MessageCircle className="h-7 w-7 text-foreground" strokeWidth={1.4} />
                </div>
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">voice note</p>
              </div>
            ) : current.caption ? (
              <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                <p className="font-display text-2xl leading-snug whitespace-pre-wrap">{current.caption}</p>
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                (empty)
              </div>
            )}
            <button
              type="button"
              onClick={prev}
              disabled={idx === 0}
              className="absolute left-0 top-0 h-full w-1/4 disabled:opacity-0"
              aria-label="Previous"
            />
            <button
              type="button"
              onClick={next}
              disabled={idx >= total - 1}
              className="absolute right-0 top-0 h-full w-1/4 disabled:opacity-0"
              aria-label="Next"
            />
          </div>

          {(current.mediaUrls?.length ?? 0) > 0 && current.text_content && (
            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-muted/40 px-3 py-2 text-sm text-foreground/90">{current.text_content}</p>
          )}

          {current.audioUrl && ((current.mediaUrls?.length ?? 0) > 0 || current.text_content) && (
            <audio controls src={current.audioUrl} className="mt-3 w-full" />
          )}
          {current.audioUrl && !((current.mediaUrls?.length ?? 0) > 0 || current.text_content) && (
            <audio controls src={current.audioUrl} className="mt-3 w-full" />
          )}

          <div className="mt-3">
            {current.caption && <p className="text-sm text-foreground">{current.caption}</p>}
            <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              sealed {new Date(current.created_at).toLocaleDateString()} · {idx + 1}/{total}
            </p>
          </div>



          <div className="mt-2 flex items-center justify-between text-muted-foreground">
            <button
              onClick={prev}
              disabled={idx === 0}
              className="flex items-center gap-1 text-[11px] disabled:opacity-30"
            >
              <ChevronUp className="h-3.5 w-3.5" /> prev
            </button>
            <button
              onClick={next}
              disabled={idx >= total - 1}
              className="flex items-center gap-1 text-[11px] disabled:opacity-30"
            >
              next <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {!data.locked && (
        <section className="mt-8 px-5">
          <div className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <MessageCircle className="h-3.5 w-3.5" />
            Comments
            <span className="text-foreground/60">{comments.data?.length ?? 0}</span>
          </div>

          <div className="flex flex-col gap-3">
            {(comments.data ?? []).length === 0 && (
              <p className="text-[12px] text-muted-foreground">Be the first to leave a receipt.</p>
            )}
            {(comments.data ?? []).map((c) => (
              <div key={c.id} className="flex items-start gap-3">
                <Avatar name={c.author?.username} url={c.author?.avatar_url ?? null} size="sm" />
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium">@{c.author?.username ?? "user"}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm text-foreground/90">{c.body}</p>
                </div>
                {user?.id === c.user_id && (
                  <button
                    onClick={() => delComment.mutate(c.id)}
                    className="rounded-full p-1.5 text-muted-foreground hover:text-destructive"
                    aria-label="Delete comment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              placeholder="Drop a comment…"
              className="flex-1 rounded-full border border-border bg-input px-4 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground"
            />
            <button
              type="submit"
              disabled={!draft.trim() || addComment.isPending}
              className="rounded-full bg-primary p-2.5 text-primary-foreground disabled:opacity-40"
              aria-label="Post comment"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          {addComment.error && (
            <p className="mt-2 text-[12px] text-destructive">
              {friendlyError(addComment.error)}
            </p>
          )}
        </section>
      )}

    </div>
  );
}

function isVideoUrl(url: string) {
  try {
    const u = new URL(url);
    return /\.(mp4|webm|mov|ogv|ogg|m4v)(\?|$)/i.test(u.pathname);
  } catch {
    return /\.(mp4|webm|mov|ogv|ogg|m4v)(\?|$)/i.test(url);
  }
}

function PostImages({ urls }: { urls: string[] }) {
  const [i, setI] = useState(0);
  const n = urls.length;
  const url = urls[i];
  const isVideo = isVideoUrl(url);
  return (
    <>
      {isVideo ? (
        <video
          key={i}
          src={url}
          controls
          playsInline
          className="absolute inset-0 h-full w-full object-contain bg-black"
        />
      ) : (
        <img
          key={i}
          src={url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {n > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center gap-1 px-6">
            {urls.map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  "h-0.5 flex-1 rounded-full",
                  idx === i ? "bg-white" : "bg-white/30",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setI((v) => Math.max(0, v - 1)); }}
            className="absolute left-1/4 top-0 z-10 h-full w-1/4"
            aria-label="Previous image"
          />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setI((v) => Math.min(n - 1, v + 1)); }}
            className="absolute right-1/4 top-0 z-10 h-full w-1/4"
            aria-label="Next image"
          />
          <div className="absolute right-2 top-2 z-10 rounded-full bg-background/70 px-2 py-0.5 text-[10px] tabular-nums text-foreground backdrop-blur">
            {i + 1}/{n}
          </div>
        </>
      )}
    </>
  );
}

