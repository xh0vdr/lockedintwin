import { Lock, Flame, Eye, Image as ImageIcon, FileText } from "lucide-react";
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
    <article className="surface relative overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5">
          <Avatar name={profile?.username} size="sm" />
          <div>
            <div className="text-sm font-medium leading-tight">
              @{profile?.username ?? "…"}{isMine && <span className="ml-1 text-[10px] text-muted-foreground">· you</span>}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {goal.category.toLowerCase()} · {goal.title}
            </div>
          </div>
        </div>
        <TypeIcon className="h-4 w-4 text-muted-foreground" />
      </div>

      <div className="relative mx-4 aspect-square overflow-hidden rounded-xl border border-border bg-muted">
        {content?.revealed && content.mediaUrl ? (
          <img src={content.mediaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : content?.revealed && content.text_content ? (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <p className="font-display text-2xl leading-snug">{content.text_content}</p>
          </div>
        ) : (
          <>
            {/* Blurred ghost preview — hints there's something underneath */}
            <div
              className="absolute inset-0 scale-125 blur-2xl opacity-60"
              style={{ background: ghostGradient(post.id) }}
              aria-hidden
            />
            <div className="absolute inset-0 bg-background/30 backdrop-blur-md" aria-hidden />
            <div className="absolute inset-0 grid-noise opacity-20" aria-hidden />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="rounded-full border border-border/60 bg-background/60 p-3 backdrop-blur-sm">
                <Lock className="h-7 w-7 text-foreground/80 animate-pulse-soft" strokeWidth={1.5} />
              </div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">sealed</div>
              <CountdownTimer target={deadlineMs} size="md" />
            </div>
            {/* Progress bar — fills as deadline approaches */}
            <SealProgress goalId={goal.id} deadlineMs={deadlineMs} />
          </>
        )}
        {isRevealed && content?.revealed && (
          <div className="absolute right-2 top-2 rounded-full border border-border bg-background/80 px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur">
            unlocked
          </div>
        )}
      </div>

      <div className="px-4 pt-3 text-sm text-muted-foreground">
        {content?.revealed && content.caption
          ? <span className="text-foreground">{content.caption}</span>
          : <span className="italic">sealed until reveal</span>}
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1.5">
          <HypeBtn icon={Lock} count={reactions.lock} active={myReactions.has("lock")} onClick={() => handleHype("lock")} />
          <HypeBtn icon={Flame} count={reactions.fire} active={myReactions.has("fire")} onClick={() => handleHype("fire")} />
          <HypeBtn icon={Eye} count={reactions.eyes} active={myReactions.has("eyes")} onClick={() => handleHype("eyes")} />
        </div>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
          {isRevealed ? "hype" : "blind hype"}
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
        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors",
        active ? "border-foreground/40 bg-foreground/5 text-foreground" : "border-border bg-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.2 : 1.8} />
      <span className="font-mono text-xs tabular-nums">{count}</span>
    </button>
  );
}
