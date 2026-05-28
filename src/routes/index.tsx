import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { SealedTile } from "@/components/SealedTile";
import { GoalChip } from "@/components/GoalChip";
import { Flame, Loader2 } from "lucide-react";
import { useGoals, useMyGoals, useMyProfile, useProfiles } from "@/lib/api/goals";
import { useFeedPosts, useGoalPostCounts, usePostReactions } from "@/lib/api/posts";

export const Route = createFileRoute("/")({ component: Vault });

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
        title="LOCKEDIN"
        subtitle="the vault · feed"
        right={
          <div className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5">
            <Flame className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-sm font-bold text-primary">{myProfile.data?.streak ?? 0}</span>
          </div>
        }
      />

      <section className="px-5 pt-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">YOUR ACTIVE LOCKS</h2>
          <span className="font-mono text-[10px] text-muted-foreground">{myGoals.data.length} live</span>
        </div>
        {myGoals.data.length === 0 ? (
          <div className="frost rounded-xl px-4 py-6 text-center">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              no locks yet. tap LOCK IT below.
            </p>
          </div>
        ) : (
          <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 scrollbar-none">
            {myGoals.data.map(g => (
              <GoalChip key={g.id} goal={g} username={myProfile.data?.username} sealedCount={counts.data?.[g.id] ?? 0} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 px-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-sm tracking-[0.25em] text-muted-foreground">FRESH SEALS</h2>
          <span className="font-mono text-[10px] uppercase text-muted-foreground">from your circle</span>
        </div>
        {posts.isLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
        ) : (posts.data ?? []).length === 0 ? (
          <div className="frost rounded-xl px-4 py-8 text-center">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              the vault is quiet. seal something.
            </p>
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
