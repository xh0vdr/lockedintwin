import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resolveUsernameEmail } from "@/lib/auth.functions";
import { cn } from "@/lib/utils";

// Synthetic email so users can sign up & sign in with just a username.
function syntheticEmail(username: string) {
  return `${username}@lockedin.local`;
}

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (clean.length < 3) throw new Error("username must be 3+ chars (a-z, 0-9, _)");

      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: syntheticEmail(clean),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: clean, display_name: clean },
          },
        });
        if (error) throw error;
      } else {
        // Try synthetic email first (new users); fall back to looking up legacy real emails.
        let email = syntheticEmail(clean);
        let { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          try {
            const res = await resolveUsernameEmail({ data: { username: clean } });
            email = res.email;
          } catch {
            throw error;
          }
          const retry = await supabase.auth.signInWithPassword({ email, password });
          if (retry.error) throw retry.error;
        }
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "something broke");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background px-6 py-10">
      <div className="flex flex-1 flex-col justify-center">
        <div className="mb-12 flex flex-col items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
            <Lock className="h-5 w-5 text-foreground" strokeWidth={1.8} />
          </div>
          <h1 className="font-display text-5xl leading-none">Lockedin</h1>
          <p className="text-center text-[12px] text-muted-foreground">
            Post to commit, not to perform.
          </p>
        </div>

        <div className="mb-5 flex gap-1 rounded-full border border-border bg-card p-1">
          {(["signup", "login"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setErr(null); }}
              className={cn(
                "flex-1 rounded-full py-2 text-xs transition-colors",
                mode === m ? "bg-foreground text-background" : "text-muted-foreground"
              )}
            >
              {m === "signup" ? "Sign up" : "Log in"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            autoComplete="username"
            className="rounded-lg border border-border bg-input px-4 py-3 outline-none placeholder:text-muted-foreground focus:border-foreground"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password (8+ chars)"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={8}
            className="rounded-lg border border-border bg-input px-4 py-3 outline-none placeholder:text-muted-foreground focus:border-foreground"
            required
          />
          {err && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
              {err}
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={2} />}
            {mode === "signup" ? "Lock in" : "Enter vault"}
          </button>
        </form>

        <p className="mt-10 text-center text-[11px] text-muted-foreground">
          No edits. No deletes. Just receipts.
        </p>
      </div>
    </div>
  );
}
