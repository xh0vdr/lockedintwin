import { createFileRoute } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Lock, Flame, Zap, Eye, AlertTriangle, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({ component: Notifications });

type Notif = {
  id: string;
  icon: typeof Lock;
  tint: "primary" | "danger" | "muted";
  title: string;
  meta: string;
  time: string;
};

const groups: { label: string; items: Notif[] }[] = [
  {
    label: "REVEALS",
    items: [
      { id: "1", icon: Zap, tint: "primary", title: "@kaixbuilds vault just cracked open", meta: "41 posts unlocked · go watch the reel", time: "2m" },
      { id: "2", icon: Zap, tint: "primary", title: "Your vault drops in 1 hour", meta: "Build LOCKEDIN MVP · 7 sealed", time: "now" },
    ],
  },
  {
    label: "MISSED",
    items: [
      { id: "3", icon: AlertTriangle, tint: "danger", title: "No post today. Streak in danger.", meta: "1h until cutoff · don't break 12 days", time: "1h" },
    ],
  },
  {
    label: "HYPE",
    items: [
      { id: "4", icon: Flame, tint: "primary", title: "5 people hyped your sealed post", meta: "without even seeing it 🔥", time: "3h" },
      { id: "5", icon: Eye, tint: "muted", title: "@mayagrinds is watching your lock", meta: "Run 5k under 22min", time: "5h" },
    ],
  },
  {
    label: "SOCIAL",
    items: [
      { id: "6", icon: Lock, tint: "muted", title: "@sanaftw started a new lock", meta: "Cut to 68kg · drops in 4 days", time: "8h" },
      { id: "7", icon: Users, tint: "muted", title: "@devon.eth invited you to their Vault Circle", meta: "tap to accept", time: "1d" },
    ],
  },
];

function Notifications() {
  return (
    <div>
      <TopBar title="ALERTS" subtitle="prioritized · reveals first" />

      <div className="flex flex-col gap-7 px-5 pt-5">
        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="mb-3 font-display text-xs tracking-[0.3em] text-muted-foreground">{g.label}</h2>
            <div className="flex flex-col gap-2">
              {g.items.map((n) => {
                const Icon = n.icon;
                return (
                  <div key={n.id} className={cn(
                    "frost flex items-start gap-3 rounded-xl px-4 py-3",
                    n.tint === "danger" && "border-destructive/40 bg-destructive/5"
                  )}>
                    <div className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      n.tint === "primary" && "bg-primary/15 text-primary",
                      n.tint === "danger" && "bg-destructive/15 text-destructive",
                      n.tint === "muted" && "bg-secondary text-muted-foreground"
                    )}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold leading-snug">{n.title}</div>
                      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{n.meta}</div>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">{n.time}</span>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
