import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendWebPush } from "@/lib/web-push.server";

type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  data: Record<string, unknown> | null;
};

type PushSub = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

function buildPayload(n: NotificationRow): { title: string; body: string; url: string; tag: string } {
  const d = (n.data ?? {}) as Record<string, string | number>;
  const actor = d.actor_username ? `@${d.actor_username}` : "Someone";
  const goalTitle = (d.goal_title as string) ?? "";
  switch (n.type) {
    case "friend_sealed":
      return { title: "New seal", body: `${actor} sealed${goalTitle ? ` "${goalTitle}"` : " something"}`, url: "/", tag: `seal-${d.post_id}` };
    case "friend_added_to_seal":
      return { title: "Another seal added", body: `${actor} added to${goalTitle ? ` "${goalTitle}"` : " their seal"}`, url: "/", tag: `seal-${d.post_id}` };
    case "friend_daily":
      return { title: "New daily", body: `${actor} posted a daily`, url: "/?tab=daily", tag: `daily-${d.post_id}` };
    case "daily_comment":
      return { title: "New comment", body: `${actor}: ${(d.body as string) ?? ""}`.slice(0, 140), url: "/?tab=daily", tag: `dc-${d.post_id}` };
    case "daily_reaction":
      return { title: "New reaction", body: `${actor} reacted to your daily`, url: "/?tab=daily", tag: `dr-${d.post_id}` };
    case "friend_request":
      return { title: "Friend request", body: `${actor} wants to be friends`, url: "/friends", tag: `fr-${d.request_id}` };
    case "friend_accepted":
      return { title: "Friend accepted", body: `${actor} accepted your request`, url: "/friends", tag: `fa-${d.request_id}` };
    case "reminder":
      return { title: "Daily reminder", body: `Don't break your streak — ${(d.hours_left as number) ?? 0}h left`, url: "/", tag: "reminder" };
    case "streak_warning":
      return { title: "Streak about to end", body: `You haven't posted today — your ${d.streak ?? ""}-day streak is at risk`, url: "/", tag: "streak-warning" };
    case "team_invite":
      return { title: "Challenge invite", body: `${actor} invited you to "${d.challenge_title ?? "a challenge"}"`, url: "/group", tag: `ti-${d.invite_id}` };
    case "team_member_joined":
      return { title: "New teammate", body: `${actor} joined "${d.challenge_title ?? "your challenge"}"`, url: `/group/${d.challenge_id}`, tag: `tj-${d.challenge_id}-${d.actor_id}` };
    case "team_member_completed":
    case "team_seal_added":
      return { title: "New group seal", body: `${actor} sealed for "${d.challenge_title ?? "your challenge"}"`, url: `/group/${d.challenge_id}`, tag: `ts-${d.post_id}` };
    case "buddy_missed":
      return { title: "Buddy missed", body: `${actor} hasn't posted today`, url: "/notifications", tag: `bm-${d.friend_id}` };
    default:
      return { title: "LOCKEDIN", body: "New activity", url: "/notifications", tag: n.id };
  }
}

const Body = z.object({ notification_id: z.string().uuid(), ticket: z.string().uuid() });

// Called by the database when it stores an alert. The one-time ticket in the
// server-only push_queue table proves the call came from there.
export const Route = createFileRoute("/api/public/hooks/send-push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = Body.safeParse(await request.json().catch(() => null));
        if (!body.success) return new Response("Forbidden", { status: 403 });
        const { notification_id: id, ticket } = body.data;
        const { data: claimed, error: claimError } = await supabaseAdmin
          .from("push_queue")
          .delete()
          .eq("notification_id", id)
          .eq("ticket", ticket)
          .select("notification_id");
        if (claimError) return Response.json({ error: "queue_unavailable" }, { status: 500 });
        if (claimed.length === 0) return new Response("Forbidden", { status: 403 });

        const publicKey = process.env.VAPID_PUBLIC_KEY;
        const privateKey = process.env.VAPID_PRIVATE_KEY;
        if (!publicKey || !privateKey) {
          console.error("[push] alert keys are not set");
          return Response.json({ error: "not_configured" }, { status: 500 });
        }
        const keys = { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || "mailto:hello@lockedin.app" };

        const { data: notif } = await supabaseAdmin
          .from("notifications")
          .select("id, user_id, type, data")
          .eq("id", id)
          .maybeSingle();
        if (!notif) return new Response("Not found", { status: 404 });
        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .eq("user_id", notif.user_id);

        const payload = JSON.stringify(buildPayload(notif as NotificationRow));
        const results = await Promise.all(
          ((subs ?? []) as PushSub[]).map(async (s) => {
            try {
              return { id: s.id, status: await sendWebPush(s, payload, keys) };
            } catch (e) {
              console.error("[push] could not send", e);
              return { id: s.id, status: 0 };
            }
          }),
        );
        // The device no longer exists.
        const gone = results.filter((r) => r.status === 404 || r.status === 410).map((r) => r.id);
        if (gone.length > 0) await supabaseAdmin.from("push_subscriptions").delete().in("id", gone);

        return Response.json({
          sent: results.filter((r) => r.status >= 200 && r.status < 300).length,
          pruned: gone.length,
        });
      },
    },
  },
});
