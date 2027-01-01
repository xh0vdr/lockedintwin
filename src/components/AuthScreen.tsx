import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { signInWithUsername } from "@/lib/auth.functions";
import { friendlyError } from "@/lib/connection-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/PasswordInput";

// Synthetic email so users can sign up & sign in with just a username.
const syntheticEmail = (username: string) => `${username}@lockedin.local`;

function signInError(e: unknown) {
  const text = friendlyError(e);
  if (/invalid login/i.test(text)) return "That username and password don't match.";
  if (/already (registered|exists)|database error saving/i.test(text)) return "That username is taken. Try another, or log in.";
  return text;
}

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const signup = mode === "signup";
  const name = username.trim().toLowerCase();
  const badName = name.length > 0 && !/^[a-z0-9_]{3,30}$/.test(name);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!/^[a-z0-9_]{3,30}$/.test(name)) { setErr("Usernames are 3 to 30 letters, numbers or underscores."); return; }
    setBusy(true); setErr(null);
    try {
      if (signup) {
        const { error } = await supabase.auth.signUp({
          email: syntheticEmail(name),
          password,
          options: { emailRedirectTo: window.location.origin, data: { username: name, display_name: name } },
        });
        if (error) throw error;
      } else {
        const tokens = await signInWithUsername({ data: { username: name, password } });
        const { error } = await supabase.auth.setSession(tokens);
        if (error) throw error;
      }
    } catch (e: unknown) {
      setErr(signInError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-background px-6 py-10">
      <div className="mb-10">
        <Lock className="h-7 w-7 text-primary" strokeWidth={1.5} aria-hidden />
        <h1 className="mt-5 font-display text-6xl leading-none">LockedIn</h1>
        <p className="mt-4 text-base text-muted-foreground">Lock a goal. Seal your progress. Open it at the deadline, with people you trust.</p>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1" role="group" aria-label="Log in or sign up">
        {([["login", "Log in"], ["signup", "Sign up"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={mode === key} onClick={() => { setMode(key); setErr(null); }}
            className={cn("press min-h-11 rounded-xl text-sm font-medium", mode === key ? "bg-background text-foreground" : "text-muted-foreground")}>{label}</button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Username" hint={signup ? "3 to 30 letters, numbers or underscores. It can't be changed later." : undefined} error={signup && badName ? "Use 3 to 30 letters, numbers or underscores." : null}>
          <Input name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="off" autoCorrect="off" spellCheck={false} required />
        </Field>
        <Field label="Password" hint={signup ? "At least 8 characters. There is no email recovery yet, so save it somewhere safe." : undefined}>
          <PasswordInput name="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required />
        </Field>
        {err && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{err}</p>}
        <Button size="lg" className="w-full" loading={busy}>{signup ? "Create account" : "Log in"}</Button>
      </form>
      {!signup && <p className="mt-6 text-sm text-muted-foreground">Forgot your password? Ask the person who runs your LockedIn for a temporary one.</p>}
    </main>
  );
}
