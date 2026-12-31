import { Lock, Flame, Eye, Image as ImageIcon, FileText } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CountdownTimer } from "./CountdownTimer";
import { Avatar } from "./Avatar";
import { cn } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { fetchPostContent } from "@/lib/posts.functions";
import { useToggleReaction, type ReactionCounts } from "@/lib/api/posts";
import { useAuth } from "@/hooks/useAuth";

const typeIcon: Record<string, typeof Lock> = { photo: ImageIcon, text: FileText };

export interface TilePost {
  id: string;
  goal_id: string;
  user_id: string;
  content_type: string;
}
export interface TileGoal {
  id: string;
  title: string;
  category: string;
  deadline: string;
  created_at: string;
}
export interface TileProfile {
  username: string;
  avatar_emoji: string | null;
  avatar_url?: string | null;
}

export function SealedTile({
  post,
  goal,
  profile,
  reactions,
  myReactions,
}: {
  post: TilePost;
  goal: TileGoal;
  profile?: TileProfile;
  reactions: ReactionCounts;
  myReactions: Set<string>;
}) {
  const { user } = useAuth();
  const TypeIcon = typeIcon[post.content_type] ?? FileText;
  const isMine = user?.id === post.user_id;
  const deadlineMs = new Date(goal.deadline).getTime();
  const isRevealed = deadlineMs <= Date.now();
  const toggle = useToggleReaction();

  const fetchContent = useServerFn(fetchPostContent);
  const { data: content } = useQuery({
    queryKey: ["post-content", post.id, isRevealed],
    queryFn: () => fetchContent({ data: { postId: post.id } }),
    enabled: isRevealed,
  });
  const revealedContent = isRevealed && content?.revealed ? content : null;
  // Revealed goal, but its format leaves this seal out.
  const notShared = isRevealed && content?.revealed === false;

  function handleHype(r: "lock" | "fire" | "eyes") {
    toggle.mutate({ postId: post.id, reaction: r, on: !myReactions.has(r) });
  }

  // Swipe-to-hype: right-swipe past threshold fires 🔒 reaction
  const startX = useRef<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [flash, setFlash] = useState(false);
  const SWIPE_THRESHOLD = 80;

  function onTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
  }
  function onTouchMove(e: React.TouchEvent) {
    if (startX.current == null) return;
    const dx = e.touches[0].clientX - startX.current;
    if (dx > 0) setDragX(Math.min(dx, 140));
  }
  function onTouchEnd() {
    if (dragX > SWIPE_THRESHOLD) {
      if (!myReactions.has("lock")) {
        toggle.mutate({ postId: post.id, reaction: "lock", on: true });
        try { navigator.vibrate?.(30); } catch {}
      }
      setFlash(true);
      setTimeout(() => setFlash(false), 500);
    }
    setDragX(0);
    startX.current = null;
  }

  return (
    <article
      className="surface relative overflow-hidden rounded-2xl touch-pan-y"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{ transform: dragX ? `translateX(${dragX * 0.3}px)` : undefined, transition: dragX ? "none" : "transform 200ms" }}
    >
      {dragX > 20 && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-4"
          style={{ opacity: Math.min(1, dragX / SWIPE_THRESHOLD) }}
        >
          <div className="rounded-full bg-foreground/10 p-2 backdrop-blur">
            <Lock className="h-4 w-4 text-foreground" strokeWidth={2.4} />
          </div>
        </div>
      )}
      {flash && (
        <div className="pointer-events-none absolute inset-0 z-10 animate-pulse-soft rounded-2xl ring-2 ring-foreground/40" />
      )}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5">
          <Avatar name={profile?.username} url={profile?.avatar_url} size="sm" />
          <div>
            <div className="text-sm font-medium leading-tight">
              @{profile?.username ?? "…"}
              {isMine && <span className="ml-1 text-xs text-muted-foreground">· you</span>}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {goal.category.toLowerCase()} · {goal.title}
            </div>
          </div>
        </div>
        {isRevealed ? (
          <Link
            to="/reveal/$goalId"
            params={{ goalId: goal.id }}
            className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs text-foreground"
          >
            Open
          </Link>
        ) : (
          <TypeIcon className="h-4 w-4 text-muted-foreground" />
        )}
      </div>

      <div className="relative mx-4 aspect-square overflow-hidden rounded-xl border border-border bg-muted">
        {revealedContent?.mediaUrl ? (
          <img
            src={revealedContent.mediaUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover animate-reveal"
          />
        ) : revealedContent?.text_content ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center animate-reveal">
            <p className="font-display text-2xl leading-snug">{revealedContent.text_content}</p>
          </div>
        ) : (
          <>
            {/* Blurred ghost preview — hints there's something underneath */}
            <div
              className="absolute inset-0 scale-125 blur-2xl opacity-60"
              style={{ background: ghostGradient(post.id) }}
              aria-hidden
            />
            <div className="absolute inset-0 bg-background/30" aria-hidden />
            <div className="absolute inset-0 grid-noise opacity-20" aria-hidden />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="rounded-full border border-border/60 bg-background/60 p-3 backdrop-blur-sm">
                <Lock className="h-7 w-7 text-foreground/80 animate-pulse-soft" strokeWidth={1.5} />
              </div>
              <div className="text-xs text-muted-foreground">
                {notShared ? "Not shared in this reveal" : "Sealed"}
              </div>
              {!notShared && <CountdownTimer target={deadlineMs} size="md" />}
            </div>
            {/* Progress bar — fills as deadline approaches */}
            <SealProgress goalId={goal.id} deadlineMs={deadlineMs} createdMs={new Date(goal.created_at).getTime()} />
          </>
        )}
        {revealedContent && (
          <div className="absolute right-2 top-2 rounded-full border border-border bg-background/80 px-2 py-0.5 label-meta backdrop-blur">
            Unlocked
          </div>
        )}
      </div>

      <div className="px-4 pt-3 text-sm text-muted-foreground">
        {revealedContent?.caption ? (
          <span className="text-foreground">{revealedContent.caption}</span>
        ) : (
          <span className="italic">
            {notShared
              ? "The owner's reveal format keeps this one private."
              : isRevealed ? "No caption" : "Sealed until reveal"}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1.5">
          <HypeBtn
            icon={Lock}
            label="Respect"
            count={reactions.lock}
            active={myReactions.has("lock")}
            onClick={() => handleHype("lock")}
          />
          <HypeBtn
            icon={Flame}
            label="Fire"
            count={reactions.fire}
            active={myReactions.has("fire")}
            onClick={() => handleHype("fire")}
          />
          <HypeBtn
            icon={Eye}
            label="Watching"
            count={reactions.eyes}
            active={myReactions.has("eyes")}
            onClick={() => handleHype("eyes")}
          />
        </div>
        <div className="label-meta">
          {isRevealed ? "Hype" : "Blind hype"}
        </div>
      </div>
    </article>
  );
}

