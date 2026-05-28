import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Returns sealed content ONLY if the goal's deadline has passed.
// Server-side enforcement keeps every post locked, including for its author.
export const fetchPostContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: post, error } = await supabase
      .from("sealed_posts")
      .select("id, user_id, goal_id, content_type, text_content, media_path, caption, created_at, goals!inner(deadline)")
      .eq("id", data.postId)
      .single();
    if (error || !post) return { revealed: false as const };
    const goalData = (
      post as { goals: { deadline: string } | { deadline: string }[] }
    ).goals;
    const deadlineValue = Array.isArray(goalData)
      ? goalData[0]?.deadline
      : goalData.deadline;
    if (!deadlineValue) return { revealed: false as const };
    const deadline = new Date(deadlineValue).getTime();
    const isRevealed = deadline <= Date.now();
    if (!isRevealed) return { revealed: false as const };

    let mediaUrl: string | null = null;
    if (post.media_path) {
      const { data: signed } = await supabase.storage
        .from("sealed-media")
        .createSignedUrl(post.media_path, 60 * 60);
      mediaUrl = signed?.signedUrl ?? null;
    }
    return {
      revealed: true as const,
      isPublic: isRevealed,
      content_type: post.content_type,
      text_content: post.text_content,
      caption: post.caption,
      mediaUrl,
    };
  });
