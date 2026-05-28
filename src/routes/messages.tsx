import { createFileRoute, Link } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Avatar } from "@/components/Avatar";
import { MessageSquare } from "lucide-react";
import { useConversations } from "@/lib/api/messages";
import { useProfiles } from "@/lib/api/goals";
import { useFriendIds } from "@/lib/api/friends";

export const Route = createFileRoute("/messages")({
  component: MessagesPage,
  head: () => ({
    meta: [
      { title: "Messages — Talk to your circle" },
      { name: "description", content: "Direct messages with your LOCKEDIN friends." },
    ],
  }),
});

function formatWhen(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function MessagesPage() {
  const convos = useConversations();
  const friendIds = useFriendIds();
  const allIds = [
    ...(convos.data ?? []).map((c) => c.friendId),
    ...(friendIds.data ?? []),
  ];
  const profiles = useProfiles(allIds);

  const convoIds = new Set((convos.data ?? []).map((c) => c.friendId));
  const friendsWithoutConvo = (friendIds.data ?? []).filter((id) => !convoIds.has(id));

  return (
    <div>
      <TopBar title="Messages" subtitle="your circle, in DMs" />

      <section className="px-5 pt-6">
        {(convos.data ?? []).length === 0 && friendsWithoutConvo.length === 0 ? (
          <div className="surface-subtle rounded-2xl px-4 py-10 text-center">
            <MessageSquare className="mx-auto h-5 w-5 text-muted-foreground" />
            <p className="mt-3 text-[12px] text-muted-foreground">
              Add friends first — you can only DM your circle.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {(convos.data ?? []).map((c) => {
              const p = profiles.data?.[c.friendId];
              return (
                <Link
                  key={c.friendId}
                  to="/messages_/$friendId"
                  params={{ friendId: c.friendId }}
                  className="surface flex items-center gap-3 rounded-2xl px-3 py-3 hover:border-foreground/40"
                >
                  <Avatar name={p?.username} url={p?.avatar_url} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-[10px] text-muted-foreground">{formatWhen(c.last.created_at)}</div>
                    </div>
                    <div className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {c.last.body}
                    </div>
                  </div>
                  {c.unread > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                      {c.unread}
                    </span>
                  )}
                </Link>
              );
            })}

            {friendsWithoutConvo.length > 0 && (
              <>
                <h3 className="mt-6 mb-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  Start a chat
                </h3>
                {friendsWithoutConvo.map((id) => {
                  const p = profiles.data?.[id];
                  return (
                    <Link
                      key={id}
                      to="/messages_/$friendId"
                      params={{ friendId: id }}
                      className="surface flex items-center gap-3 rounded-2xl px-3 py-3 hover:border-foreground/40"
                    >
                      <Avatar name={p?.username} url={p?.avatar_url} size="sm" />
                      <div className="min-w-0 flex-1 truncate text-sm font-medium">
                        @{p?.username ?? "…"}
                      </div>
                      <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  );
                })}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
