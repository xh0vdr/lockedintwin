import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { ProfileRow } from "./goals";

export type FriendRequestRow = {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  responded_at: string | null;
};

export function useFriendRequests() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["friend-requests", user?.id],
    queryFn: async () => {
      if (!user) return [] as FriendRequestRow[];
      const { data, error } = await supabase
        .from("friend_requests")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as FriendRequestRow[];
    },
    enabled: !!user,
  });
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`friends-rt-${user.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "friend_requests" },
        () => {
          qc.invalidateQueries({ queryKey: ["friend-requests", user.id] });
          qc.invalidateQueries({ queryKey: ["friend-ids", user.id] });
          qc.invalidateQueries({ queryKey: ["feed-posts"] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc, user]);
  return q;
}

/** UUIDs of accepted mutual friends (excluding self). */
export function useFriendIds() {
  const { user } = useAuth();
  const reqs = useFriendRequests();
  const ids = (reqs.data ?? [])
    .filter((r) => r.status === "accepted")
    .map((r) => (r.sender_id === user?.id ? r.receiver_id : r.sender_id));
  return { ...reqs, data: ids };
}

export function useSearchUsers(query: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user-search", query, user?.id],
    queryFn: async () => {
      const q = query.trim().toLowerCase();
      if (q.length < 2) return [] as ProfileRow[];
      const { data: adminIdsRaw } = await (supabase.rpc as any)("get_admin_user_ids");
      const adminIds = ((adminIdsRaw as unknown as string[]) ?? []);
      let req = supabase
        .from("profiles")
        .select("*")
        .ilike("username", `%${q}%`)
        .neq("id", user?.id ?? "00000000-0000-0000-0000-000000000000")
        .limit(20);
      if (adminIds.length > 0) {
        req = req.not("id", "in", `(${adminIds.join(",")})`);
      }
      const { data, error } = await req;
      if (error) throw error;
      return data as ProfileRow[];
    },
    enabled: query.trim().length >= 2 && !!user,
  });
}

export function useSendFriendRequest() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (receiverId: string) => {
      if (!user) throw new Error("not signed in");
      // If they already sent us one, accept it instead.
      const { data: incoming } = await supabase
        .from("friend_requests")
        .select("*")
        .eq("sender_id", receiverId)
        .eq("receiver_id", user.id)
        .maybeSingle();
      if (incoming && incoming.status === "pending") {
        const { error } = await supabase
          .from("friend_requests")
          .update({ status: "accepted", responded_at: new Date().toISOString() })
          .eq("id", incoming.id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase
        .from("friend_requests")
        .insert({ sender_id: user.id, receiver_id: receiverId, status: "pending" });
      if (error && !error.message.includes("duplicate")) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["friend-requests", user?.id] });
    },
  });
}

export function useRespondFriendRequest() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      const { error } = await supabase
        .from("friend_requests")
        .update({
          status: accept ? "accepted" : "declined",
          responded_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["friend-requests", user?.id] });
    },
  });
}

export function useRemoveFriend() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (otherId: string) => {
      if (!user) throw new Error("not signed in");
      const { error } = await supabase
        .from("friend_requests")
        .delete()
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${user.id})`
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["friend-requests", user?.id] });
    },
  });
}

/** Status of relationship with another user from current user's perspective. */
export type RelationStatus =
  | "none"
  | "friends"
  | "outgoing"
  | "incoming"
  | "declined";

export function useRelationStatus(otherId: string | undefined): RelationStatus {
  const { user } = useAuth();
  const reqs = useFriendRequests();
  if (!user || !otherId) return "none";
  const row = (reqs.data ?? []).find(
    (r) =>
      (r.sender_id === user.id && r.receiver_id === otherId) ||
      (r.sender_id === otherId && r.receiver_id === user.id)
  );
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  if (row.status === "declined") return "declined";
  return row.sender_id === user.id ? "outgoing" : "incoming";
}
