import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type RevealComment = {
  id: string;
  goal_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author?: { username: string; avatar_url: string | null } | null;
};

export function useRevealComments(goalId: string) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["reveal-comments", goalId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reveal_comments")
        .select("*")
        .eq("goal_id", goalId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      const rows = (data ?? []) as RevealComment[];
      const ids = Array.from(new Set(rows.map((r) => r.user_id)));
      if (ids.length === 0) return rows;
      const { data: profs } = await supabase
        .rpc("get_profile_cards", { _ids: ids });
      const byId = new Map((profs ?? []).map((p) => [p.id, p]));
      return rows.map((r) => ({
        ...r,
        author: byId.get(r.user_id)
          ? {
              username: byId.get(r.user_id)!.username,
              avatar_url: byId.get(r.user_id)!.avatar_url ?? null,
            }
          : null,
      }));
    },
  });
  useEffect(() => {
    const ch = supabase
      .channel(`reveal-comments-${goalId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reveal_comments", filter: `goal_id=eq.${goalId}` },
        () => qc.invalidateQueries({ queryKey: ["reveal-comments", goalId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [goalId, qc]);
  return q;
}

export function useAddRevealComment(goalId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async (body: string) => {
      if (!user) throw new Error("not signed in");
      const trimmed = body.trim();
      if (!trimmed) throw new Error("empty");
      const { error } = await supabase
        .from("reveal_comments")
        .insert({ goal_id: goalId, user_id: user.id, body: trimmed.slice(0, 500) });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reveal-comments", goalId] }),
  });
}

export function useDeleteRevealComment(goalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reveal_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reveal-comments", goalId] }),
  });
}

export function useTogglePin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ goalId, pinned }: { goalId: string; pinned: boolean }) => {
      const { error } = await supabase.from("goals").update({ pinned }).eq("id", goalId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-goals"] });
      qc.invalidateQueries({ queryKey: ["reveal"] });
    },
  });
}

/** Choose whether friends see a seal of a Highlights goal. */
export function useSetHighlight(goalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ postId, on }: { postId: string; on: boolean }) => {
      const { error } = await supabase.rpc("set_seal_highlight", { _post_id: postId, _on: on });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reveal", goalId] }),
  });
}
