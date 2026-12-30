import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError } from "@/lib/connection-error";

// Returns sealed posts for a team challenge.
// - Visible to the team (members, invitees, admins) once the deadline passes.
// - Each user can always preview their OWN sealed posts (locked = true) before reveal.
export const fetchRevealedChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ challengeId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Read as the caller: someone outside the team gets nothing.
    const { data: ch, error: cErr } = await context.supabase
      .from("team_challenges")
      .select("id, owner_id, title, description, category, deadline, created_at")
      .eq("id", data.challengeId)
      .single();
    if (cErr && cErr.code !== "PGRST116") throw new Error(friendlyError(cErr));
    if (!ch) return { revealed: false as const };

    const deadlineMs = new Date(ch.deadline).getTime();
    const publiclyRevealed = deadlineMs <= Date.now();

    // Confirm caller is a member
    const { data: membership, error: mErr } = await supabaseAdmin
      .from("team_members")
      .select("user_id")
      .eq("challenge_id", ch.id);
    if (mErr) throw new Error(friendlyError(mErr));
    const memberIds = (membership ?? []).map((m: { user_id: string }) => m.user_id);
    const isMember = memberIds.includes(context.userId);
    if (!isMember && !publiclyRevealed) return { revealed: false as const };

    const { data: posts, error: pErr } = await supabaseAdmin
      .from("sealed_posts")
      .select("id, user_id, content_type, text_content, media_path, media_paths, audio_path, caption, created_at")
      .eq("challenge_id", ch.id)
      .order("created_at", { ascending: true });
    if (pErr) throw new Error(friendlyError(pErr));

    const { data: profs } = memberIds.length
      ? await supabaseAdmin
          .from("profiles")
          .select("id, username, display_name, avatar_url, avatar_emoji")
          .in("id", memberIds)
      : { data: [] as any[] };
    const profMap: Record<string, any> = {};
    for (const p of (profs ?? []) as any[]) profMap[p.id] = p;

    const enriched = await Promise.all(
      (posts ?? []).map(async (p) => {
        // Hide other members' content until reveal
        const isOwn = p.user_id === context.userId;
        if (!publiclyRevealed && !isOwn) {
          return {
            id: p.id,
            user_id: p.user_id,
            created_at: p.created_at,
            locked: true,
            content_type: p.content_type,
            text_content: null,
            caption: null,
            mediaUrl: null,
            mediaUrls: [] as string[],
            audioUrl: null as string | null,
          };
        }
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
          user_id: p.user_id,
          created_at: p.created_at,
          locked: false,
          content_type: p.content_type,
          text_content: p.text_content,
          caption: p.caption,
          mediaUrl: mediaUrls[0] ?? null,
          mediaUrls,
          audioUrl,
        };
      }),
    );

    return {
      revealed: true as const,
      publiclyRevealed,
      challenge: ch,
      profiles: profMap,
      posts: enriched,
    };
  });
