import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Lock, Flame, Zap, Eye, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/lib/api/notifications";

export const Route = createFileRoute("/notifications")({ component: Notifications });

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

function Notifications() {
  const q = useNotifications();

  return (
    <div>
      <TopBar title="ALERTS" subtitle="prioritized · reveals first" />
      <div className="flex flex-col gap-3 px-5 pt-5">
        {q.isLoading && <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
        {!q.isLoading && (q.data ?? []).length === 0 && (
          <div className="frost rounded-xl px-4 py-8 text-center">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              no alerts. the vault is silent.
            </p>
          </div>
        )}
        {(q.data ?? []).map(n => {
          const Icon = iconFor(n.type);
          const danger = n.type.includes("miss") || n.type.includes("streak");
          return (
            <div key={n.id} className={cn("frost flex items-start gap-3 rounded-xl px-4 py-3", danger && "border-destructive/40 bg-destructive/5")}>
              <div className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                danger ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"
              )}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold leading-snug">{n.data?.title ?? n.type}</div>
                {n.data?.meta && (
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{n.data.meta}</div>
                )}
              </div>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">{timeAgo(n.created_at)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
