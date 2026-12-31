import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { friendlyError } from "@/lib/connection-error";
import { signSealMedia } from "@/lib/seal-media.server";

// A seal's content once its goal is revealed. Read as the caller, so the database
// decides: a friend gets nothing for a seal the reveal format leaves out.
export const fetchPostContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: post, error } = await context.supabase
      .from("sealed_posts")
      .select("content_type, text_content, media_path, media_paths, audio_path, caption, goals!inner(deadline)")
      .eq("id", data.postId)
      .maybeSingle();
    if (error) throw new Error(friendlyError(error));
    if (!post || new Date(post.goals.deadline).getTime() > Date.now()) return { revealed: false as const };

    return {
      revealed: true as const,
      content_type: post.content_type,
      text_content: post.text_content,
      caption: post.caption,
      ...(await signSealMedia(post)),
    };
  });
