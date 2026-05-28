import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/TopBar";
import { SealedTile } from "@/components/SealedTile";
import { GoalChip } from "@/components/GoalChip";
import { Flame, Loader2, Bell } from "lucide-react";
import { useGoals, useMyGoals, useMyProfile, useProfiles } from "@/lib/api/goals";
import { useFeedPosts, useGoalPostCounts, usePostReactions } from "@/lib/api/posts";
import { useFriendIds } from "@/lib/api/friends";
import { useUnreadNotificationCount } from "@/lib/api/notifications";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { DailyFeed } from "@/components/DailyFeed";
import { PullToRefresh } from "@/components/PullToRefresh";

export const Route = createFileRoute("/")({
  component: Vault,
  head: () => ({
    meta: [
      { title: "Vault — Your sealed goals & drops" },
      { name: "description", content: "Browse active locks, fresh seals, and track your streak on LOCKEDIN. Post to commit, not perform." },
      { property: "og:title", content: "Vault — Your sealed goals & drops" },
      { property: "og:description", content: "Browse active locks, fresh seals, and track your streak on LOCKEDIN. Post to commit, not perform." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/" },
    ],
  }),
});

type FeedTab = "friends" | "discover" | "daily";

function Vault() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<FeedTab>("friends");
  const myProfile = useMyProfile();
  const goals = useGoals();
  const myGoals = useMyGoals();
  const posts = useFeedPosts();
  const counts = useGoalPostCounts();
  const friendIds = useFriendIds();
  const friendSet = new Set(friendIds.data);
  const unread = useUnreadNotificationCount();

  const visiblePosts = (posts.data ?? []).filter((p) => {
    if (p.user_id === user?.id) return true; // always see your own
    return tab === "friends" ? friendSet.has(p.user_id) : true;
  });
  const postIds = visiblePosts.map((p) => p.id);
  const reactions = usePostReactions(postIds);
  const userIds = visiblePosts.map((p) => p.user_id);
  const profiles = useProfiles(userIds);

  const goalById = new Map((goals.data ?? []).map((g) => [g.id, g]));

  const handleRefresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["feed-posts"] }),
      qc.invalidateQueries({ queryKey: ["goals"] }),
      qc.invalidateQueries({ queryKey: ["goal-post-counts"] }),
      qc.invalidateQueries({ queryKey: ["daily-feed"] }),
      qc.invalidateQueries({ queryKey: ["daily-today"] }),
      qc.invalidateQueries({ queryKey: ["friend-requests", user?.id] }),
      qc.invalidateQueries({ queryKey: ["my-profile", user?.id] }),
    ]);
  };

  return (
    <div>
      <PullToRefresh onRefresh={handleRefresh} />
      <TopBar
        title="Lockedin"
        subtitle="the vault"
        right={
          <div className="flex items-center gap-2">
            <Link
              to="/notifications"
              className="relative rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
              aria-label="Alerts"
            >
              <Bell className="h-4 w-4" />
              {(unread.data ?? 0) > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
              )}
            </Link>
            <div className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1">
              <Flame className="h-3.5 w-3.5 text-accent" />
              <span className="font-mono text-xs tabular-nums">{myProfile.data?.streak ?? 0}</span>
            </div>
          </div>
        }
      />

      <section className="px-5 pt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Active locks</h2>
          <span className="font-mono text-[10px] text-muted-foreground">{myGoals.data.length} live</span>
        </div>
        {myGoals.data.length === 0 ? (
          <div className="surface-subtle rounded-2xl px-4 py-6 text-center">
            <p className="text-[12px] text-muted-foreground">No locks yet. Tap Seal below to start one.</p>
          </div>
        ) : (
          <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 scrollbar-none">
            {myGoals.data.map((g) => (
              <GoalChip key={g.id} goal={g} username={myProfile.data?.username} sealedCount={counts.data?.[g.id] ?? 0} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-7 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Fresh seals</h2>
          <div className="surface-subtle flex rounded-full p-0.5 text-[11px]">
            <TabButton active={tab === "friends"} onClick={() => setTab("friends")}>
              Friends
            </TabButton>
            <TabButton active={tab === "discover"} onClick={() => setTab("discover")}>
              Discover
            </TabButton>
          </div>
        </div>

        {posts.isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="surface-subtle rounded-2xl px-4 py-8 text-center">
            {tab === "friends" ? (
              <>
                <p className="text-[12px] text-muted-foreground">No seals from your circle yet.</p>
                <Link
                  to="/friends"
                  className="mt-3 inline-block text-[12px] font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Find friends →
                </Link>
              </>
            ) : (
              <p className="text-[12px] text-muted-foreground">The vault is quiet. Seal something.</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {visiblePosts.map((p) => {
              const g = goalById.get(p.goal_id);
              if (!g) return null;
              return (
                <SealedTile
                  key={p.id}
                  post={p}
                  goal={g}
                  profile={profiles.data?.[p.user_id]}
                  reactions={reactions.data?.counts[p.id] ?? { lock: 0, fire: 0, eyes: 0 }}
                  myReactions={reactions.data?.mine[p.id] ?? new Set()}
                />
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-7 px-5 pb-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Daily</h2>
          <span className="font-mono text-[10px] text-muted-foreground">unsealed · {tab}</span>
        </div>
        <DailyFeed scope={tab} />
      </section>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 transition-colors",
        active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}
