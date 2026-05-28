import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { Avatar } from "@/components/Avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, X, UserPlus, Loader2, Search, MessageSquare } from "lucide-react";
import { useProfiles } from "@/lib/api/goals";
import {
  useFriendRequests,
  useRespondFriendRequest,
  useRemoveFriend,
  useSearchUsers,
  useSendFriendRequest,
  useRelationStatus,
} from "@/lib/api/friends";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/friends")({
  component: FriendsPage,
  head: () => ({
    meta: [
      { title: "Friends — Your Circle" },
      {
        name: "description",
        content:
          "Find people on LOCKEDIN, accept requests, and curate the circle that sees your sealed posts.",
      },
      { property: "og:title", content: "Friends — Your Circle" },
      {
        property: "og:description",
        content:
          "Find people on LOCKEDIN, accept requests, and curate the circle that sees your sealed posts.",
      },
      {
        property: "og:url",
        content: "https://vault-drop-time.lovable.app/friends",
      },
    ],
    links: [
      {
        rel: "canonical",
        href: "https://vault-drop-time.lovable.app/friends",
      },
    ],
  }),
});

function FriendsPage() {
  const { user } = useAuth();
  const reqs = useFriendRequests();
  const respond = useRespondFriendRequest();
  const remove = useRemoveFriend();

  const incoming = (reqs.data ?? []).filter(
    (r) => r.status === "pending" && r.receiver_id === user?.id
  );
  const outgoing = (reqs.data ?? []).filter(
    (r) => r.status === "pending" && r.sender_id === user?.id
  );
  const accepted = (reqs.data ?? []).filter((r) => r.status === "accepted");

  const allUserIds = [
    ...incoming.map((r) => r.sender_id),
    ...outgoing.map((r) => r.receiver_id),
    ...accepted.map((r) => (r.sender_id === user?.id ? r.receiver_id : r.sender_id)),
  ];
  const profiles = useProfiles(allUserIds);

  return (
    <div>
      <TopBar
        title="Friends"
        subtitle="your circle"
        right={
          <Link
            to="/messages"
            className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
            aria-label="Messages"
          >
            <MessageSquare className="h-4 w-4" />
          </Link>
        }
      />


      <section className="px-5 pt-6">
        <FindPeople />
      </section>

      {incoming.length > 0 && (
        <section className="mt-8 px-5">
          <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Requests · {incoming.length}
          </h3>
          <div className="flex flex-col gap-2">
            {incoming.map((r) => {
              const p = profiles.data?.[r.sender_id];
              return (
                <div
                  key={r.id}
                  className="surface flex items-center justify-between rounded-2xl px-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.username} size="sm" />
                    <div>
                      <div className="text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-[11px] text-muted-foreground">wants to lock in</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => respond.mutate({ id: r.id, accept: false })}
                      className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
                      aria-label="Decline"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => respond.mutate({ id: r.id, accept: true })}
                      className="rounded-full bg-primary p-2 text-primary-foreground"
                      aria-label="Accept"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-8 px-5">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Friends · {accepted.length}
        </h3>
        {accepted.length === 0 ? (
          <div className="surface-subtle rounded-2xl px-4 py-6 text-center">
            <p className="text-[12px] text-muted-foreground">
              No friends yet. Search above to add someone.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {accepted.map((r) => {
              const otherId = r.sender_id === user?.id ? r.receiver_id : r.sender_id;
              const p = profiles.data?.[otherId];
              return (
                <div
                  key={r.id}
                  className="surface flex items-center justify-between rounded-2xl px-3 py-3"
                >
                  <Link
                    to="/u/$username"
                    params={{ username: p?.username ?? "" }}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <Avatar name={p?.username} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {p?.vault_score ?? 0} pts · {p?.streak ?? 0}d streak
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center gap-1">
                    <Link
                      to="/messages/$friendId"
                      params={{ friendId: otherId }}
                      className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
                      aria-label="Message"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => remove.mutate(otherId)}
                      className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {outgoing.length > 0 && (
        <section className="mt-8 px-5 pb-8">
          <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Sent · {outgoing.length}
          </h3>
          <div className="flex flex-col gap-2">
            {outgoing.map((r) => {
              const p = profiles.data?.[r.receiver_id];
              return (
                <div
                  key={r.id}
                  className="surface flex items-center justify-between rounded-2xl px-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.username} size="sm" />
                    <div>
                      <div className="text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-[11px] text-muted-foreground">pending…</div>
                    </div>
                  </div>
                  <button
                    onClick={() => remove.mutate(r.receiver_id)}
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function FindPeople() {
  const [q, setQ] = useState("");
  const results = useSearchUsers(q);
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by username"
          className="pl-9"
          autoCapitalize="off"
          autoCorrect="off"
        />
      </div>
      {q.trim().length >= 2 && (
        <div className="mt-3 flex flex-col gap-2">
          {results.isLoading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : (results.data ?? []).length === 0 ? (
            <p className="px-1 py-2 text-[12px] text-muted-foreground">No users found.</p>
          ) : (
            (results.data ?? []).map((p) => <SearchResultRow key={p.id} userId={p.id} username={p.username} />)
          )}
        </div>
      )}
    </div>
  );
}

function SearchResultRow({ userId, username }: { userId: string; username: string }) {
  const status = useRelationStatus(userId);
  const send = useSendFriendRequest();
  const respond = useRespondFriendRequest();
  const reqs = useFriendRequests();
  const { user } = useAuth();
  const row = (reqs.data ?? []).find(
    (r) =>
      (r.sender_id === user?.id && r.receiver_id === userId) ||
      (r.sender_id === userId && r.receiver_id === user?.id)
  );

  let action: React.ReactNode;
  if (status === "friends") {
    action = <span className="text-[11px] text-muted-foreground">Friends</span>;
  } else if (status === "outgoing") {
    action = <span className="text-[11px] text-muted-foreground">Requested</span>;
  } else if (status === "incoming" && row) {
    action = (
      <Button size="sm" onClick={() => respond.mutate({ id: row.id, accept: true })}>
        Accept
      </Button>
    );
  } else {
    action = (
      <Button size="sm" variant="outline" onClick={() => send.mutate(userId)} disabled={send.isPending}>
        <UserPlus className="h-3.5 w-3.5" /> Add
      </Button>
    );
  }

  return (
    <div className="surface flex items-center justify-between rounded-2xl px-3 py-2.5">
      <Link
        to="/u/$username"
        params={{ username }}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <Avatar name={username} size="sm" />
        <div className="truncate text-sm font-medium">@{username}</div>
      </Link>
      {action}
    </div>
  );
}
