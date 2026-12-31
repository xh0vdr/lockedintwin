import * as React from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/** Nothing here yet: what is missing, and optionally the next step. */
export function EmptyState({
  message,
  action,
  className,
}: {
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-5 py-8 text-center", className)}>
      <p className="max-w-xs text-sm text-muted-foreground">{message}</p>
      {action}
    </div>
  );
}

/** Still loading, announced to screen readers. Never show EmptyState meanwhile. */
export function LoadingState({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex justify-center py-10", className)}>
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}
