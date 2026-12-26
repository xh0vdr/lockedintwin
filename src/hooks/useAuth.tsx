import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isConnectionError } from "@/lib/connection-error";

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
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreachable, setUnreachable] = useState(false);

  const recheck = useCallback(() => {
    supabase.auth.getSession()
      .then(({ data, error }) => {
        setSession(data.session);
        setUnreachable(!data.session && isConnectionError(error));
      })
      .catch((error) => setUnreachable(isConnectionError(error)))
      .finally(() => setLoading(false));
  }, []);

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
  }, [recheck]);

  return (
    <Ctx.Provider value={{
      user: session?.user ?? null,
      session,
      loading,
      unreachable,
      recheck,
      signOut: async () => { await supabase.auth.signOut(); },
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
