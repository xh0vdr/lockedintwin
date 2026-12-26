import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Hourly cron-driven endpoint. For every user with streak > 0 who hasn't
// posted (sealed_posts OR daily_posts) since 00:00 UTC AND whose cutoff is
// within the next 3 hours, insert a streak_warning notification.
// Throttles via profiles.last_reminded_at to avoid spamming.
export const Route = createFileRoute("/api/public/hooks/streak-warning")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env.CRON_SECRET;
        if (!cronSecret || request.headers.get("x-cron-secret") !== cronSecret) {
          return new Response("Forbidden", { status: 403 });
        }
        const now = new Date();
        const dayStart = new Date(now);
        dayStart.setUTCHours(0, 0, 0, 0);

        const { data: profiles, error: pErr } = await supabaseAdmin
          .from("profiles")
          .select("id, username, streak, daily_cutoff_hour, last_reminded_at")
          .gt("streak", 0);
        if (pErr) return Response.json({ error: pErr.message }, { status: 500 });
        if (!profiles || profiles.length === 0) return Response.json({ warned: 0 });

        const ids = profiles.map((p) => p.id);
        const [{ data: sealed, error: sErr }, { data: dailies, error: dErr }] = await Promise.all([
          supabaseAdmin
            .from("sealed_posts")
            .select("user_id, created_at")
            .in("user_id", ids)
            .gte("created_at", dayStart.toISOString()),
          supabaseAdmin
            .from("daily_posts")
            .select("user_id, created_at")
            .in("user_id", ids)
            .gte("created_at", dayStart.toISOString()),
        ]);
        // A failed lookup must not warn people who did post.
        if (sErr || dErr) {
          return Response.json({ error: (sErr ?? dErr)?.message }, { status: 500 });
        }
        const posted = new Set<string>([
          ...((sealed ?? []).map((r) => r.user_id)),
          ...((dailies ?? []).map((r) => r.user_id)),
        ]);

        const rows: { user_id: string; type: string; data: Record<string, string | number> }[] = [];
        const touched: string[] = [];
        for (const p of profiles) {
          if (posted.has(p.id)) continue;
          const cutoff = p.daily_cutoff_hour ?? 22;
          const hoursLeft = cutoff - now.getUTCHours();
          if (hoursLeft < 0 || hoursLeft > 3) continue;
          if (p.last_reminded_at) {
            const last = new Date(p.last_reminded_at).getTime();
            if (now.getTime() - last < 12 * 3600 * 1000) continue;
          }
          rows.push({
            user_id: p.id,
            type: "streak_warning",
            data: { streak: p.streak, hours_left: hoursLeft },
          });
          touched.push(p.id);
        }
        if (rows.length > 0) {
          await supabaseAdmin.from("notifications").insert(rows as never);
          await supabaseAdmin
            .from("profiles")
            .update({ last_reminded_at: now.toISOString() })
            .in("id", touched);
        }
        return Response.json({ warned: rows.length });
      },
    },
  },
});
