import { Lock } from "lucide-react";

export function TopBar({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/90 px-5 py-4 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Lock className="h-4 w-4" strokeWidth={3} />
        </div>
        <div>
          <h1 className="font-display text-xl leading-none tracking-[0.15em]">{title}</h1>
          {subtitle && <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {right}
    </header>
  );
}
