import { Lock, Flame, Eye, Image, Video, FileText, Mic } from "lucide-react";
import { CountdownTimer } from "./CountdownTimer";
import { userById, goalById, type SealedPost } from "@/lib/mockData";
import { useState } from "react";
import { cn } from "@/lib/utils";

const typeIcon = { photo: Image, video: Video, text: FileText, voice: Mic };

export function SealedTile({ post }: { post: SealedPost }) {
  const user = userById(post.userId);
  const goal = goalById(post.goalId);
  const TypeIcon = typeIcon[post.type];
  const [hyped, setHyped] = useState<null | "lock" | "fire" | "eyes">(null);
  const isMine = post.userId === "u0";

  return (
    <article className="frost relative overflow-hidden rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-base">{user.avatar}</div>
          <div>
            <div className="text-sm font-semibold leading-tight">@{user.handle}{isMine && <span className="ml-1 text-[10px] text-primary">(you)</span>}</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {goal.category} · {goal.title}
            </div>
          </div>
        </div>
        <TypeIcon className="h-4 w-4 text-muted-foreground" />
      </div>

      {/* Sealed media */}
      <div className="relative mx-4 aspect-square overflow-hidden rounded-xl border border-border bg-gradient-to-br from-muted to-card shimmer">
        {/* blurred noise */}
        <div className="absolute inset-0 grid-noise opacity-40" />
        <div className="absolute inset-0 backdrop-blur-2xl" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <Lock className="h-12 w-12 text-primary animate-pulse-lock" strokeWidth={1.5} />
          <div className="font-display text-xs tracking-[0.3em] text-muted-foreground">SEALED</div>
          <CountdownTimer target={post.unlocksAt} size="md" />
        </div>
      </div>

      {/* Caption placeholder */}
      <div className="px-4 pt-3 text-sm italic text-muted-foreground">
        Something's cooking… <Lock className="inline h-3 w-3" />
      </div>

      {/* Blind hype row */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-1">
          <HypeBtn icon={Lock} count={post.hype.lock + (hyped === "lock" ? 1 : 0)} active={hyped === "lock"} onClick={() => setHyped(hyped === "lock" ? null : "lock")} />
          <HypeBtn icon={Flame} count={post.hype.fire + (hyped === "fire" ? 1 : 0)} active={hyped === "fire"} onClick={() => setHyped(hyped === "fire" ? null : "fire")} />
          <HypeBtn icon={Eye} count={post.hype.eyes + (hyped === "eyes" ? 1 : 0)} active={hyped === "eyes"} onClick={() => setHyped(hyped === "eyes" ? null : "eyes")} />
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          blind hype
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
        active
          ? "border-primary bg-primary/10 text-primary"
          : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.5 : 2} />
      <span className="font-mono text-xs font-bold tabular-nums">{count}</span>
    </button>
  );
}
