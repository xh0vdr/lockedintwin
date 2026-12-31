import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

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
  return useQuery({
    queryKey: ["goal-post-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("visible_seals")
        .select("goal_id")
        .not("goal_id", "is", null);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const r of data as { goal_id: string }[]) counts[r.goal_id] = (counts[r.goal_id] ?? 0) + 1;
      return counts;
    },
  });
}

export function useCreatePost() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async (input: {
      goalId?: string | null;
      challengeId?: string | null;
      contentType: "photo" | "text" | "voice" | "mixed";
      textContent?: string;
      caption?: string;
      files?: File[] | null;
      audio?: Blob | null;
      isHighlight?: boolean;
    }) => {
      if (!user) throw new Error("not signed in");
      if (!input.goalId && !input.challengeId) throw new Error("missing goal or challenge");
      const media_paths: string[] = [];
      if (input.files && input.files.length > 0) {
        const allowedImageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
        const allowedImageExts = ["jpg", "jpeg", "png", "gif", "webp"];
        const allowedVideoTypes = ["video/mp4", "video/webm", "video/quicktime", "video/ogg"];
        const allowedVideoExts = ["mp4", "webm", "mov", "ogv", "ogg", "m4v"];
        for (const f of input.files) {
          const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
          const isImage = allowedImageTypes.includes(f.type) || allowedImageExts.includes(ext);
          const isVideo = allowedVideoTypes.includes(f.type) || allowedVideoExts.includes(ext);
          if (!isImage && !isVideo) {
            throw new Error("Unsupported file type. Use an image (JPG/PNG/GIF/WebP) or video (MP4/WebM/MOV).");
          }
          const safeExt = ext === "jpeg" ? "jpg" : (ext || (isVideo ? "mp4" : "jpg"));
          const path = `${user.id}/${crypto.randomUUID()}.${safeExt}`;
          const { error: upErr } = await supabase.storage.from("sealed-media").upload(path, f, {
            contentType: f.type || (isVideo ? "video/mp4" : "image/jpeg"),
            upsert: false,
          });
          if (upErr) throw upErr;
          media_paths.push(path);
        }
      }
      let audio_path: string | null = null;
      if (input.audio && input.audio.size > 0) {
        const mime = input.audio.type || "audio/webm";
        const ext = mime.includes("mp4") ? "m4a" : mime.includes("mpeg") ? "mp3" : mime.includes("wav") ? "wav" : "webm";
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("sealed-media").upload(path, input.audio, {
          contentType: mime,
          upsert: false,
        });
        if (upErr) throw upErr;
        audio_path = path;
      }
      const { data, error } = await supabase.from("sealed_posts").insert({
        goal_id: input.goalId ?? null,
        challenge_id: input.challengeId ?? null,
        user_id: user.id,
        content_type: input.contentType,
        text_content: input.textContent || null,
        caption: input.caption || null,
        media_path: media_paths[0] ?? null,
        media_paths,
        audio_path,
        is_highlight: input.isHighlight ?? false,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed-posts"] });
      qc.invalidateQueries({ queryKey: ["goal-post-counts"] });
    },
  });
}

