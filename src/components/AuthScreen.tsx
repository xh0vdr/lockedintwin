import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      if (mode === "signup") {
        const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (clean.length < 3) throw new Error("username must be 3+ chars (a-z, 0-9, _)");
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: clean, display_name: clean },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e: any) {
      setErr(e.message ?? "something broke");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background px-6 py-10">
      <div className="flex flex-1 flex-col justify-center">
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-[0_0_40px_rgba(0,255,136,0.5)]">
            <Lock className="h-8 w-8 text-primary-foreground" strokeWidth={3} />
          </div>
          <h1 className="font-display text-5xl tracking-[0.2em] text-glow">LOCKEDIN</h1>
          <p className="text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            post to commit · not perform
          </p>
        </div>

        <div className="mb-5 flex gap-2 rounded-xl border border-border bg-secondary/30 p-1">
          {(["signup", "login"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setErr(null); }}
              className={cn(
                "flex-1 rounded-lg py-2 font-display text-xs tracking-[0.25em]",
                mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              )}
            >
              {m === "signup" ? "NEW LOCK" : "RETURN"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "signup" && (
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              autoComplete="username"
              className="rounded-lg border border-border bg-input px-4 py-3 outline-none placeholder:text-muted-foreground focus:border-primary"
              required
            />
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email"
            autoComplete="email"
            className="rounded-lg border border-border bg-input px-4 py-3 outline-none placeholder:text-muted-foreground focus:border-primary"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password (8+ chars)"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={8}
            className="rounded-lg border border-border bg-input px-4 py-3 outline-none placeholder:text-muted-foreground focus:border-primary"
            required
          />
          {err && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 font-mono text-[11px] text-destructive">
              {err}
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary py-4 font-display tracking-[0.3em] text-primary-foreground shadow-[0_0_24px_rgba(0,255,136,0.4)] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={3} />}
            {mode === "signup" ? "LOCK IN" : "ENTER VAULT"}
          </button>
        </form>

        <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          no edits · no deletes · just receipts
        </p>
      </div>
    </div>
  );
}
