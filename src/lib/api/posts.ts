import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useServerFn } from "@tanstack/react-start";
import { finalizeSeal } from "@/lib/seal-finalize.functions";
import { validateMedia } from "@/lib/domain/media";

export type PostRow = {
  id: string;
  goal_id: string;
  user_id: string;
  content_type: string;
  created_at: string;
};

export type ReactionCounts = { lock: number; fire: number; eyes: number };

export function useFeedPosts() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["feed-posts"],
    queryFn: async () => {
      // Metadata only: a friend's seal contents aren't readable before the reveal.
      const { data, error } = await supabase
        .rpc("visible_seals")
        .select("id, goal_id, user_id, content_type, created_at")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data as PostRow[];
    },
  });
  useEffect(() => {
    const ch = supabase.channel(`posts-rt-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sealed_posts" }, () => {
        qc.invalidateQueries({ queryKey: ["feed-posts"] });
        qc.invalidateQueries({ queryKey: ["goal-post-counts"] });
      })
      // A friend's locked seal isn't broadcast to us; the alert about it is.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => {
        qc.invalidateQueries({ queryKey: ["feed-posts"] });
        qc.invalidateQueries({ queryKey: ["goal-post-counts"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return q;
}

export function usePostReactions(postIds: string[]) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const key = ["reactions", [...postIds].sort()];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (postIds.length === 0) return { counts: {} as Record<string, ReactionCounts>, mine: {} as Record<string, Set<string>> };
      const { data, error } = await supabase
        .from("hype_reactions")
        .select("post_id, user_id, reaction")
        .in("post_id", postIds);
      if (error) throw error;
      const counts: Record<string, ReactionCounts> = {};
      const mine: Record<string, Set<string>> = {};
      for (const id of postIds) { counts[id] = { lock: 0, fire: 0, eyes: 0 }; mine[id] = new Set(); }
      for (const r of data as { post_id: string; user_id: string; reaction: string }[]) {
        const c = counts[r.post_id]; if (c && r.reaction in c) (c as any)[r.reaction]++;
        if (user && r.user_id === user.id) mine[r.post_id].add(r.reaction);
      }
      return { counts, mine };
    },
    enabled: postIds.length > 0,
  });
  useEffect(() => {
    if (postIds.length === 0) return;
    const ch = supabase.channel(`hype-rt-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hype_reactions" }, () => {
        qc.invalidateQueries({ queryKey: ["reactions"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc, postIds.length]);
  return q;
}

export function useToggleReaction() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ postId, reaction, on }: { postId: string; reaction: "lock" | "fire" | "eyes"; on: boolean }) => {
      if (!user) throw new Error("not signed in");
      if (on) {
        const { error } = await supabase.from("hype_reactions").insert({ post_id: postId, user_id: user.id, reaction });
        if (error && !error.message.includes("duplicate")) throw error;
      } else {
        const { error } = await supabase.from("hype_reactions")
          .delete()
          .eq("post_id", postId).eq("user_id", user.id).eq("reaction", reaction);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["reactions"] }); },
  });
}

export function useGoalPostCounts() {
  return useQuery({ queryKey: ["goal-post-counts"], queryFn: async () => {
    const { data, error } = await supabase.rpc("goal_post_counts"); if (error) throw error;
    return Object.fromEntries(data.map(r => [r.goal_id, Number(r.seals)]));
  }});
}
export function useGoalLatestSeals() {
  return useQuery({ queryKey: ["goal-post-latest"], queryFn: async () => {
    const { data, error } = await supabase.rpc("goal_post_counts"); if (error) throw error;
    return Object.fromEntries(data.map(r => [r.goal_id, r.last_seal]));
  }});
}
export function useCreatePost() {
  const qc = useQueryClient(); const { user } = useAuth(); const finalize = useServerFn(finalizeSeal);
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async (input: {
    requestId: string; goalId?: string; challengeId?: string; textContent?: string; caption?: string;
    files?: File[]; audio?: Blob | null; isHighlight?: boolean;
    onProgress?: (phase: string, completed: number, total: number) => void;
  }) => {
    if (!user) throw new Error("Please sign in again.");
    const paths: string[] = []; let audioPath: string | null = null;
    const uploads = [...(input.files ?? []), ...(input.audio ? [input.audio] : [])];
    const total = uploads.length;
    input.onProgress?.("Preparing", 0, total);
    for (let i = 0; i < total; i++) await validateMedia(uploads[i], i >= (input.files?.length ?? 0));
    try {
      for (let i = 0; i < total; i++) {
        const f = uploads[i]; const voice = i >= (input.files?.length ?? 0);
        const types: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' };
        const ext = types[f.type.split(';')[0]] ?? (voice ? 'webm' : f instanceof File ? (f.name.split('.').pop()?.toLowerCase() ?? 'bin') : 'bin');
        const path = `${user.id}/${input.requestId}-${voice ? 'voice' : i}.${ext}`;
        input.onProgress?.("Uploading", i, total);
        const { error } = await supabase.storage.from("sealed-media").upload(path, f, { contentType: f.type, upsert: false });
        if (error && !/already exists|duplicate/i.test(error.message)) throw error;
        if (voice) audioPath = path; else paths.push(path);
      }
      input.onProgress?.("Finalizing", total, total);
      return await finalize({ data: { requestId: input.requestId, goalId: input.goalId ?? null, challengeId: input.challengeId ?? null,
        text: input.textContent ?? '', caption: input.caption ?? '', paths, audioPath, highlight: input.isHighlight ?? false } });
    } catch (error) {
      // Attached files cannot be deleted by this call; on a lost response, retry uses the same receipt id.
      const unclaimed = [...paths, ...(audioPath ? [audioPath] : [])];
      if (unclaimed.length) await supabase.storage.from("sealed-media").remove(unclaimed).catch(() => {});
      throw error;
    }
  }, onSuccess: () => {
    for (const key of ["feed-posts", "goal-post-counts", "goal-post-latest", "my-receipts", "commitment-receipts", "team-detail", "challenge-reveal", "my-profile", "vault-summary", "reveal"]) qc.invalidateQueries({ queryKey: [key] });
  }});
}
