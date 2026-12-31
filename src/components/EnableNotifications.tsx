import { Bell, BellOff, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPermission,
  isPushEnabled,
  isPushSupported,
} from "@/lib/push";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/connection-error";

type Props = { className?: string };

export function EnableNotifications({ className }: Props) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPerm(getPermission());
    isPushEnabled().then(setOn).catch(() => setOn(false));
  }, []);

  if (perm === "unsupported") return null;

  const denied = perm === "denied";

  const toggle = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (on) {
        await disablePushNotifications();
        setOn(false);
      } else {
        const r = await enablePushNotifications();
        setOn(r.ok);
        if (!r.ok) setErr(r.reason ?? "Couldn't enable notifications.");
        setPerm(getPermission());
      }
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("surface rounded-2xl px-4 py-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          {on ? <Bell className="h-4 w-4 text-primary" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
          <span>{on ? "Notifications on" : "Get pinged when stuff happens"}</span>
        </div>
        <button
          onClick={toggle}
          disabled={busy || denied}
          className={cn(
            "min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm transition-colors",
            on
              ? "border-border text-muted-foreground hover:text-foreground"
              : "border-primary/50 bg-primary/10 text-foreground hover:bg-primary/20",
            (busy || denied) && "opacity-60",
          )}
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : on ? "Turn off" : "Turn on"}
        </button>
      </div>
      {denied && (
        <p className="mt-2 text-xs text-muted-foreground">
          You blocked notifications. Enable them for this site in your browser settings.
        </p>
      )}
      {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
    </div>
  );
}
