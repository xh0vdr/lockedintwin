import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type DailyReactionRow = {
  id: string;
  post_id: string;
  user_id: string;
  reaction: string;
  created_at: string;
};

export const REACTION_EMOJI: Record<string, string> = {
  fire: "🔥",
  heart: "❤️",
  clap: "👏",
  eyes: "👀",
};

export function useDailyReactions(postId: string) {
  return useQuery({
    queryKey: ["daily-reactions", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_reactions")
        .select("*")
        .eq("post_id", postId);
      if (error) throw error;
      return (data ?? []) as DailyReactionRow[];
    },
  });
}

export function useToggleDailyReaction(postId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (reaction: string) => {
      if (!user) throw new Error("Not signed in");
      const { data: existing } = await supabase
        .from("daily_reactions")
        .select("id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .eq("reaction", reaction)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase.from("daily_reactions").delete().eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("daily_reactions")
          .insert({ post_id: postId, user_id: user.id, reaction });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily-reactions", postId] }),
  });
}
