import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Cron-triggered route: scans active goals, checks each owner's cadence + cutoff,
// and inserts in-app reminder notifications for users who haven't posted today
// (and a buddy-ping notification to their accountability buddy, if set).
//
// Runs hourly. Each user is reminded at most once per 20 hours.
export const Route = createFileRoute("/api/public/hooks/daily-reminder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const now = new Date();
        const dayStart = new Date(now);
        dayStart.setUTCHours(0, 0, 0, 0);

        // All active goals + owner cadence/cutoff
        const { data: goals, error: gErr } = await supabaseAdmin
          .from("goals")
          .select("id, user_id, title, buddy_id, deadline")
          .gt("deadline", now.toISOString());
        if (gErr) {
          return Response.json({ error: gErr.message }, { status: 500 });
        }

        const userIds = [...new Set((goals ?? []).map((g) => g.user_id))];
        if (userIds.length === 0) {
          return Response.json({ reminded: 0 });
        }

        const { data: profiles, error: pErr } = await supabaseAdmin
          .from("profiles")
          .select("id, username, daily_cutoff_hour, post_cadence, last_reminded_at")
          .in("id", userIds);

        const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

        // Recent posts per user (since dayStart)
        const { data: recentPosts, error: rErr } = await supabaseAdmin
          .from("sealed_posts")
          .select("user_id, created_at")
          .gte("created_at", dayStart.toISOString());
        // A failed lookup must not tell people they haven't posted.
        if (pErr || rErr) {
          return Response.json({ error: (pErr ?? rErr)?.message }, { status: 500 });
        }
        const postedToday = new Set((recentPosts ?? []).map((p) => p.user_id));

        let reminded = 0;
        const buddyPings: { user_id: string; data: Record<string, string | number> }[] = [];
        const reminderRows: { user_id: string; type: string; data: Record<string, string | number> }[] = [];
        const updatedUsers: string[] = [];

        const uniqueGoalsByUser = new Map<string, { id: string; title: string; buddy_id: string | null }>();
        for (const g of goals ?? []) {
          if (!uniqueGoalsByUser.has(g.user_id)) {
            uniqueGoalsByUser.set(g.user_id, { id: g.id, title: g.title, buddy_id: g.buddy_id });
          }
        }

        for (const [userId, goal] of uniqueGoalsByUser) {
          const p = profileMap.get(userId);
          if (!p) continue;

          // Cadence gate
          if (p.post_cadence === "every_other") {
            const dayOfYear = Math.floor((now.getTime() - new Date(Date.UTC(now.getUTCFullYear(), 0, 0)).getTime()) / 86400000);
            if (dayOfYear % 2 !== 0) continue;
          } else if (p.post_cadence === "weekly") {
            if (now.getUTCDay() !== 0) continue; // Sunday only
          }

          // Throttle: max once per 20h
          if (p.last_reminded_at) {
            const last = new Date(p.last_reminded_at).getTime();
            if (now.getTime() - last < 20 * 3600 * 1000) continue;
          }

          // Only fire within 2 hours BEFORE their cutoff
          const cutoff = p.daily_cutoff_hour ?? 22;
          const hoursUntilCutoff = cutoff - now.getUTCHours();
          if (hoursUntilCutoff < 0 || hoursUntilCutoff > 2) continue;

          if (postedToday.has(userId)) continue;

          reminderRows.push({
            user_id: userId,
            type: "reminder",
            data: { goal_id: goal.id, goal_title: goal.title, hours_left: hoursUntilCutoff },
          });
          updatedUsers.push(userId);
          reminded++;

          if (goal.buddy_id) {
            buddyPings.push({
              user_id: goal.buddy_id,
              data: { friend_id: userId, actor_username: p.username, goal_title: goal.title },
            });
          }
        }

        if (reminderRows.length > 0) {
          const { error } = await supabaseAdmin.from("notifications").insert(reminderRows as never);
          if (error) return Response.json({ error: error.message }, { status: 500 });
        }
        if (buddyPings.length > 0) {
          await supabaseAdmin.from("notifications").insert(
            buddyPings.map((b) => ({ ...b, type: "buddy_missed" })) as never,
          );
        }
        if (updatedUsers.length > 0) {
          await supabaseAdmin
            .from("profiles")
            .update({ last_reminded_at: now.toISOString() })
            .in("id", updatedUsers);
        }

        return Response.json({ reminded, buddy_pings: buddyPings.length });
      },
    },
  },
});
