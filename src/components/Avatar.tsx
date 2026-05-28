import { cn } from "@/lib/utils";

export function Avatar({ name, size = "md" }: { name?: string | null; size?: "sm" | "md" | "lg" }) {
  const letter = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-sm",
    lg: "h-20 w-20 text-2xl",
  };
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono font-medium text-foreground/80",
        sizes[size]
      )}
    >
      {letter}
    </div>
  );
}
