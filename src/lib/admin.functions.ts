import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError } from "@/lib/connection-error";
import { eraseAccount } from "@/lib/account.server";

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw new Error(friendlyError(error));
  if (!data) throw new Error("Admins only.");
}

/** Written before the act, so nothing privileged happens without a record. */
async function record(adminId: string, userId: string, action: string, reason: string) {
  const { data, error } = await supabaseAdmin
    .from("admin_actions")
    .insert({ admin_id: adminId, action, target_type: "account", target_id: userId, target_user_id: userId, reason, outcome: "started" })
    .select("id").single();
  if (error) throw new Error("This couldn't be recorded, so nothing was changed. Try again.");
  return async (outcome: "done" | "failed") => {
    await supabaseAdmin.from("admin_actions").update({ outcome }).eq("id", data.id);
  };
}

const target = z.object({ userId: z.string().uuid(), reason: z.string().trim().min(3).max(500) });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(target)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.userId === context.userId) throw new Error("You can't remove your own account here.");
    const finish = await record(context.userId, data.userId, "removed the account", data.reason);
    try {
      await eraseAccount(data.userId, true);
    } catch (error) {
      await finish("failed");
      throw error;
    }
    await finish("done");
    return { ok: true };
  });

export const adminResetPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(target)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    // A random temporary password: nobody chooses or keeps someone else's real one.
    const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    const temporary = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("").replace(/(.{4})(?=.)/g, "$1-");
    const finish = await record(context.userId, data.userId, "issued a temporary password", data.reason);
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { password: temporary });
    await finish(error ? "failed" : "done");
    if (error) throw new Error(friendlyError(error));
    return { temporary };
  });
