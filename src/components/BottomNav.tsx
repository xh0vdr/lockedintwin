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
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 backdrop-blur-xl safe-bottom"
    >
      <div className="grid grid-cols-6 px-1 pt-2 pb-2">
        {tabs.map((t) => {
          const active = path === t.to;
          const Icon = t.icon;
          if (t.primary) {
            return (
              <Link key={t.to} to={t.to} className="flex min-h-11 flex-col items-center gap-1 py-1 press">
                <div className="-mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-primary ring-4 ring-background text-primary-foreground">
                  <Icon className="h-5 w-5" strokeWidth={2.4} />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{t.label}</span>
              </Link>
            );
          }
          return (
            <Link key={t.to} to={t.to} className="flex min-h-11 flex-col items-center gap-1 py-1 press">
              <Icon
                className={cn("h-5 w-5 transition-colors", active ? "text-primary" : "text-muted-foreground")}
                strokeWidth={active ? 2.4 : 1.8}
              />
              <span
                className={cn(
                  "text-xs font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {t.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
