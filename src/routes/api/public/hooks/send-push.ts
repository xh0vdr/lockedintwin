import { createFileRoute } from "@tanstack/react-router";
import webpush from "web-push";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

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
    case "buddy_missed":
      return { title: "Buddy missed", body: `${actor} hasn't posted today`, url: "/notifications", tag: `bm-${d.friend_id}` };
    default:
      return { title: "LOCKEDIN", body: "New activity", url: "/notifications", tag: n.id };
  }
}

export const Route = createFileRoute("/api/public/hooks/send-push")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env.CRON_SECRET;
        if (!cronSecret || request.headers.get("x-cron-secret") !== cronSecret) {
          return new Response("Forbidden", { status: 403 });
        }
        const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
        const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;
        const VAPID_SUBJECT = process.env.VAPID_SUBJECT || "mailto:hello@lockedin.app";
        if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
          return Response.json({ skipped: true, reason: "vapid_not_configured" });
        }
        webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

        let body: { notification_id?: string };
        try {
          body = await request.json();
        } catch {
          return new Response("Bad JSON", { status: 400 });
        }
        const id = body.notification_id;
        if (!id || typeof id !== "string") return new Response("Missing notification_id", { status: 400 });

        const { data: notif, error: nErr } = await supabaseAdmin
          .from("notifications")
          .select("id, user_id, type, data")
          .eq("id", id)
          .maybeSingle();
        if (nErr || !notif) return new Response("Not found", { status: 404 });

        const { data: subs } = await supabaseAdmin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .eq("user_id", (notif as NotificationRow).user_id);

        if (!subs || subs.length === 0) return Response.json({ sent: 0 });

        const payload = JSON.stringify(buildPayload(notif as NotificationRow));
        const deadIds: string[] = [];
        let sent = 0;

        await Promise.all(
          (subs as PushSub[]).map(async (s) => {
            try {
              await webpush.sendNotification(
                { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
                payload,
                { TTL: 60 * 60 * 24 },
              );
              sent++;
            } catch (e: unknown) {
              const status = (e as { statusCode?: number })?.statusCode;
              if (status === 404 || status === 410) deadIds.push(s.id);
            }
          }),
        );

        if (deadIds.length > 0) {
          await supabaseAdmin.from("push_subscriptions").delete().in("id", deadIds);
        }

        return Response.json({ sent, pruned: deadIds.length });
      },
    },
  },
});
