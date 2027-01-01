import { Link } from "@tanstack/react-router";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Avatar } from "@/components/Avatar";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { friendlyError } from "@/lib/connection-error";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Check, X, UserPlus, Search, MessageSquare } from "lucide-react";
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

export function CircleFriends({ tab, query, onQueryChange }: { tab: string; query: string; onQueryChange: (value: string) => void }) {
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
      {reqs.isLoading || profiles.isLoading ? <LoadingState label="Loading your circle" /> : reqs.isError || profiles.isError ? <EmptyState message="Your circle couldn’t load." action={<Button variant="outline" onClick={() => { reqs.refetch(); profiles.refetch(); }}>Try again</Button>} /> : <>
      <section className="px-5 pt-6">
        <FindPeople q={query} setQ={onQueryChange} />
      </section>

      {tab === "requests" && (
        <section className="mt-8 px-5">
          <h3 className="mb-3 label-section">
            Requests · {incoming.length}
          </h3>
          {incoming.length === 0 && <EmptyState message="No incoming requests. New invitations will appear here." />}
          <div className="flex flex-col gap-2">
            {incoming.map((r) => {
              const p = profiles.data?.[r.sender_id];
              return (
                <div
                  key={r.id}
                  className="surface flex items-center justify-between rounded-2xl px-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.username} url={p?.avatar_url} size="sm" />
                    <div>
                      <div className="text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-xs text-muted-foreground">Wants to join your circle</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => respond.mutate({ id: r.id, accept: false })}
                      className="tap rounded-full border border-border text-muted-foreground hover:text-foreground"
                      aria-label="Decline"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => respond.mutate({ id: r.id, accept: true })}
                      className="tap rounded-full bg-primary text-primary-foreground"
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

      {tab === "friends" && <section className="mt-8 px-5">
        <h3 className="mb-3 label-section">
          Friends · {accepted.length}
        </h3>
        {accepted.length === 0 ? (
          <EmptyState message="Your circle starts with someone you trust. Search above to add a friend." />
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
                    <Avatar name={p?.username} url={p?.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-xs text-muted-foreground">
                        In your circle
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center gap-1">
                    <Link
                      to="/messages/$friendId"
                      params={{ friendId: otherId }}
                      className="tap rounded-full border border-border text-muted-foreground hover:text-foreground"
                      aria-label="Message"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </Link>
                    <ConfirmDialog
                      trigger={(open) => <Button variant="ghost" size="sm" onClick={open}>Remove</Button>}
                      title={`Remove @${p?.username ?? "this friend"}?`}
                      description="You both lose access to what you shared with each other. Becoming friends again doesn't bring it back."
                      confirmLabel="Remove friend"
                      onConfirm={() => remove.mutateAsync(otherId)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>}

      {tab === "requests" && outgoing.length > 0 && (
        <section className="mt-8 px-5 pb-8">
          <h3 className="mb-3 label-section">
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
                    <Avatar name={p?.username} url={p?.avatar_url} size="sm" />
                    <div>
                      <div className="text-sm font-medium">@{p?.username ?? "…"}</div>
                      <div className="text-xs text-muted-foreground">Waiting for an answer</div>
                    </div>
                  </div>
                  <button
                    onClick={() => remove.mutate(r.receiver_id)}
                    className="min-h-11 px-3 text-sm text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
      </>}
    </div>
  );
}

function FindPeople({ q, setQ }: { q: string; setQ: (value: string) => void }) {
  const results = useSearchUsers(q);
  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search by username"
          placeholder="Search by username"
          className="pl-9"
          autoCapitalize="off"
          autoCorrect="off"
        />
      </div>
      {q.trim().length >= 2 && (
        <div className="mt-3 flex flex-col gap-2">
          {results.isError ? <EmptyState message="Search couldn’t load." action={<Button variant="outline" onClick={() => results.refetch()}>Try again</Button>} /> : results.isLoading ? (
            <LoadingState label="Searching" className="py-4" />
          ) : (results.data ?? []).length === 0 ? (
            <p className="px-1 py-2 text-sm text-muted-foreground">Nobody with that username. Check the spelling.</p>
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
    action = <span className="text-xs text-muted-foreground">Friends</span>;
  } else if (status === "outgoing") {
    action = <span className="text-xs text-muted-foreground">Requested</span>;
  } else if (status === "declined") {
    action = <span className="text-xs text-muted-foreground">Not accepted</span>;
  } else if (status === "incoming" && row) {
    action = (
      <Button size="sm" onClick={() => respond.mutate({ id: row.id, accept: true })}>
        Accept
      </Button>
    );
  } else {
    action = (
      <Button size="sm" variant="outline" onClick={() => send.mutate(userId, { onSuccess: () => toast.success(`Request sent to @${username}.`), onError: (e) => toast.error(friendlyError(e)) })} disabled={send.isPending}>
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
