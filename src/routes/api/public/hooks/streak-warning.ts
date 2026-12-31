import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Runs hourly. Warns everyone whose streak ends today unless they seal: they last
// sealed yesterday and their cutoff is within 3 hours. Only a seal continues a
// streak, so a daily photo does not count. At most one warning per 12 hours.
export const Route = createFileRoute("/api/public/hooks/streak-warning")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;

        const now = new Date();
        const yesterday = new Date(now.getTime() - 86400_000).toISOString().slice(0, 10);
        const { data: profiles, error } = await supabaseAdmin
          .from("profiles")
          .select("id, streak, daily_cutoff_hour, last_reminded_at")
          .gt("streak", 0)
          .eq("last_seal_date", yesterday);
        if (error) return Response.json({ error: error.message }, { status: 500 });

        const due = (profiles ?? [])
          .map((p) => ({ ...p, hoursLeft: p.daily_cutoff_hour - now.getUTCHours() }))
          .filter((p) => p.hoursLeft >= 0 && p.hoursLeft <= 3)
          .filter((p) => !p.last_reminded_at || now.getTime() - new Date(p.last_reminded_at).getTime() >= 12 * 3600_000);
        if (due.length === 0) return Response.json({ warned: 0 });

        const { error: insertError } = await supabaseAdmin.from("notifications").insert(
          due.map((p) => ({
            user_id: p.id,
            type: "streak_warning",
            data: { streak: p.streak, hours_left: p.hoursLeft },
          })),
        );
        if (insertError) return Response.json({ error: insertError.message }, { status: 500 });
        await supabaseAdmin
          .from("profiles")
          .update({ last_reminded_at: now.toISOString() })
          .in("id", due.map((p) => p.id));
        return Response.json({ warned: due.length });
      },
    },
  },
});
