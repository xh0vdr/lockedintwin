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
      const { data, error } = await supabase
        .from("sealed_posts")
        .select("id, user_id, goal_id, content_type, caption, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useUpdateProfileAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      username?: string;
      display_name?: string | null;
      avatar_emoji?: string | null;
      vault_score?: number;
      streak?: number;
    }) => {
      const { id, ...patch } = input;
      const { error } = await supabase.from("profiles").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-profiles"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });
}

export function useDeleteGoalAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("goals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-goals"] });
      qc.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}

export function useDeletePostAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sealed_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-posts"] });
      qc.invalidateQueries({ queryKey: ["feed-posts"] });
    },
  });
}

export function useDeleteUserAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await adminDeleteUser({ data: { userId } });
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
      let q = supabase
        .from("deletion_log")
        .select("*")
        .order("deleted_at", { ascending: false })
        .limit(200);
      if (tableFilter && tableFilter !== "all") q = q.eq("table_name", tableFilter);
      const { data, error } = await q;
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

export function useDeleteCommentAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reveal_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-reveal-comments"] });
      qc.invalidateQueries({ queryKey: ["reveal-comments"] });
      qc.invalidateQueries({ queryKey: ["admin-deletion-log"] });
    },
  });
}

export function useTogglePinAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, pinned }: { id: string; pinned: boolean }) => {
      const { error } = await supabase.from("goals").update({ pinned }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-goals"] });
      qc.invalidateQueries({ queryKey: ["my-goals"] });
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
    mutationFn: async ({ userId, newPassword }: { userId: string; newPassword: string }) => {
      await adminResetPassword({ data: { userId, newPassword } });
    },
  });
}
