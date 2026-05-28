import { useRef, useState } from "react";
import { Loader2, Image as ImageIcon, X, Trash2 } from "lucide-react";
import {
  dailyImageUrl,
  useCreateDailyPost,
  useDailyFeed,
  useDeleteDailyPost,
  useMyDailyToday,
  type DailyPostRow,
} from "@/lib/api/daily";
import { useProfiles } from "@/lib/api/goals";
import { useFriendIds } from "@/lib/api/friends";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/Avatar";

export function DailyFeed({ scope }: { scope: "friends" | "discover" }) {
  const { user } = useAuth();
  const feed = useDailyFeed();
  const friendIds = useFriendIds();
  const friendSet = new Set(friendIds.data ?? []);
  const today = useMyDailyToday();

  const visible = (feed.data ?? []).filter((p) => {
    if (p.user_id === user?.id) return true;
    return scope === "friends" ? friendSet.has(p.user_id) : true;
  });
  const profiles = useProfiles(visible.map((p) => p.user_id));

  return (
    <div className="flex flex-col gap-4">
      <DailyComposer existing={today.data ?? null} />
      {feed.isLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : visible.length === 0 ? (
        <div className="surface-subtle rounded-2xl px-4 py-6 text-center text-[12px] text-muted-foreground">
          {scope === "friends" ? "No daily posts from friends yet." : "Nobody posted today. Be first."}
        </div>
      ) : (
        visible.map((p) => (
          <DailyCard
            key={p.id}
            post={p}
            isMine={p.user_id === user?.id}
            username={profiles.data?.[p.user_id]?.username}
            emoji={profiles.data?.[p.user_id]?.avatar_emoji ?? "🔒"}
          />
        ))
      )}
    </div>
  );
}

function DailyComposer({ existing }: { existing: DailyPostRow | null }) {
  const create = useCreateDailyPost();
  const del = useDeleteDailyPost();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState("");

  if (existing) {
    return (
      <div className="surface-subtle rounded-2xl px-4 py-3 text-[12px] text-muted-foreground">
        You already posted today. Come back tomorrow.
        <button
          onClick={() => {
            if (confirm("Delete today's post?")) del.mutate(existing);
          }}
          className="ml-2 text-destructive underline-offset-4 hover:underline"
        >
          Delete it
        </button>
      </div>
    );
  }

  const previews = files.map((f) => URL.createObjectURL(f));

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Post your day</span>
        <span className="text-[10px] text-muted-foreground">1–2 photos · once a day</span>
      </div>
      {previews.length > 0 && (
        <div className="mb-2 grid grid-cols-2 gap-2">
          {previews.map((src, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              <img src={src} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-foreground"
                aria-label="Remove"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <Input
        placeholder="Say something about your day (optional)"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={280}
        className="mb-2"
      />
      <div className="flex items-center justify-between gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []).slice(0, 2);
            setFiles(picked);
          }}
        />
        <Button size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
          <ImageIcon className="mr-1 h-3.5 w-3.5" /> {files.length ? "Change photos" : "Pick photos"}
        </Button>
        <Button
          size="sm"
          disabled={files.length === 0 || create.isPending}
          onClick={async () => {
            try {
              await create.mutateAsync({ files, caption });
              setFiles([]);
              setCaption("");
            } catch (e: any) {
              alert(e?.message ?? "Failed to post");
            }
          }}
        >
          {create.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Post"}
        </Button>
      </div>
    </div>
  );
}

function DailyCard({
  post,
  isMine,
  username,
  emoji,
}: {
  post: DailyPostRow;
  isMine: boolean;
  username?: string;
  emoji: string;
}) {
  const del = useDeleteDailyPost();
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-base">{emoji}</span>
          <span className="font-mono text-[12px]">@{username ?? "user"}</span>
          <span className="text-[10px] text-muted-foreground">
            · {new Date(post.created_at).toLocaleDateString()}
          </span>
        </div>
        {isMine && (
          <button
            onClick={() => {
              if (confirm("Delete this post?")) del.mutate(post);
            }}
            className="text-muted-foreground hover:text-destructive"
            aria-label="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className={`grid gap-0.5 ${post.image_paths.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {post.image_paths.map((p) => (
          <img
            key={p}
            src={dailyImageUrl(p)}
            alt=""
            className="aspect-square w-full object-cover"
            loading="lazy"
          />
        ))}
      </div>
      {post.caption && (
        <p className="px-3 py-2 text-[13px] text-foreground">{post.caption}</p>
      )}
    </div>
  );
}
