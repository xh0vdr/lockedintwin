import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Resolves a username to its auth email so users can log in with username only.
export const resolveUsernameEmail = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({
      username: z
        .string()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_]+$/),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const { data: profile, error } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!profile) throw new Error("user not found");
    const { data: userRes, error: uErr } = await supabaseAdmin.auth.admin.getUserById(profile.id);
    if (uErr) throw new Error(uErr.message);
    const email = userRes.user?.email;
    if (!email) throw new Error("user has no email on file");
    return { email };
  });
