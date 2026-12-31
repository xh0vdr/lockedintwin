import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type GoalRow = {
  id: string;
  user_id: string;
  title: string;
  category: string;
  why: string | null;
  deadline: string;
  format: string;
  status: string;
  buddy_id: string | null;
  audience: "me" | "friends" | "selected";
  starts_at: string;
  description: string | null;
  success_criterion: string | null;
  checkin_every: string;
  pinned: boolean;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
  vault_score: number;
  streak: number;
  streak_freeze_used_at: string | null;
  bonus_freezes: number;
  lost_streak: number;
  streak_lost_at: string | null;
  post_cadence: "daily" | "every_other" | "weekly";
  daily_cutoff_hour: number;
};

/** What anyone signed in may see about someone; the full profile is for their circle. */
export type ProfileCard = Pick<
  ProfileRow,
  "id" | "username" | "display_name" | "avatar_emoji" | "avatar_url" | "vault_score" | "streak"
>;

export function useGoals() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .order("deadline", { ascending: true });
      if (error) throw error;
      return data as GoalRow[];
    },
  });
  useEffect(() => {
    const ch = supabase.channel(`goals-rt-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "goals" }, () => {
        qc.invalidateQueries({ queryKey: ["goals"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return q;
}

export function useMyGoals() {
  const { user } = useAuth();
  const all = useGoals();
  return { ...all, data: all.data?.filter(g => g.user_id === user?.id) ?? [] };
}

export function useProfiles(userIds: string[]) {
  return useQuery({
    queryKey: ["profiles", [...new Set(userIds)].sort()],
    queryFn: async () => {
      if (userIds.length === 0) return {} as Record<string, ProfileCard>;
      const { data, error } = await supabase
        .rpc("get_profile_cards", { _ids: [...new Set(userIds)] });
      if (error) throw error;
      const map: Record<string, ProfileCard> = {};
      (data as ProfileCard[]).forEach(p => { map[p.id] = p; });
      return map;
    },
    enabled: userIds.length > 0,
  });
}

export function useMyProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return data as ProfileRow | null;
    },
    enabled: !!user,
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsOwnError: true },
    mutationFn: async (input: {
      title: string; category: string; why?: string; description?: string; successCriterion?: string;
      deadline: string; startsAt?: string; format: string; audience: string; checkinEvery?: string;
      viewers?: string[]; partners?: string[];
    }) => {
      const { data: id, error } = await supabase.rpc("create_commitment", {
        _title: input.title, _category: input.category, _deadline: input.deadline, _format: input.format,
        _audience: input.audience, _why: input.why || undefined, _description: input.description || undefined,
        _success_criterion: input.successCriterion || undefined, _checkin_every: input.checkinEvery ?? "daily",
        _starts_at: input.startsAt, _viewers: input.viewers ?? [], _partners: input.partners ?? [],
      });
      if (error) throw error;
      return id;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["goals"] }); qc.invalidateQueries({ queryKey: ["goal-viewers"] }); },
  });
}
