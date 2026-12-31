import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isConnectionError } from "@/lib/connection-error";
import { disablePushNotifications } from "@/lib/push";

interface AuthCtx {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** The saved session couldn't be checked; the user is not signed out. */
  unreachable: boolean;
  recheck: () => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({ user: null, session: null, loading: true, unreachable: false, recheck: () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setStoredSession] = useState<Session | null>(null);
  const lastUserId = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreachable, setUnreachable] = useState(false);

  // One person's loaded data must never be on screen for the next one.
  const setSession = useCallback((s: Session | null) => {
    const id = s?.user.id ?? null;
    if (lastUserId.current && lastUserId.current !== id) qc.clear();
    lastUserId.current = id;
    setStoredSession(s);
  }, [qc]);

  const recheck = useCallback(() => {
    supabase.auth.getSession()
      .then(({ data, error }) => {
        setSession(data.session);
        setUnreachable(!data.session && isConnectionError(error));
      })
      .catch((error) => setUnreachable(isConnectionError(error)))
      .finally(() => setLoading(false));
  }, [setSession]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      // recheck() handles start-up; this event reports "no session" during an outage.
      if (event === "INITIAL_SESSION") return;
      setSession(s);
      setUnreachable(false);
      setLoading(false);
    });
    recheck();
    return () => subscription.unsubscribe();
  }, [recheck, setSession]);

  return (
    <Ctx.Provider value={{
      user: session?.user ?? null,
      session,
      loading,
      unreachable,
      recheck,
      signOut: async () => {
        // Stop this device's alerts while we may still do so; never let that hold up logging out.
        await Promise.race([
          disablePushNotifications().catch(() => {}),
          new Promise((done) => setTimeout(done, 3000)),
        ]);
        await supabase.auth.signOut();
      },
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
