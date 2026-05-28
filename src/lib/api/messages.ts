import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type MessageRow = {
  id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

/** All messages between current user and friend, oldest first. */
export function useChat(friendId: string | undefined) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["chat", user?.id, friendId],
    queryFn: async () => {
      if (!user || !friendId) return [] as MessageRow[];
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`,
        )
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data as MessageRow[];
    },
    enabled: !!user && !!friendId,
  });

  useEffect(() => {
    if (!user || !friendId) return;
    const ch = supabase
      .channel(`chat-${user.id}-${friendId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => {
          qc.invalidateQueries({ queryKey: ["chat", user.id, friendId] });
          qc.invalidateQueries({ queryKey: ["messages-overview", user.id] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc, user, friendId]);

  return q;
}

export function useSendMessage(friendId: string | undefined) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const text = body.trim();
      if (!user || !friendId) throw new Error("not signed in");
      if (text.length === 0) return;
      const { error } = await supabase
        .from("messages")
        .insert({ sender_id: user.id, receiver_id: friendId, body: text });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["chat", user?.id, friendId] });
      qc.invalidateQueries({ queryKey: ["messages-overview", user?.id] });
    },
  });
}

export function useMarkRead(friendId: string | undefined) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user || !friendId) return;
      await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("receiver_id", user.id)
        .eq("sender_id", friendId)
        .is("read_at", null);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["messages-overview", user?.id] });
    },
  });
}

export type ConversationSummary = {
  friendId: string;
  last: MessageRow;
  unread: number;
};

/** Latest message + unread count per friend. */
export function useConversations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["messages-overview", user?.id],
    queryFn: async (): Promise<ConversationSummary[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      const rows = (data ?? []) as MessageRow[];
      const map = new Map<string, ConversationSummary>();
      for (const m of rows) {
        const friendId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        const existing = map.get(friendId);
        const isUnread = m.receiver_id === user.id && !m.read_at;
        if (!existing) {
          map.set(friendId, { friendId, last: m, unread: isUnread ? 1 : 0 });
        } else if (isUnread) {
          existing.unread += 1;
        }
      }
      return [...map.values()].sort(
        (a, b) => new Date(b.last.created_at).getTime() - new Date(a.last.created_at).getTime(),
      );
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`messages-overview-${user.id}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => qc.invalidateQueries({ queryKey: ["messages-overview", user.id] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc, user]);

  return q;
}
