import { Lock } from "lucide-react";

export function TopBar({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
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
      {right}
    </header>
  );
}
