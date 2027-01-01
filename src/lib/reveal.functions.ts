import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { friendlyError } from "@/lib/connection-error";
import { sharedSealIds } from "@/lib/domain/reveal";
import { signSealMedia } from "@/lib/seal-media.server";

// A goal's seals, read as the caller so the database applies the reveal rules:
// friends get what the format shares once the deadline passes; the owner always
// gets everything, marked with what friends can see.
export const fetchRevealedGoal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ goalId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: goal, error: gErr } = await supabase
      .from("goals")
      .select("id, user_id, title, category, why, deadline, format, created_at, pinned")
      .eq("id", data.goalId)
      .maybeSingle();
    // Only a missing goal means "not unlocked"; a failed load must say so.
    if (gErr) throw new Error(friendlyError(gErr));
    if (!goal) return { revealed: false as const, reason: "locked" as const };
    const publiclyRevealed = new Date(goal.deadline).getTime() <= Date.now();
    const isOwner = userId === goal.user_id;
    if (!publiclyRevealed && !isOwner) return { revealed: false as const, reason: "locked" as const };

    // Seeing that a goal exists (a progress-only partner, an admin) is not permission to open it.
    if (!isOwner) {
      const { data: viewer, error } = await supabase
        .from("goal_viewers").select("access").eq("goal_id", goal.id).eq("user_id", userId).maybeSingle();
      if (error) throw new Error(friendlyError(error));
      const { data: friends, error: fErr } = await supabase.rpc("are_friends", { _a: userId, _b: goal.user_id });
      if (fErr) throw new Error(friendlyError(fErr));
      if (!friends || viewer?.access !== "reveal") return { revealed: false as const, reason: "not_shared" as const };
    }

    const [cards, posts, all] = await Promise.all([
      supabase.rpc("get_profile_cards", { _ids: [goal.user_id] }).maybeSingle(),
      supabase
        .from("sealed_posts")
        .select("id, content_type, text_content, media_path, media_paths, audio_path, caption, created_at, is_highlight")
        .eq("goal_id", goal.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      supabase.rpc("visible_seals").select("id").eq("goal_id", goal.id),
    ]);
    const failed = cards.error ?? posts.error ?? all.error;
    if (failed) throw new Error(friendlyError(failed));

    const rows = posts.data ?? [];
    const shared = sharedSealIds(goal.format, rows);
    const enriched = await Promise.all(
      rows.map(async (p) => ({
        id: p.id,
        content_type: p.content_type,
        text_content: p.text_content,
        caption: p.caption,
        created_at: p.created_at,
        isHighlight: p.is_highlight,
        shared: isOwner ? shared.has(p.id) : true,
        ...(await signSealMedia(p)),
      })),
    );

    return {
      revealed: true as const,
      isOwner,
      locked: !publiclyRevealed,
      goal: { ...goal, pinned: goal.pinned ?? false },
      profile: cards.data ?? null,
      sealCount: all.data?.length ?? 0,
      posts: enriched,
    };
  });
