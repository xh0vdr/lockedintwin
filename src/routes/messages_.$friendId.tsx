import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { TopBar } from "@/components/TopBar";
import { LoadingState } from "@/components/ui/state";
import { Avatar } from "@/components/Avatar";
import { Send, Loader2 } from "lucide-react";
import { useChat, useSendMessage, useMarkRead } from "@/lib/api/messages";
import { useProfiles } from "@/lib/api/goals";
import { useFriendIds } from "@/lib/api/friends";
import { useAuth } from "@/hooks/useAuth";
import { friendlyError } from "@/lib/connection-error";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/messages_/$friendId")({
  component: ChatPage,
  head: () => ({ meta: [
    { title: "Chat — LOCKEDIN" },
    { name: "description", content: "Direct messages with a friend." },
    { property: "og:title", content: "Chat — LOCKEDIN" },
    { property: "og:description", content: "Direct messages with a friend." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function ChatPage() {
  const { friendId } = Route.useParams();
  const { user } = useAuth();
  const friendIds = useFriendIds();
  const profiles = useProfiles([friendId]);
  const chat = useChat(friendId);
  const send = useSendMessage(friendId);
  const markRead = useMarkRead(friendId);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const friend = profiles.data?.[friendId];
  const isFriend = (friendIds.data ?? []).includes(friendId);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [chat.data?.length]);

  // Mark incoming messages read whenever the chat updates
  useEffect(() => {
    if (chat.data && chat.data.some((m) => m.sender_id === friendId && !m.read_at)) {
      markRead.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.data?.length, friendId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || send.isPending) return;
    const text = draft;
    setDraft("");
    try {
      await send.mutateAsync(text);
    } catch (err) {
      setDraft(text);
      console.error(err);
    }
  }

  return (
    <div className="flex h-[100dvh] flex-col">
      <TopBar
        title={friend ? `@${friend.username}` : "Chat"}
        subtitle={isFriend ? "direct message" : "not in your circle"}
        right={
          <BackButton fallback="/messages" />
        }
      />

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-4 pt-4">
        {chat.isLoading ? (
          <LoadingState />
        ) : chat.isError ? (<div className="space-y-3 py-6 text-center"><p className="text-sm text-muted-foreground">The conversation couldn’t load.</p><Button variant="outline" onClick={() => chat.refetch()}>Try again</Button></div>) : (chat.data ?? []).length === 0 ? (
          <div className="surface-subtle mt-6 rounded-2xl px-4 py-8 text-center">
            <Avatar name={friend?.username} url={friend?.avatar_url} size="lg" />
            <p className="mt-4 text-sm text-muted-foreground">
              Say hi to @{friend?.username ?? "…"}.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {(chat.data ?? []).map((m) => {
              const mine = m.sender_id === user?.id;
              return (
                <div
                  key={m.id}
                  className={cn(
                    "max-w-[78%] rounded-2xl px-3.5 py-2 text-sm",
                    mine
                      ? "self-end bg-primary text-primary-foreground"
                      : "self-start surface",
                  )}
                >
                  <div className="whitespace-pre-wrap break-words">{m.body}</div>
                  <div className={cn("mt-1 text-xs", mine ? "text-primary-foreground/80" : "text-muted-foreground")}>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {send.isError && <p role="alert" className="px-4 py-2 text-sm text-destructive">{friendlyError(send.error)}</p>}
      {isFriend ? (
        <form
          onSubmit={submit}
          className="sticky bottom-0 flex items-end gap-2 border-t border-border bg-background/95 px-3 pt-3 backdrop-blur-xl"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(e);
              }
            }}
            aria-label="Message"
            placeholder="Message…"
            rows={1}
            maxLength={2000}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-field bg-input px-3 py-2 text-base placeholder:text-subtle-foreground focus:border-primary"
          />
          <button
            type="submit"
            disabled={!draft.trim() || send.isPending}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
            aria-label="Send"
          >
            {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      ) : (
        <div className="border-t border-border bg-background/95 px-4 py-4 text-center text-sm text-muted-foreground">
          You can only message friends. Add them in Circle’s Friends section.
        </div>
      )}
    </div>
  );
}
