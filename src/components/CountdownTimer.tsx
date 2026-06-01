import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/utils";

export function CountdownTimer({ target, size = "md" }: { target: number; size?: "sm" | "md" | "lg" }) {
  const { d, h, m, s, urgent, critical, expired } = useCountdown(target);
  const cls = critical ? "text-destructive" : urgent ? "text-[var(--color-gold)]" : "text-primary";
  const sizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-2xl",
  };
  if (expired) return <span className={cn("font-mono uppercase tracking-wider", cls, sizes[size])}>unlocked</span>;
  return (
    <span className={cn("font-mono tabular-nums", cls, sizes[size], critical && "animate-pulse-soft")}>
      {d > 0 && `${d}d `}
      {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}
