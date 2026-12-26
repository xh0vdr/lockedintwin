import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError, OUTAGE_MESSAGE } from "@/lib/connection-error";

export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        username: z.string().min(3).max(30).regex(/^[a-z0-9_]+$/),
        password: z.string().min(1).max(128),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();

    if (profileError) throw new Error(friendlyError(profileError));
    if (!profile) throw new Error("Invalid login credentials");

    const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(profile.id);
    if (userError) throw new Error(friendlyError(userError));
    if (!user.user?.email) throw new Error("Invalid login credentials");

    const supabaseUrl = process.env.SUPABASE_URL;
    const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !publishableKey) throw new Error("Auth is not configured");

    const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: publishableKey,
      },
      body: JSON.stringify({ email: user.user.email, password: data.password }),
    }).catch(() => null);

    // An outage answers with a non-JSON page or nothing, which is not a wrong password.
    const payload = await response?.json().catch(() => null);
    if (!response || !payload || response.status >= 502) throw new Error(OUTAGE_MESSAGE);
    if (!response.ok) throw new Error(payload?.error_description ?? payload?.msg ?? "Invalid login credentials");

    return {
      access_token: payload.access_token as string,
      refresh_token: payload.refresh_token as string,
    };
  });