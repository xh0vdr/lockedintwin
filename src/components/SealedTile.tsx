import { Lock, Flame, Eye, Image as ImageIcon, FileText, Sparkles } from "lucide-react";
import { CountdownTimer } from "./CountdownTimer";
import { useState } from "react";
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
  deadline: string; // ISO
}
export interface TileProfile {
  username: string;
  avatar_emoji: string | null;
}

export function SealedTile({
  post, goal, profile, reactions, myReactions,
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
    queryKey: ["post-content", post.id, isRevealed, isMine],
    queryFn: () => fetchContent({ data: { postId: post.id } }),
    enabled: isRevealed || isMine,
  });

  function handleHype(r: "lock" | "fire" | "eyes") {
    toggle.mutate({ postId: post.id, reaction: r, on: !myReactions.has(r) });
  }

  return (
    <article className="frost relative overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-base">{profile?.avatar_emoji ?? "🔥"}</div>
          <div>
            <div className="text-sm font-semibold leading-tight">
              @{profile?.username ?? "…"}{isMine && <span className="ml-1 text-[10px] text-primary">(you)</span>}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {goal.category} · {goal.title}
            </div>
          </div>
        </div>
        <TypeIcon className="h-4 w-4 text-muted-foreground" />
      </div>

      <div className="relative mx-4 aspect-square overflow-hidden rounded-xl border border-border bg-gradient-to-br from-muted to-card shimmer">
        {content?.revealed && content.mediaUrl ? (
          <img src={content.mediaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : content?.revealed && content.text_content ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <p className="font-display text-xl leading-tight tracking-wide">{content.text_content}</p>
          </div>
        ) : (
          <>
            <div className="absolute inset-0 grid-noise opacity-40" />
            <div className="absolute inset-0 backdrop-blur-2xl" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <Lock className="h-12 w-12 text-primary animate-pulse-lock" strokeWidth={1.5} />
              <div className="font-display text-xs tracking-[0.3em] text-muted-foreground">SEALED</div>
              <CountdownTimer target={deadlineMs} size="md" />
            </div>
          </>
        )}
        {isRevealed && content?.revealed && (
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-primary-foreground">
            <Sparkles className="h-2.5 w-2.5" /> unlocked
          </div>
        )}
      </div>

      <div className="px-4 pt-3 text-sm italic text-muted-foreground">
        {content?.revealed && content.caption
          ? <span className="not-italic text-foreground">{content.caption}</span>
          : <>Something's cooking… <Lock className="inline h-3 w-3" /></>}
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1">
          <HypeBtn icon={Lock} count={reactions.lock} active={myReactions.has("lock")} onClick={() => handleHype("lock")} />
          <HypeBtn icon={Flame} count={reactions.fire} active={myReactions.has("fire")} onClick={() => handleHype("fire")} />
          <HypeBtn icon={Eye} count={reactions.eyes} active={myReactions.has("eyes")} onClick={() => handleHype("eyes")} />
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {isRevealed ? "live hype" : "blind hype"}
        </div>
      </div>
    </article>
  );
}

function HypeBtn({ icon: Icon, count, active, onClick }: { icon: typeof Lock; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 rounded-full border px-3 py-1.5 transition-all",
        active ? "border-primary bg-primary/10 text-primary" : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.5 : 2} />
      <span className="font-mono text-xs font-bold tabular-nums">{count}</span>
    </button>
  );
}
