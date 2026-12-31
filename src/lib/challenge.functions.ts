import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { friendlyError } from "@/lib/connection-error";
import { signSealMedia } from "@/lib/seal-media.server";

// A team challenge's seals, read as the caller so the database applies the rules:
// members get everyone's once the deadline passes, and only their own before it.
export const fetchRevealedChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ challengeId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: posts, error } = await context.supabase
      .from("sealed_posts")
      .select("id, user_id, content_type, text_content, media_path, media_paths, audio_path, caption, created_at")
      .eq("challenge_id", data.challengeId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(friendlyError(error));

    return {
      posts: await Promise.all(
        (posts ?? []).map(async (p) => ({
          id: p.id,
          user_id: p.user_id,
          created_at: p.created_at,
          content_type: p.content_type,
          text_content: p.text_content,
          caption: p.caption,
          ...(await signSealMedia(p)),
        })),
      ),
    };
  });
