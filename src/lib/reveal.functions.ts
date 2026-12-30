import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError } from "@/lib/connection-error";

// Returns sealed posts for a goal.
// - Revealed to the owner's friends once the deadline passes.
// - Owner can preview their own sealed content even before reveal (locked = true).
export const fetchRevealedGoal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ goalId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Read as the caller: a goal outside their circle is not found.
    const { data: goal, error: gErr } = await context.supabase
      .from("goals")
      .select("id, user_id, title, category, why, deadline, format, created_at, pinned")
      .eq("id", data.goalId)
      .single();
    // Only a missing goal means "not unlocked"; a failed load must say so.
    if (gErr && gErr.code !== "PGRST116") throw new Error(friendlyError(gErr));
    if (!goal) return { revealed: false as const };
    const deadlineMs = new Date(goal.deadline).getTime();
    const publiclyRevealed = deadlineMs <= Date.now();
    const isOwner = context.userId === goal.user_id;
    if (!publiclyRevealed && !isOwner) return { revealed: false as const };

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("username, display_name, avatar_url")
      .eq("id", goal.user_id)
      .single();

    const { data: posts, error: pErr } = await supabaseAdmin
      .from("sealed_posts")
      .select("id, content_type, text_content, media_path, media_paths, audio_path, caption, created_at")
      .eq("goal_id", data.goalId)
      .order("created_at", { ascending: true });
    if (pErr) throw new Error(friendlyError(pErr));

    const enriched = await Promise.all(
      (posts ?? []).map(async (p) => {
        const paths: string[] = (p.media_paths && p.media_paths.length > 0)
          ? p.media_paths
          : p.media_path ? [p.media_path] : [];
        const mediaUrls: string[] = [];
        for (const path of paths) {
          const { data: signed } = await supabaseAdmin.storage
            .from("sealed-media")
            .createSignedUrl(path, 60 * 60);
          if (signed?.signedUrl) mediaUrls.push(signed.signedUrl);
        }
        let audioUrl: string | null = null;
        if (p.audio_path) {
          const { data: signed } = await supabaseAdmin.storage
            .from("sealed-media")
            .createSignedUrl(p.audio_path, 60 * 60);
          audioUrl = signed?.signedUrl ?? null;
        }
        return {
          id: p.id,
          content_type: p.content_type,
          text_content: p.text_content,
          caption: p.caption,
          created_at: p.created_at,
          mediaUrl: mediaUrls[0] ?? null,
          mediaUrls,
          audioUrl,
        };
      }),
    );


    return {
      revealed: true as const,
      isOwner,
      locked: !publiclyRevealed,
      goal: {
        id: goal.id,
        user_id: goal.user_id,
        title: goal.title,
        category: goal.category,
        why: goal.why,
        deadline: goal.deadline,
        created_at: goal.created_at,
        format: goal.format,
        pinned: goal.pinned ?? false,
      },
      profile: profile ?? null,
      posts: enriched,
    };
  });
