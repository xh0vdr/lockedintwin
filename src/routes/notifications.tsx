import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/TopBar";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Lock, Flame, Zap, Eye, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/lib/api/notifications";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/notifications")({
  component: Notifications,
  head: () => ({
    meta: [
      { title: "Alerts — Reveals First" },
      { name: "description", content: "Get notified when goals unlock, streaks update, and hype rolls in on LOCKEDIN." },
      { property: "og:title", content: "Alerts — Reveals First" },
      { property: "og:description", content: "Get notified when goals unlock, streaks update, and hype rolls in on LOCKEDIN." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/notifications" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/notifications" },
    ],
  }),
});

const iconFor = (t: string) => {
  if (t.includes("reveal")) return Zap;
  if (t.includes("hype")) return Flame;
  if (t.includes("watch")) return Eye;
  if (t.includes("miss") || t.includes("streak")) return AlertTriangle;
  return Lock;
};

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

function renderTitle(type: string, data: Record<string, unknown> | null | undefined): string {
  const actor = data?.actor_username ? `@${data.actor_username}` : "Someone";
  const goal = data?.goal_title as string | undefined;
  switch (type) {
    case "reminder": {
      const g = goal ?? "your lock";
      const hrs = data?.hours_left as number | undefined;
      return `${hrs != null ? `${hrs}h left` : "Heads up"} — haven't sealed for "${g}" today`;
    }
    case "buddy_missed":
      return `${data?.friend_username ? `@${data.friend_username}` : actor} hasn't posted for "${(data?.goal_title as string) ?? "their lock"}" today`;
    case "team_invite":
      return `${actor} invited you to "${(data?.challenge_title as string) ?? "a challenge"}"`;
    case "team_member_joined":
      return `${actor} joined "${(data?.challenge_title as string) ?? "your challenge"}"`;
    case "team_member_completed":
    case "team_seal_added":
      return `${actor} sealed for "${(data?.challenge_title as string) ?? "your challenge"}"`;
    case "friend_sealed":
      return `${actor} sealed${goal ? ` "${goal}"` : " something new"}`;
    case "friend_added_to_seal":
      return `${actor} added another seal${goal ? ` to "${goal}"` : ""}`;
    case "friend_daily":
      return `${actor} posted a daily`;
    case "daily_comment":
      return `${actor} commented: ${(data?.body as string) ?? ""}`;
    case "daily_reaction":
      return `${actor} reacted to your daily`;
    case "friend_request":
      return `${actor} wants to be friends`;
    case "friend_accepted":
      return `${actor} accepted your friend request`;
    case "streak_warning":
      return `Your ${(data?.streak as number) ?? ""}-day streak is about to end`;
    default:
      return (data?.title as string) ?? type;
  }
}

function Notifications() {
  const q = useNotifications();
  const { user } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    if (!user) return;
    supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false)
      .then(() => {
        qc.invalidateQueries({ queryKey: ["notifications-unread", user.id] });
        qc.invalidateQueries({ queryKey: ["notifications", user.id] });
      });
  }, [user, qc]);

  return (
    <div>
      <TopBar title="Alerts" subtitle="reveals first" />
      <div className="flex flex-col gap-2 px-5 pt-5">
        {q.isLoading && <LoadingState />}
        {!q.isLoading && (q.data ?? []).length === 0 && (
          <EmptyState message="No alerts. The vault is silent." />
        )}
        {(q.data ?? []).map(n => {
          const Icon = iconFor(n.type);
          const danger = n.type.includes("miss") || n.type.includes("streak");
          const unread = !n.read;
          return (
            <div
              key={n.id}
              className={cn(
                "surface relative flex items-start gap-3 rounded-2xl px-4 py-3 transition-colors",
                danger && "border-destructive/30",
                unread && "border-primary/40 bg-primary/5",
              )}
            >
              {unread && (
                <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-primary" aria-label="unread" />
              )}
              <div className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border",
                danger ? "text-destructive" : unread ? "text-primary" : "text-foreground"
              )}>
                <Icon className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <div className="flex-1">
                <div className={cn("text-sm leading-snug", unread && "font-medium")}>{renderTitle(n.type, n.data)}</div>
                {n.data?.meta && (
                  <div className="mt-0.5 text-xs text-muted-foreground">{n.data.meta}</div>
                )}
              </div>
              <span className="font-mono text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
