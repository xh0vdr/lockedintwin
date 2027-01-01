import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type TeamChallengeRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  category: string;
  deadline: string;
  created_at: string;
};

export type TeamInviteRow = {
  id: string;
  challenge_id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  responded_at: string | null;
};

export type TeamMemberRow = {
  challenge_id: string;
  user_id: string;
  joined_at: string;
};

/** All challenges where I'm a member (active + past). */
export function useMyChallenges() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["team-challenges", user?.id],
    queryFn: async () => {
      if (!user) return [] as TeamChallengeRow[];
      const { data: mems, error: me } = await supabase
        .from("team_members")
        .select("challenge_id")
        .eq("user_id", user.id);
      if (me) throw me;
      const ids = (mems ?? []).map((m: { challenge_id: string }) => m.challenge_id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("team_challenges")
        .select("*")
        .in("id", ids)
        .order("deadline", { ascending: true });
      if (error) throw error;
      return data as TeamChallengeRow[];
    },
    enabled: !!user,
  });
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`teams-rt-${user.id}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "team_challenges" }, () => {
        qc.invalidateQueries({ queryKey: ["team-challenges", user.id] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "team_members" }, () => {
        qc.invalidateQueries({ queryKey: ["team-challenges", user.id] });
        qc.invalidateQueries({ queryKey: ["team-detail"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "team_invites" }, () => {
        qc.invalidateQueries({ queryKey: ["team-invites", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc, user]);
  return q;
}

/** Pending invites for me. */
export function useMyTeamInvites() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["team-invites", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("team_invites")
        .select("*")
        .eq("receiver_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const ids = data.map((i) => i.challenge_id);
      if (ids.length === 0) return [];
      // An invited person may read what they are invited to.
      const { data: about, error: aErr } = await supabase
        .from("team_challenges").select("id, title, description, deadline").in("id", ids);
      if (aErr) throw aErr;
      return (data as TeamInviteRow[]).map((i) => ({ ...i, challenge: about.find((c) => c.id === i.challenge_id) ?? null }));
    },
    enabled: !!user,
  });
}

/** Detailed view of a single challenge: members + seal counts. */
export function useTeamChallengeDetail(challengeId: string | undefined) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["team-detail", challengeId],
    queryFn: async () => {
      if (!challengeId) return null;
      const { data: challenge, error: cErr } = await supabase
        .from("team_challenges")
        .select("*")
        .eq("id", challengeId)
        .maybeSingle();
      if (cErr) throw cErr;
      if (!challenge) return null;

      const [membersRes, postsRes, invitesRes] = await Promise.all([
        supabase.from("team_members").select("*").eq("challenge_id", challengeId),
        supabase
          .rpc("visible_seals")
          .select("id, user_id, created_at")
          .eq("challenge_id", challengeId),
        supabase
          .from("team_invites")
          .select("*")
          .eq("challenge_id", challengeId),
      ]);

      // A failed load must not read as an empty team.
      const failed = membersRes.error ?? postsRes.error ?? invitesRes.error;
      if (failed) throw failed;
      const members = membersRes.data;
      const posts = postsRes.data;
      const invites = invitesRes.data;

      const mem = (members ?? []) as TeamMemberRow[];
      const userIds = mem.map((m) => m.user_id);
      const profMap: Record<string, { id: string; username: string; display_name: string | null; avatar_url: string | null; avatar_emoji: string | null }> = {};
      if (userIds.length > 0) {
        const { data: profs, error: pErr } = await supabase
          .rpc("get_profile_cards", { _ids: userIds });
        if (pErr) throw pErr;
        for (const p of (profs ?? []) as any[]) profMap[p.id] = p;
      }
      const counts: Record<string, number> = {};
      for (const p of (posts ?? []) as { user_id: string }[]) {
        counts[p.user_id] = (counts[p.user_id] ?? 0) + 1;
      }
      return {
        challenge: challenge as TeamChallengeRow,
        members: mem.map((m) => ({
          ...m,
          profile: profMap[m.user_id] ?? null,
          sealCount: counts[m.user_id] ?? 0,
        })),
        invites: (invites ?? []) as TeamInviteRow[],
        posts: (posts ?? []) as { id: string; user_id: string; created_at: string }[],
      };
    },
    enabled: !!challengeId,
  });
  useEffect(() => {
    if (!challengeId) return;
    const ch = supabase
      .channel(`team-detail-${challengeId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sealed_posts", filter: `challenge_id=eq.${challengeId}` }, () => {
        qc.invalidateQueries({ queryKey: ["team-detail", challengeId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "team_members", filter: `challenge_id=eq.${challengeId}` }, () => {
        qc.invalidateQueries({ queryKey: ["team-detail", challengeId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "team_invites", filter: `challenge_id=eq.${challengeId}` }, () => {
        qc.invalidateQueries({ queryKey: ["team-detail", challengeId] });
      })
      // A teammate's locked seal isn't broadcast to us; the alert about it is.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => {
        qc.invalidateQueries({ queryKey: ["team-detail", challengeId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc, challengeId]);
  return q;
}

export function useCreateChallenge() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async (input: {
      title: string;
      description?: string;
      category: string;
      deadline: string;
      inviteeIds: string[];
    }) => {
      if (!user) throw new Error("not signed in");
      const { data: ch, error } = await supabase
        .from("team_challenges")
        .insert({
          owner_id: user.id,
          title: input.title,
          description: input.description || null,
          category: input.category,
          deadline: input.deadline,
        })
        .select()
        .single();
      if (error) throw error;
      const cid = (ch as TeamChallengeRow).id;
      if (input.inviteeIds.length > 0) {
        const rows = input.inviteeIds.map((rid) => ({
          challenge_id: cid,
          sender_id: user.id,
          receiver_id: rid,
          status: "pending" as const,
        }));
        const { error: iErr } = await supabase.from("team_invites").insert(rows);
        if (iErr) throw iErr;
      }
      return ch as TeamChallengeRow;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team-challenges", user?.id] });
    },
  });
}

export function useRespondTeamInvite() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      const { error } = await supabase
        .from("team_invites")
        .update({
          status: accept ? "accepted" : "declined",
          responded_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team-invites", user?.id] });
      qc.invalidateQueries({ queryKey: ["team-challenges", user?.id] });
    },
  });
}

export function useInviteToTeam() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async ({ challengeId, userIds }: { challengeId: string; userIds: string[] }) => {
      if (!user) throw new Error("not signed in");
      if (userIds.length === 0) return;
      const rows = userIds.map((rid) => ({
        challenge_id: challengeId,
        sender_id: user.id,
        receiver_id: rid,
        status: "pending" as const,
      }));
      const { error } = await supabase.from("team_invites").insert(rows);
      if (error && !error.message.includes("duplicate")) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["team-detail", vars.challengeId] });
    },
  });
}

export function useDeleteChallenge() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (challengeId: string) => {
      const { error } = await supabase.from("team_challenges").delete().eq("id", challengeId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team-challenges", user?.id] });
    },
  });
}
