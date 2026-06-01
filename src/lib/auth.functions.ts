import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const resolveLoginEmail = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({ username: z.string().min(3).max(30).regex(/^[a-z0-9_]+$/) })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();

    if (profileError) throw new Error(profileError.message);
    if (!profile) return { email: null };

    const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(profile.id);
    if (userError) throw new Error(userError.message);

    return { email: user.user?.email ?? null };
  });