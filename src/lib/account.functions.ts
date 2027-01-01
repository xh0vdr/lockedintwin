import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { friendlyError } from "@/lib/connection-error";
import { eraseAccount, passwordSession } from "@/lib/account.server";

const password = z.string().min(1).max(128);

export const confirmPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ password }))
  .handler(async ({ data, context }) => {
    await passwordSession(context.userId, data.password);
    return { ok: true };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ password }))
  .handler(async ({ data, context }) => {
    await passwordSession(context.userId, data.password);
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) throw new Error(friendlyError(error));
    if (isAdmin) throw new Error("Give the admin role to someone else before deleting this account.");
    await eraseAccount(context.userId, false);
    return { ok: true };
  });

/** Everything a person added, read as them, with links to their own files that work for a day. */
export const exportMyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
      const rows: T[] = [];
      for (;;) {
        const { data, error } = await page(rows.length, rows.length + 499);
        if (error) throw new Error(friendlyError(error, "Your export couldn't be prepared. Try again."));
        if (!data?.length) return rows;
        rows.push(...data);
      }
    }
    const mine = userId;
    const profile = await all((a, b) => supabase.from("profiles").select("*").eq("id", mine).order("id").range(a, b));
    const settings = await all((a, b) => supabase.from("user_settings").select("*").eq("user_id", mine).order("user_id").range(a, b));
    const commitments = await all((a, b) => supabase.from("goals").select("*").eq("user_id", mine).order("id").range(a, b));
    const receipts = await all((a, b) => supabase.from("sealed_posts").select("*").eq("user_id", mine).order("id").range(a, b));
    const reflections = await all((a, b) => supabase.from("reflections").select("*").eq("user_id", mine).order("id").range(a, b));
    const dailyPosts = await all((a, b) => supabase.from("daily_posts").select("*").eq("user_id", mine).order("id").range(a, b));
    const dailyComments = await all((a, b) => supabase.from("daily_comments").select("*").eq("user_id", mine).order("id").range(a, b));
    const revealComments = await all((a, b) => supabase.from("reveal_comments").select("*").eq("user_id", mine).order("id").range(a, b));
    const messages = await all((a, b) => supabase.from("messages").select("*").order("id").range(a, b));
    const friends = await all((a, b) => supabase.from("friend_requests").select("*").or(`sender_id.eq.${mine},receiver_id.eq.${mine}`).order("id").range(a, b));
    const groups = await all((a, b) => supabase.from("team_members").select("*").eq("user_id", mine).order("challenge_id").range(a, b));

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    async function links(bucket: string, paths: string[]) {
      const found: Record<string, string> = {};
      for (let i = 0; i < paths.length; i += 500) {
        const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrls(paths.slice(i, i + 500), 86400);
        if (error) throw new Error("Your files couldn't be included. Try again.");
        for (const f of data) if (f.path && f.signedUrl) found[f.path] = f.signedUrl;
      }
      return found;
    }
    // Only paths in this person's own folder, whatever a row says.
    const own = (paths: (string | null)[]) => [...new Set(paths.filter((p): p is string => !!p && p.startsWith(`${mine}/`)))];
    return JSON.stringify({
      exported_at: new Date().toISOString(),
      note: "Times are in UTC. File links work for 24 hours after this export.",
      profile: profile[0] ?? null, settings: settings[0] ?? null, commitments, receipts, reflections,
      daily_posts: dailyPosts, daily_comments: dailyComments, reveal_comments: revealComments, messages, friends, groups,
      files: {
        receipts: await links("sealed-media", own(receipts.flatMap((r) => [...(r.media_paths ?? []), r.media_path, r.audio_path]))),
        daily_posts: await links("daily-posts", own(dailyPosts.flatMap((p) => p.image_paths))),
      },
    }, null, 2);
  });
