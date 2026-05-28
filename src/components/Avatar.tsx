import { cn } from "@/lib/utils";

export function Avatar({
  name,
  url,
  size = "md",
}: {
  name?: string | null;
  url?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const letter = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-sm",
    lg: "h-20 w-20 text-2xl",
  };
  const base =
    "flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-mono font-medium text-foreground/80";
  if (url) {
    return (
      <div className={cn(base, sizes[size])}>
        <img src={url} alt={name ?? "avatar"} className="h-full w-full object-cover" />
      </div>
    );
  }
  return <div className={cn(base, sizes[size])}>{letter}</div>;
}
