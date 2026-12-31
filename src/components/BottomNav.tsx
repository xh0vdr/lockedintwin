import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Zap, Plus, Users, User } from "lucide-react";
import { activeDestination } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { to: "/", icon: Home, label: "Vault" },
  { to: "/drops", icon: Zap, label: "Drops" },
  { to: "/create", icon: Plus, label: "Seal" },
  { to: "/circle", icon: Users, label: "Circle" },
  { to: "/profile", icon: User, label: "You" },
] as const;

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isChat = path.startsWith("/messages/");
  return <nav aria-label="Main" className={cn(
    "fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t border-border bg-background/95 backdrop-blur-xl safe-bottom",
    "lg:bottom-auto lg:left-0 lg:top-0 lg:h-dvh lg:w-56 lg:max-w-none lg:translate-x-0 lg:border-r lg:border-t-0 lg:px-4 lg:pt-10",
    isChat && "hidden lg:block",
  )}>
    <div className="mb-10 hidden px-3 lg:block"><p className="font-display text-3xl">LockedIn</p><p className="mt-2 text-sm text-muted-foreground">Post to commit,<br />not to perform.</p></div>
    <div className="grid grid-cols-5 px-1 py-2 lg:flex lg:flex-col lg:gap-2 lg:p-0">
      {tabs.map(({ to, icon: Icon, label }) => {
        const active = activeDestination(path) === to;
        const primary = to === "/create";
        return <Link key={to} to={to} aria-current={active ? "page" : undefined} className={cn(
          "flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl py-1 press lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-3",
          active ? "text-primary lg:bg-primary/10" : "text-muted-foreground hover:text-foreground",
          primary && "lg:bg-primary lg:text-primary-foreground",
        )}>
          <span className={cn("flex items-center justify-center", primary && "-mt-7 h-12 w-12 rounded-full bg-primary text-primary-foreground ring-4 ring-background lg:m-0 lg:h-auto lg:w-auto lg:ring-0")}><Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} /></span>
          <span className="text-xs font-medium lg:text-sm">{label}</span>
        </Link>;
      })}
    </div>
    <p className="absolute bottom-8 hidden px-3 text-sm text-muted-foreground lg:block">Your work. Your timeline.</p>
  </nav>;
}
