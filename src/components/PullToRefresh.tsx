import { Loader2 } from "lucide-react";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";

export function PullToRefresh({ onRefresh }: { onRefresh: () => Promise<unknown> | unknown }) {
  const { pull, refreshing } = usePullToRefresh(onRefresh);
  const visible = pull > 4 || refreshing;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center"
      style={{
        transform: `translateY(${Math.min(pull, 80) - 40}px)`,
        opacity: visible ? 1 : 0,
        transition: refreshing ? "transform 200ms ease" : pull === 0 ? "transform 200ms ease, opacity 200ms ease" : "none",
      }}
    >
      <div className="mt-2 rounded-full border border-border bg-card/80 p-2 shadow backdrop-blur">
        <Loader2
          className={`h-4 w-4 text-muted-foreground ${refreshing ? "animate-spin" : ""}`}
          style={{ transform: refreshing ? undefined : `rotate(${pull * 4}deg)` }}
        />
      </div>
    </div>
  );
}
