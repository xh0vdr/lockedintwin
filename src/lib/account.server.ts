import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { friendlyError, OUTAGE_MESSAGE } from "@/lib/connection-error";

/** Signs in with a password. Throws in plain words when it is wrong or the service can't answer. */
export async function passwordSession(userId: string, password: string) {
  const { data: account, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error) throw new Error(friendlyError(error));
  if (!account.user?.email) throw new Error("Invalid login credentials");

  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Auth is not configured");

  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify({ email: account.user.email, password }),
  }).catch(() => null);

  // An outage answers with a non-JSON page or nothing, which is not a wrong password.
  const payload = await response?.json().catch(() => null);
  if (!response || !payload || response.status >= 502) throw new Error(OUTAGE_MESSAGE);
  if (!response.ok) throw new Error(payload.error_description ?? payload.msg ?? "Invalid login credentials");
  return { access_token: payload.access_token as string, refresh_token: payload.refresh_token as string };
}

/** Removes a person's files, records and sign-in. Callers must have checked who is asking. */
export async function eraseAccount(userId: string, keepDeletionLog: boolean) {
  const must = (error: { message: string } | null) => {
    if (error) throw new Error(friendlyError(error, "The account couldn't be fully removed. Try again."));
  };
  for (const bucket of ["sealed-media", "daily-posts", "avatars"]) {
    const files = supabaseAdmin.storage.from(bucket);
    for (;;) {
      const { data, error } = await files.list(userId, { limit: 1000 });
      must(error);
      const paths = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`);
      if (paths.length === 0) break;
      must((await files.remove(paths)).error);
    }
  }
  must((await supabaseAdmin.rpc("erase_account_data", { _uid: userId })).error);
  must((await supabaseAdmin.from("drafts").delete().eq("user_id", userId)).error);
  must((await supabaseAdmin.from("follows").delete().or(`follower_id.eq.${userId},followee_id.eq.${userId}`)).error);
  must((await supabaseAdmin.from("user_roles").delete().eq("user_id", userId)).error);
  must((await supabaseAdmin.from("profiles").delete().eq("id", userId)).error);
  if (!keepDeletionLog) must((await supabaseAdmin.rpc("purge_deletion_log", { _uid: userId })).error);
  must((await supabaseAdmin.auth.admin.deleteUser(userId)).error);
}
