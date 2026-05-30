import { Bell, BellOff, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPermission,
  isPushSupported,
} from "@/lib/push";
import { cn } from "@/lib/utils";

type Props = { className?: string };

export function EnableNotifications({ className }: Props) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPerm(getPermission());
  }, []);

  if (perm === "unsupported") return null;

  const granted = perm === "granted";
  const denied = perm === "denied";

  const toggle = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (granted) {
        await disablePushNotifications();
        setPerm("default");
      } else {
        const r = await enablePushNotifications();
        if (!r.ok) setErr(r.reason ?? "Couldn't enable notifications.");
        setPerm(getPermission());
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong.";
      setErr(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("surface rounded-2xl px-4 py-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          {granted ? <Bell className="h-4 w-4 text-primary" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
          <span>{granted ? "Notifications on" : "Get pinged when stuff happens"}</span>
        </div>
        <button
          onClick={toggle}
          disabled={busy || denied}
          className={cn(
            "rounded-full border px-3 py-1.5 text-[11px] uppercase tracking-widest transition-colors",
            granted
              ? "border-border text-muted-foreground hover:text-foreground"
              : "border-primary/50 bg-primary/10 text-foreground hover:bg-primary/20",
            (busy || denied) && "opacity-60",
          )}
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : granted ? "Turn off" : "Turn on"}
        </button>
      </div>
      {denied && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          You blocked notifications. Enable them for this site in your browser settings.
        </p>
      )}
      {err && <p className="mt-2 text-[11px] text-destructive">{err}</p>}
    </div>
  );
}
