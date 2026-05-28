import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Lock, ChevronUp, ChevronDown } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { fetchRevealedGoal } from "@/lib/reveal.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reveal/$goalId")({
  component: RevealScreen,
  head: () => ({
    meta: [{ title: "Reveal — LOCKEDIN" }],
  }),
});

function RevealScreen() {
  const { goalId } = Route.useParams();
  const fetcher = useServerFn(fetchRevealedGoal);
  const { data, isLoading } = useQuery({
    queryKey: ["reveal", goalId],
    queryFn: () => fetcher({ data: { goalId } }),
  });

  const [idx, setIdx] = useState(0);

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

  const posts = data.posts;
  const total = posts.length;
  const current = posts[idx];
  const profile = data.profile;
  const goal = data.goal;

  const next = () => setIdx((i) => Math.min(total - 1, i + 1));
  const prev = () => setIdx((i) => Math.max(0, i - 1));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between px-4 py-3">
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
        <div className="font-mono text-xs text-muted-foreground tabular-nums">
          {idx + 1}/{total}
        </div>
      </div>

      <div className="flex gap-1 px-4 pb-2">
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

      <div className="px-5 pb-2">
        <h1 className="font-display text-3xl leading-tight">{goal.title}</h1>
        {goal.why && (
          <p className="mt-1 text-[12px] text-muted-foreground">"{goal.why}"</p>
        )}
      </div>

      {total === 0 ? (
        <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted-foreground">
          Sealed but nothing was posted.
        </div>
      ) : (
        <div className="relative flex flex-1 flex-col">
          <div className="relative mx-5 flex-1 overflow-hidden rounded-2xl border border-border bg-muted">
            {current.mediaUrl ? (
              <img src={current.mediaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : current.text_content ? (
              <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                <p className="font-display text-3xl leading-snug">{current.text_content}</p>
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
              className="absolute left-0 top-0 h-full w-1/3 disabled:opacity-0"
              aria-label="Previous"
            />
            <button
              type="button"
              onClick={next}
              disabled={idx >= total - 1}
              className="absolute right-0 top-0 h-full w-2/3 disabled:opacity-0"
              aria-label="Next"
            />
          </div>

          <div className="px-5 py-4">
            {current.caption && (
              <p className="text-sm text-foreground">{current.caption}</p>
            )}
            <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              sealed {new Date(current.created_at).toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center justify-between px-5 pb-6 text-muted-foreground">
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
    </div>
  );
}
