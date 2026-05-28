import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Lock, Flame, Zap, Eye, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/lib/api/notifications";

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
  if (type === "reminder") {
    const goal = (data?.goal_title as string) ?? "your lock";
    const hrs = data?.hours_left as number | undefined;
    return `${hrs != null ? `${hrs}h left` : "Heads up"} — haven't sealed for "${goal}" today`;
  }
  if (type === "buddy_missed") {
    const friend = (data?.friend_username as string) ?? "your buddy";
    const goal = (data?.goal_title as string) ?? "their lock";
    return `@${friend} hasn't posted for "${goal}" today`;
  }
  return (data?.title as string) ?? type;
}

function Notifications() {
  const q = useNotifications();

  return (
    <div>
      <TopBar title="Alerts" subtitle="reveals first" />
      <div className="flex flex-col gap-2 px-5 pt-5">
        {q.isLoading && <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}
        {!q.isLoading && (q.data ?? []).length === 0 && (
          <div className="surface-subtle rounded-2xl px-4 py-8 text-center">
            <p className="text-[12px] text-muted-foreground">No alerts. The vault is silent.</p>
          </div>
        )}
        {(q.data ?? []).map(n => {
          const Icon = iconFor(n.type);
          const danger = n.type.includes("miss") || n.type.includes("streak");
          return (
            <div key={n.id} className={cn("surface flex items-start gap-3 rounded-2xl px-4 py-3", danger && "border-destructive/30")}>
              <div className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border",
                danger ? "text-destructive" : "text-foreground"
              )}>
                <Icon className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <div className="flex-1">
                <div className="text-sm leading-snug">{renderTitle(n.type, n.data)}</div>
                {n.data?.meta && (
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{n.data.meta}</div>
                )}
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
