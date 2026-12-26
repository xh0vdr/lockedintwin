import { useEffect, useState, type ReactNode } from "react";
import {
  notifyManager,
  onlineManager,
  useQueryClient,
  type Query,
} from "@tanstack/react-query";
import { CloudOff, X } from "lucide-react";
import { friendlyError, isConnectionError, OUTAGE_MESSAGE } from "@/lib/connection-error";

const RETRY_MS = 10_000;

export function OutageScreen({ onRetry }: { onRetry: () => void }) {
  useEffect(() => {
    const timer = setInterval(onRetry, RETRY_MS);
    return () => clearInterval(timer);
  }, [onRetry]);

  return (
    <div
      role="alert"
      className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <CloudOff className="h-9 w-9 text-primary" strokeWidth={1.4} />
      <h1 className="font-display text-3xl leading-tight">Can't open the vault</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        {OUTAGE_MESSAGE} We'll keep trying for you.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}

const isWaiting = (q: Query) => q.isActive() && q.state.data === undefined;

function isBlocked(q: Query) {
  const { error, fetchStatus, fetchFailureCount, fetchFailureReason } = q.state;
  if (fetchStatus === "paused" && !onlineManager.isOnline()) return true;
  // Allow one quick retry before calling it an outage.
  return isConnectionError(error) || (fetchFailureCount >= 2 && isConnectionError(fetchFailureReason));
}

/**
 * Every screen falls back to an empty list when a load fails, which reads as
 * "your data is gone". While data for the open screen can't be reached, this
 * covers it with the outage screen; the screen stays mounted so drafts survive.
 * It also reports actions that failed for the same reason.
 */
export function ConnectionGuard({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [down, setDown] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const cache = qc.getQueryCache();
    const check = () =>
      setDown((wasDown) => {
        const waiting = cache.getAll().filter(isWaiting);
        if (waiting.some(isBlocked)) return true;
        // Stay up while a retry is in flight, so empty screens don't flash.
        return wasDown && waiting.some((q) => q.state.fetchStatus !== "idle");
      });
    check();
    return cache.subscribe(notifyManager.batchCalls(check));
  }, [qc]);

  useEffect(
    () =>
      qc.getMutationCache().subscribe((event) => {
        if (event.type !== "updated") return;
        if (event.action.type === "success") setNotice(null);
        if (event.action.type !== "error" || event.mutation.meta?.showsOwnError) return;
        if (isConnectionError(event.action.error)) {
          setNotice(`That didn't go through. ${friendlyError(event.action.error)}`);
        }
      }),
    [qc],
  );

  const [retry] = useState(() => () => {
    void qc.refetchQueries({ type: "active", predicate: (q) => q.state.data === undefined });
  });

  return (
    <>
      {notice && !down && (
        <div
          role="alert"
          className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 mx-auto flex max-w-sm items-start gap-3 rounded-2xl border border-destructive/40 bg-card px-4 py-3 text-[13px] text-foreground shadow-lg"
        >
          <p className="min-w-0 flex-1">{notice}</p>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="shrink-0 p-1">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}
      {down && <OutageScreen onRetry={retry} />}
      <div hidden={down}>{children}</div>
    </>
  );
}
