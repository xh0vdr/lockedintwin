import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Loader2, Image as ImageIcon, X, Trash2, MessageCircle, Send } from "lucide-react";
import {
  useAddDailyComment,
  useCreateDailyPost,
  useDailyComments,
  useDailyFeed,
  useDailyImageUrls,
  useDeleteDailyComment,
  useDeleteDailyPost,
  type DailyPostRow,
} from "@/lib/api/daily";
import { useProfiles } from "@/lib/api/goals";
import { useFriendIds } from "@/lib/api/friends";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/lib/api/admin";
import { friendlyError } from "@/lib/connection-error";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/Avatar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ReportButton } from "@/components/ReportButton";
import { DailyReactionsBar } from "@/components/DailyReactionsBar";

export function DailyFeed({ scope }: { scope: "friends" | "discover" | "all" }) {
  const { user } = useAuth();
  const feed = useDailyFeed();
  const friendIds = useFriendIds();
  const friendSet = new Set(friendIds.data ?? []);

  const visible = (feed.data ?? []).filter((p) => {
    if (p.user_id === user?.id) return true;
    if (scope === "all") return true;
    return scope === "friends" ? friendSet.has(p.user_id) : true;
  });
  const profiles = useProfiles(visible.map((p) => p.user_id));
  const images = useDailyImageUrls(visible.flatMap((p) => p.image_paths));

  return (
    <div className="flex flex-col gap-4">
      <DailyComposer />
      {feed.isLoading ? (
        <LoadingState />
      ) : feed.isError ? (
        <EmptyState message="Daily posts couldn’t load." action={<Button variant="outline" onClick={() => feed.refetch()}>Try again</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState message={scope === "friends" ? "No daily posts from friends yet." : "Nobody posted today. Be first."} />
      ) : (
        visible.map((p) => (
          <DailyCard
            key={p.id}
            post={p}
            imageUrls={images.data}
            isMine={p.user_id === user?.id}
            username={profiles.data?.[p.user_id]?.username}
            avatarUrl={profiles.data?.[p.user_id]?.avatar_url}
          />
        ))
      )}
    </div>
  );
}

function DailyComposer() {
  const create = useCreateDailyPost();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState("");

  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="label-section">Post your day</span>
        <span className="text-xs text-muted-foreground">up to 2 photos</span>
      </div>
      {previews.length > 0 && (
        <div className="mb-2 grid grid-cols-2 gap-2">
          {previews.map((src, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
              <img src={src} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))}
                className="tap absolute right-0 top-0"
                aria-label={`Remove photo ${i + 1}`}
              >
                <span className="rounded-full bg-background/80 p-1.5"><X className="h-4 w-4" /></span>
              </button>
            </div>
          ))}
        </div>
      )}
      <Input
        aria-label="Caption"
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
              toast.error(friendlyError(e, "Failed to post"));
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
  imageUrls,
  isMine,
  username,
  avatarUrl,
}: {
  post: DailyPostRow;
  imageUrls: Record<string, string> | undefined;
  isMine: boolean;
  username?: string;
  avatarUrl?: string | null;
}) {
  const del = useDeleteDailyPost();
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between px-3 py-2">
        <Link
          to="/u/$username"
          params={{ username: username ?? "" }}
          className="flex min-h-11 items-center gap-2 hover:text-primary"
        >
          <Avatar name={username} url={avatarUrl} size="sm" />
          <span className="text-sm font-medium">@{username ?? "user"}</span>
          <span className="text-xs text-muted-foreground">
            · {new Date(post.created_at).toLocaleDateString()}
          </span>
        </Link>
        {isMine && (
          <ConfirmDialog
            trigger={(open) => <Button variant="ghost" size="icon" aria-label="Delete this daily" onClick={open}><Trash2 /></Button>}
            title="Delete this daily?"
            description="The photos, comments and reactions go with it."
            confirmLabel="Delete"
            onConfirm={() => del.mutateAsync(post)}
          />
        )}
        {!isMine && <ReportButton type="daily" id={post.id} userId={post.user_id} compact />}
      </div>
      <div className={`grid gap-0.5 ${post.image_paths.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {post.image_paths.map((p) => {
          const src = imageUrls?.[p];
          return (
            <div key={p} className="flex aspect-square items-center justify-center bg-muted">
              {src ? (
                <img src={src} alt={post.caption ?? `Photo from ${username ?? "a friend"}’s day`} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                imageUrls && <span className="text-sm text-muted-foreground">Photo unavailable</span>
              )}
            </div>
          );
        })}
      </div>
      {post.caption && (
        <p className="px-3 py-2 text-sm text-foreground">{post.caption}</p>
      )}
      <DailyReactionsBar postId={post.id} />
      <DailyComments postId={post.id} />
    </div>
  );
}

function DailyComments({ postId }: { postId: string }) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const comments = useDailyComments(postId);
  const add = useAddDailyComment(postId);
  const del = useDeleteDailyComment(postId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const list = comments.data ?? [];
  const profiles = useProfiles(list.map((c) => c.user_id));

  return (
    <div className="border-t border-border px-3 py-2">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        {list.length > 0 ? `${list.length} comment${list.length === 1 ? "" : "s"}` : "Comment"}
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          {list.map((c) => {
            const p = profiles.data?.[c.user_id];
            const mine = c.user_id === user?.id;
            const canDelete = mine || isAdmin.data;
            return (
              <div key={c.id} className="flex items-start justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <span className="font-medium text-muted-foreground">@{p?.username ?? "user"}</span>{" "}
                  <span className="break-words">{c.body}</span>
                </div>
                {canDelete && (
                  <button
                    onClick={() => del.mutate(c.id)}
                    className="tap -my-2 shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label="Delete comment"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || add.isPending) return;
              const text = draft;
              setDraft("");
              add.mutateAsync(text).catch(() => setDraft(text));
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Comment"
              placeholder="Add a comment…"
              maxLength={300}
              className="flex-1"
            />
            <Button type="submit" size="sm" aria-label="Post comment" disabled={!draft.trim() || add.isPending}>
              {add.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
