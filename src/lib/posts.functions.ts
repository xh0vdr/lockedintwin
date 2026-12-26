import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError } from "@/lib/connection-error";

// Returns sealed content ONLY if the goal's deadline has passed.
// Uses the admin client because the sensitive columns (caption, text_content,
// media_path) are no longer readable by the `authenticated` role — the reveal
// gate is enforced here, not by base RLS.
export const fetchPostContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { data: post, error } = await supabaseAdmin
      .from("sealed_posts")
      .select(
        "id, user_id, goal_id, content_type, text_content, media_path, media_paths, caption, created_at, goals!inner(deadline)",
      )
      .eq("id", data.postId)
      .single();
    if (error && error.code !== "PGRST116") throw new Error(friendlyError(error));
    if (!post) return { revealed: false as const };
    const goalData = (post as { goals: { deadline: string } | { deadline: string }[] }).goals;
    const deadlineValue = Array.isArray(goalData) ? goalData[0]?.deadline : goalData.deadline;
    if (!deadlineValue) return { revealed: false as const };
    const deadline = new Date(deadlineValue).getTime();
    const isRevealed = deadline <= Date.now();
    if (!isRevealed) return { revealed: false as const };

    const paths: string[] = (post.media_paths && post.media_paths.length > 0)
      ? post.media_paths
      : post.media_path ? [post.media_path] : [];
    const mediaUrls: string[] = [];
    for (const p of paths) {
      const { data: signed } = await supabaseAdmin.storage
        .from("sealed-media")
        .createSignedUrl(p, 60 * 60);
      if (signed?.signedUrl) mediaUrls.push(signed.signedUrl);
    }
    return {
      revealed: true as const,
      isPublic: isRevealed,
      content_type: post.content_type,
      text_content: post.text_content,
      caption: post.caption,
      mediaUrl: mediaUrls[0] ?? null,
      mediaUrls,
    };
  });

