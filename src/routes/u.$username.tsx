import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/TopBar";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Flame, Trophy, Lock, MessageSquare, UserPlus, Check, Loader2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useGoals } from "@/lib/api/goals";
import { useGoalPostCounts } from "@/lib/api/posts";
import { CountdownTimer } from "@/components/CountdownTimer";
import {
  useRelationStatus,
  useSendFriendRequest,
  useRespondFriendRequest,
  useFriendRequests,
  useRemoveFriend,
} from "@/lib/api/friends";
import { useIsAdmin } from "@/lib/api/admin";
import type { ProfileCard } from "@/lib/api/goals";

export const Route = createFileRoute("/u/$username")({
  component: UserProfilePage,
});

function UserProfilePage() {
  const { username } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const profileQ = useQuery({
    queryKey: ["profile-by-username", username],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_profile_card_by_username", { _username: username })
        .maybeSingle();
      if (error) throw error;
      return data as ProfileCard | null;
    },
  });

  const profile = profileQ.data;
  const isMe = profile?.id === user?.id;

  const allGoals = useGoals();
  const counts = useGoalPostCounts();
  const theirGoals = (allGoals.data ?? []).filter((g) => g.user_id === profile?.id);
  const now = Date.now();
  const active = theirGoals.filter((g) => new Date(g.deadline).getTime() > now);
  const revealed = theirGoals.filter((g) => new Date(g.deadline).getTime() <= now);
  const totalSealed = theirGoals.reduce((acc, g) => acc + (counts.data?.[g.id] ?? 0), 0);

  const status = useRelationStatus(profile?.id);
  const send = useSendFriendRequest();
  const remove = useRemoveFriend();
  const respond = useRespondFriendRequest();
  const reqs = useFriendRequests();
  const isAdmin = useIsAdmin();
  const canSeeLocks = status === "friends" || isAdmin.data === true;
  const row = (reqs.data ?? []).find(
    (r) =>
      profile &&
      ((r.sender_id === user?.id && r.receiver_id === profile.id) ||
        (r.sender_id === profile.id && r.receiver_id === user?.id))
  );

  if (profileQ.isLoading) {
    return (
      <div>
        <TopBar title="Profile" />
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div>
        <TopBar title="Not found" />
        <div className="surface-subtle mx-5 mt-6 rounded-2xl px-4 py-8 text-center text-[12px] text-muted-foreground">
          No user with that handle.
        </div>
      </div>
    );
  }

  if (isMe) {
    if (typeof window !== "undefined") navigate({ to: "/profile" });
    return null;
  }

  return (
    <div>
      <TopBar
        title={`@${profile.username}`}
        subtitle={profile.display_name ?? "their vault"}
        right={
          <button
            onClick={() => navigate({ to: "/friends" })}
            className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />

      <section className="px-5 pt-6">
        <div className="flex items-center gap-4">
          <Avatar name={profile.username} url={profile.avatar_url} size="lg" />
          <div className="flex-1">
            <h2 className="font-display text-3xl leading-tight">@{profile.username}</h2>
            {profile.display_name && (
              <p className="mt-1 text-sm text-muted-foreground">{profile.display_name}</p>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <Stat icon={Trophy} label="Score" value={(profile.vault_score ?? 0).toLocaleString()} />
          <Stat icon={Flame} label="Streak" value={`${profile.streak ?? 0}d`} />
          <Stat icon={Lock} label="Sealed" value={canSeeLocks ? String(totalSealed) : "—"} />
        </div>

        <div className="mt-4 flex gap-2">
          {status === "friends" ? (
            <>
              <Link
                to="/messages/$friendId"
                params={{ friendId: profile.id }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground"
              >
                <MessageSquare className="h-4 w-4" /> Message
              </Link>
              <Button variant="outline" onClick={() => remove.mutate(profile.id)}>
                Unfriend
              </Button>
            </>
          ) : status === "outgoing" ? (
            <Button variant="outline" className="flex-1" disabled>
              Request sent
            </Button>
          ) : status === "incoming" && row ? (
            <Button
              className="flex-1"
              onClick={() => respond.mutate({ id: row.id, accept: true })}
            >
              <Check className="mr-1 h-4 w-4" /> Accept request
            </Button>
          ) : (
            <Button
              className="flex-1"
              onClick={() => send.mutate(profile.id)}
              disabled={send.isPending}
            >
              <UserPlus className="mr-1 h-4 w-4" /> Add friend
            </Button>
          )}
        </div>
      </section>

      {!canSeeLocks && !reqs.isLoading && !isAdmin.isLoading && (
        <section className="mt-8 px-5 pb-12">
          <Empty msg={`Only friends can see what @${profile.username} is locking in.`} />
        </section>
      )}

      {canSeeLocks && <>
      <section className="mt-8 px-5">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          In progress · {active.length}
        </h3>
        {active.length === 0 ? (
          <Empty msg="No active locks." />
        ) : (
          <div className="flex flex-col gap-2">
            {active.map((g) => (
              <div key={g.id} className="surface flex items-center justify-between rounded-2xl px-4 py-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {counts.data?.[g.id] ?? 0} sealed
                  </div>
                </div>
                <CountdownTimer target={new Date(g.deadline).getTime()} size="sm" />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 px-5 pb-12">
        <h3 className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Revealed · {revealed.length}
        </h3>
        {revealed.length === 0 ? (
          <Empty msg="Nothing revealed yet." />
        ) : (
          <div className="flex flex-col gap-2">
            {revealed.map((g) => (
              <Link
                to="/reveal/$goalId"
                params={{ goalId: g.id }}
                key={g.id}
                className="surface flex items-center justify-between rounded-2xl px-4 py-3 transition-colors hover:border-foreground/40"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 text-sm font-medium">{g.title}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {counts.data?.[g.id] ?? 0} posts unlocked
                  </div>
                </div>
                <Check className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </section>
      </>}
    </div>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="surface-subtle rounded-2xl px-4 py-6 text-center">
      <p className="text-[12px] text-muted-foreground">{msg}</p>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Flame; label: string; value: string }) {
  return (
    <div className="surface rounded-2xl px-3 py-3">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <div className="mt-2 font-display text-2xl leading-none">{value}</div>
      <div className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}
