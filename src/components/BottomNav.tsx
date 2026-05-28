import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Zap, Plus, Bell, User } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { to: string; icon: typeof Home; label: string; primary?: boolean };
const tabs: Tab[] = [
  { to: "/", icon: Home, label: "Vault" },
  { to: "/drops", icon: Zap, label: "Drops" },
  { to: "/create", icon: Plus, label: "LOCK IT", primary: true },
  { to: "/notifications", icon: Bell, label: "Alerts" },
  { to: "/profile", icon: User, label: "Profile" },
];

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 backdrop-blur-xl">
      <div className="grid grid-cols-5 px-2 pt-2 pb-3">
        {tabs.map((t) => {
          const active = path === t.to;
          const Icon = t.icon;
          if (t.primary) {
            return (
              <Link key={t.to} to={t.to} className="flex flex-col items-center gap-1">
                <div className="flex h-12 w-12 -translate-y-3 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_0_24px_rgba(0,255,136,0.45)]">
                  <Icon className="h-6 w-6" strokeWidth={2.5} />
                </div>
                <span className="font-display text-[10px] tracking-widest text-primary">{t.label}</span>
              </Link>
            );
          }
          return (
            <Link key={t.to} to={t.to} className="flex flex-col items-center gap-1 py-1">
              <Icon className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} strokeWidth={active ? 2.5 : 1.8} />
              <span className={cn("font-display text-[10px] tracking-widest", active ? "text-primary" : "text-muted-foreground")}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