function HypeBtn({
  icon: Icon,
  label,
  count,
  active,
  onClick,
}: {
  icon: typeof Lock;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={`${label}, ${count}`}
      aria-pressed={active}
      className={cn(
        "flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 transition-colors",
        active
          ? "border-foreground/40 bg-foreground/5 text-foreground"
          : "border-border bg-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.2 : 1.8} />
      <span className="font-mono text-xs tabular-nums">{count}</span>
    </button>
  );
}

// Deterministic gradient from post id — gives each sealed tile a unique
// "something is under there" ghost without leaking the actual content.
function ghostGradient(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  // Stay in the copper family, so tiles differ without adding competing colours.
  const a = 14 + (h % 24);
  const b = 22 + ((h >>> 5) % 26);
  const c = 16 + ((h >>> 10) % 20);
  return `radial-gradient(circle at 30% 20%, hsl(${a} 34% 38%), transparent 60%), radial-gradient(circle at 70% 80%, hsl(${b} 30% 32%), transparent 55%), linear-gradient(135deg, hsl(${c} 18% 15%), hsl(${a} 22% 10%))`;
}

// Progress bar across the bottom of a sealed tile — fills from 0 → 100% as
// the deadline approaches, using the goal's actual created_at window.
function SealProgress({ goalId, deadlineMs, createdMs }: { goalId: string; deadlineMs: number; createdMs: number }) {
  const windowMs = Math.max(1, deadlineMs - createdMs);
  const now = Date.now();
  const pct = Math.max(0, Math.min(100, ((now - createdMs) / windowMs) * 100));
  return (
    <div className="absolute inset-x-0 bottom-0 h-1 bg-foreground/5" aria-hidden data-goal={goalId}>
      <div
        className="h-full bg-foreground/40 transition-[width] duration-1000"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
