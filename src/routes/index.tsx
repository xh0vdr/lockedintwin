import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { SealedTile } from "@/components/SealedTile";
import { GoalChip } from "@/components/GoalChip";
import { Flame, Loader2 } from "lucide-react";
import { useGoals, useMyGoals, useMyProfile, useProfiles } from "@/lib/api/goals";
import { useFeedPosts, useGoalPostCounts, usePostReactions } from "@/lib/api/posts";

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

function Vault() {
  const myProfile = useMyProfile();
  const goals = useGoals();
  const myGoals = useMyGoals();
  const posts = useFeedPosts();
  const counts = useGoalPostCounts();
  const postIds = (posts.data ?? []).map(p => p.id);
  const reactions = usePostReactions(postIds);
  const userIds = (posts.data ?? []).map(p => p.user_id);
  const profiles = useProfiles(userIds);

  const goalById = new Map((goals.data ?? []).map(g => [g.id, g]));

  return (
    <div>
      <TopBar
        title="Lockedin"
        subtitle="the vault"
        right={
          <div className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1">
            <Flame className="h-3.5 w-3.5 text-accent" />
            <span className="font-mono text-xs tabular-nums">{myProfile.data?.streak ?? 0}</span>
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
            {myGoals.data.map(g => (
              <GoalChip key={g.id} goal={g} username={myProfile.data?.username} sealedCount={counts.data?.[g.id] ?? 0} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-7 px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Fresh seals</h2>
          <span className="text-[10px] text-muted-foreground">from your circle</span>
        </div>
        {posts.isLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (posts.data ?? []).length === 0 ? (
          <div className="surface-subtle rounded-2xl px-4 py-8 text-center">
            <p className="text-[12px] text-muted-foreground">The vault is quiet. Seal something.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {(posts.data ?? []).map(p => {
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
    </div>
  );
}
