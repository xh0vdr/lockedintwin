import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { adminDeleteUser, adminResetPassword } from "@/lib/admin.functions";

export function useIsAdmin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user,
  });
}

export function useAllProfiles() {
  return useQuery({
    queryKey: ["admin-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAdminOverview() {
  return useQuery({ queryKey: ["admin-overview"], queryFn: async () => {
    const { data, error } = await supabase.rpc("admin_overview");
    if (error) throw error;
    return data as {
      people: number; sealed_this_week: number; active_commitments: number; revealed_commitments: number; active_groups: number;
      seals: number; seals_this_week: number; reflections: number; open_reports: number; alerts_waiting: number;
      storage: { bucket: string; public: boolean; files: number; bytes: number }[];
    };
  } });
}

export function useReports(status: "open" | "closed") {
  return useQuery({ queryKey: ["admin-reports", status], queryFn: async () => {
    const q = supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(200);
    const { data, error } = await (status === "open" ? q.eq("status", "open") : q.neq("status", "open"));
    if (error) throw error;
    return data;
  } });
}

export function useResolveReport() {
  const qc = useQueryClient();
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async (v: { id: string; status: "resolved" | "dismissed"; note: string }) => {
    const { error } = await supabase.rpc("admin_resolve_report", { _id: v.id, _status: v.status, _note: v.note });
    if (error) throw error;
  }, onSuccess: () => { for (const k of ["admin-reports", "admin-actions", "admin-overview"]) qc.invalidateQueries({ queryKey: [k] }); } });
}

export type RemovableType = "goal" | "seal" | "comment" | "daily" | "challenge";
/** Removes one item, recording who did it and why. */
export function useAdminRemove() {
  const qc = useQueryClient();
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async (v: { type: RemovableType; id: string; reason: string }) => {
    const { data: files, error } = await supabase.rpc("admin_remove", { _type: v.type, _id: v.id, _reason: v.reason });
    if (error) throw error;
    if (files?.length) await supabase.storage.from("daily-posts").remove(files);
  }, onSuccess: () => { qc.invalidateQueries(); } });
}

export function useAdminActions() {
  return useQuery({ queryKey: ["admin-actions"], queryFn: async () => {
    const { data, error } = await supabase.from("admin_actions").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) throw error;
    return data;
  } });
}

export function useAllGoals() {
  return useQuery({
    queryKey: ["admin-goals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAllSealedPosts() {
  return useQuery({
    queryKey: ["admin-posts"],
    queryFn: async () => {
      // Admins see that a seal exists, not what is in it.
      const { data, error } = await supabase
        .rpc("visible_seals")
        .select("id, user_id, goal_id, content_type, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useDeleteUserAdmin() {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsOwnError: true },
    mutationFn: async (v: { userId: string; reason: string }) => {
      await adminDeleteUser({ data: v });
    },
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export type DeletionLogRow = {
  id: string;
  table_name: string;
  row_id: string | null;
  row_user_id: string | null;
  row_data: Record<string, unknown>;
  deleted_by: string | null;
  deleted_by_is_admin: boolean;
  deleted_at: string;
};

export function useDeletionLog(tableFilter?: string) {
  return useQuery({
    queryKey: ["admin-deletion-log", tableFilter ?? "all"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        "admin_deletion_log",
        tableFilter && tableFilter !== "all" ? { _table: tableFilter } : {},
      );
      if (error) throw error;
      return (data ?? []) as DeletionLogRow[];
    },
  });
}

export function useAllRevealComments() {
  return useQuery({
    queryKey: ["admin-reveal-comments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reveal_comments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useResetFreezeCooldownAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("profiles")
        .update({ streak_freeze_used_at: null })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-profiles"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });
}

export function useGiveFreezeAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data: profile, error: fetchErr } = await supabase
        .from("profiles")
        .select("bonus_freezes")
        .eq("id", userId)
        .single();
      if (fetchErr) throw fetchErr;
      const { error } = await supabase
        .from("profiles")
        .update({ bonus_freezes: (profile?.bonus_freezes ?? 0) + 1 })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-profiles"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });
}

export function useAdminResetPassword() {
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async (v: { userId: string; reason: string }) => (await adminResetPassword({ data: v })).temporary,
  });
}
