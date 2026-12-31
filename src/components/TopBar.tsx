import { Link } from "@tanstack/react-router";
import { useUnreadNotificationCount } from "@/lib/api/notifications";
import { Lock, Bell } from "lucide-react";

export function TopBar({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const unread = useUnreadNotificationCount();
  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-border bg-background/85 pb-3.5 backdrop-blur-xl safe-x"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.875rem)" }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
          <Lock className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl leading-tight">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {right}
        {title !== "Alerts" && <Link to="/notifications" aria-label="Alerts" className="relative tap rounded-full border border-border text-muted-foreground hover:text-foreground">
          <Bell className="h-4 w-4" />
          {(unread.data ?? 0) > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />}
        </Link>}
      </div>
    </header>
  );
}
