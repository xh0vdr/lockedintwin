import { Lock } from "lucide-react";

export function TopBar({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/85 px-5 pb-3.5 backdrop-blur-xl safe-x"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.875rem)" }}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-[var(--color-surface-raised)]">
          <Lock className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />
        </div>
        <div>
          <h1 className="text-base font-semibold leading-none tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[11px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {right}
    </header>
  );
}
