import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError } from "@/lib/connection-error";
import { passwordSession } from "@/lib/account.server";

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
    const { data: profile, error } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (error) throw new Error(friendlyError(error));
    if (!profile) throw new Error("Invalid login credentials");
    return passwordSession(profile.id, data.password);
  });
