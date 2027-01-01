import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendWebPush } from "@/lib/web-push.server";
import { alertUrl, describeAlert } from "@/lib/domain/alerts";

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

function buildPayload(n: NotificationRow) {
  const alert = describeAlert(n.id, n.type, n.data);
  return { title: alert.title, body: alert.body, url: alertUrl(alert), tag: alert.tag };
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
