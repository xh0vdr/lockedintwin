import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type DailyPostRow = {
  id: string;
  user_id: string;
  caption: string | null;
  image_paths: string[];
  created_at: string;
  post_date: string;
};

export function useDailyFeed() {
  return useQuery({
    queryKey: ["daily-feed"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as DailyPostRow[];
    },
  });
}

export function useMyDailyToday() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["daily-today", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("daily_posts")
        .select("*")
        .eq("user_id", user.id)
        .eq("post_date", today)
        .maybeSingle();
      if (error) throw error;
      return data as DailyPostRow | null;
    },
    enabled: !!user,
  });
}

const LINK_SECONDS = 60 * 60;

/** Private links for the photos of posts the signed-in person may see, by path. */
export function useDailyImageUrls(paths: string[]) {
  const sorted = [...paths].sort();
  return useQuery({
    queryKey: ["daily-images", sorted],
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("daily-posts")
        .createSignedUrls(sorted, LINK_SECONDS);
      if (error) throw error;
      return Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
    },
    enabled: sorted.length > 0,
    // Renew before the links expire.
    staleTime: (LINK_SECONDS - 600) * 1000,
    refetchInterval: (LINK_SECONDS - 600) * 1000,
    placeholderData: (previous) => previous,
  });
}

export function useCreateDailyPost() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    // The screen shows this error itself.
    meta: { showsOwnError: true },
    mutationFn: async ({ files, caption }: { files: File[]; caption: string }) => {
      if (!user) throw new Error("Not signed in");
      if (files.length < 1 || files.length > 2) throw new Error("Pick 1 or 2 photos");
      const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
      const allowedExts = ["jpg", "jpeg", "png", "gif", "webp"];
      const paths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = (f.name.split(".").pop() || "").toLowerCase();
        if (!allowedTypes.includes(f.type) || !allowedExts.includes(ext)) {
          throw new Error("Unsupported file type. Use JPEG, PNG, GIF, or WebP.");
        }
        const safeExt = ext === "jpeg" ? "jpg" : ext;
        const path = `${user.id}/${Date.now()}-${i}.${safeExt}`;
        const { error: upErr } = await supabase.storage
          .from("daily-posts")
          .upload(path, f, { contentType: f.type, upsert: false });
        if (upErr) throw upErr;
        paths.push(path);
      }
      const { error } = await supabase.from("daily_posts").insert({
        user_id: user.id,
        caption: caption.trim() || null,
        image_paths: paths,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["daily-feed"] });
      qc.invalidateQueries({ queryKey: ["daily-today"] });
    },
  });
}

export function useDeleteDailyPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (post: DailyPostRow) => {
      await supabase.storage.from("daily-posts").remove(post.image_paths);
      const { error } = await supabase.from("daily_posts").delete().eq("id", post.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["daily-feed"] });
      qc.invalidateQueries({ queryKey: ["daily-today"] });
    },
  });
}

export type DailyCommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
};

export function useDailyComments(postId: string) {
  return useQuery({
    queryKey: ["daily-comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as DailyCommentRow[];
    },
  });
}

export function useAddDailyComment(postId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (body: string) => {
      const text = body.trim();
      if (!user) throw new Error("Not signed in");
      if (!text) throw new Error("Empty");
      const { error } = await supabase
        .from("daily_comments")
        .insert({ post_id: postId, user_id: user.id, body: text });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily-comments", postId] }),
  });
}

export function useDeleteDailyComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("daily_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily-comments", postId] }),
  });
}
