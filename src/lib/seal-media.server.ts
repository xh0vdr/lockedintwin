import { supabaseAdmin } from "@/integrations/supabase/client.server";

const HOUR = 60 * 60;

/** Signs a seal's files. Only call it for a row the caller was allowed to read. */
export async function signSealMedia(seal: {
  media_path: string | null;
  media_paths: string[] | null;
  audio_path: string | null;
}): Promise<{ mediaUrl: string | null; mediaUrls: string[]; audioUrl: string | null }> {
  const media = seal.media_paths?.length ? seal.media_paths : seal.media_path ? [seal.media_path] : [];
  const paths = seal.audio_path ? [...media, seal.audio_path] : media;
  if (paths.length === 0) return { mediaUrl: null, mediaUrls: [], audioUrl: null };
  const { data } = await supabaseAdmin.storage.from("sealed-media").createSignedUrls(paths, HOUR);
  const urlByPath = new Map((data ?? []).map((s) => [s.path, s.signedUrl]));
  const mediaUrls = media.map((p) => urlByPath.get(p)).filter((u): u is string => !!u);
  return {
    mediaUrl: mediaUrls[0] ?? null,
    mediaUrls,
    audioUrl: (seal.audio_path && urlByPath.get(seal.audio_path)) || null,
  };
}
