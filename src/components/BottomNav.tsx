import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Zap, Plus, Users, User, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { to: string; icon: typeof Home; label: string; primary?: boolean };
const tabs: Tab[] = [
  { to: "/", icon: Home, label: "Vault" },
  { to: "/drops", icon: Zap, label: "Drops" },
  { to: "/create", icon: Plus, label: "Seal", primary: true },
  { to: "/group", icon: UsersRound, label: "Group" },
  { to: "/friends", icon: Users, label: "Friends" },
  { to: "/profile", icon: User, label: "You" },
];

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  // Hide on chat detail so the message composer can sit at the bottom.
  if (path.startsWith("/messages/") && path !== "/messages") return null;
  return (
    <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 backdrop-blur-xl" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="grid grid-cols-6 px-2 pt-2 pb-2">
        {tabs.map((t) => {
          const active = path === t.to;
          const Icon = t.icon;
          if (t.primary) {
            return (
              <Link key={t.to} to={t.to} className="flex flex-col items-center gap-1 py-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <span className="text-[10px] text-muted-foreground">{t.label}</span>
              </Link>
            );
          }
          return (
            <Link key={t.to} to={t.to} className="flex flex-col items-center gap-1 py-1">
              <Icon className={cn("h-5 w-5", active ? "text-foreground" : "text-muted-foreground")} strokeWidth={active ? 2.2 : 1.6} />
              <span className={cn("text-[10px]", active ? "text-foreground" : "text-muted-foreground")}>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
