import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { MAX_FILE_BYTES, mediaSignature } from '@/lib/domain/media';
const input = z.object({ requestId: z.string().uuid(), goalId: z.string().uuid().nullable(), challengeId: z.string().uuid().nullable(),
  text: z.string().max(10000), caption: z.string().max(2000), paths: z.array(z.string().max(300)).max(10), audioPath: z.string().max(300).nullable(), highlight: z.boolean() });
export const finalizeSeal = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input)
.handler(async ({ data, context }) => {
  const { supabase, userId } = context;
  const existing = async () => {
    const r = await supabase.from('sealed_posts').select('id,created_at,goal_id,challenge_id,client_request_id').eq('user_id', userId).eq('client_request_id', data.requestId).maybeSingle();
    if (r.error) throw new Error('Your receipt could not be confirmed. Try again.'); return r.data;
  };
  const old = await existing(); if (old) return old;
  if (!!data.goalId === !!data.challengeId) throw new Error('Choose one commitment.');
  if (!data.text.trim() && !data.paths.length && !data.audioPath) throw new Error('Add text, a photo, video or voice note.');
  const paths = [...data.paths, ...(data.audioPath ? [data.audioPath] : [])];
  if (paths.some(p => !p.startsWith(`${userId}/${data.requestId}-`) || p.includes('..'))) throw new Error('Please reattach these files.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  // Only files uploaded to the caller's current request. Check their bytes, not just a claimed MIME type.
  for (const p of paths) {
    const { data: signed, error } = await supabaseAdmin.storage.from('sealed-media').createSignedUrl(p, 60);
    if (error || !signed) throw new Error('An attachment is missing. Add it again.');
    const response = await fetch(signed.signedUrl, { headers: { Range: 'bytes=0-63' } });
    const bytesTotal = Number(response.headers.get('content-range')?.split('/').at(-1) ?? response.headers.get('content-length') ?? 0);
    if (!response.ok || bytesTotal > MAX_FILE_BYTES) { await response.body?.cancel(); throw new Error('The attachment is unavailable or exceeds 50 MB.'); }
    const reader = response.body?.getReader(); if (!reader) throw new Error('The attachment could not be checked.');
    const { value } = await reader.read(); await reader.cancel();
    const signature = mediaSignature(value?.slice(0, 64) ?? new Uint8Array());
    if (!signature || (p === data.audioPath && signature === 'image')) throw new Error('That attachment is not a supported media file.');
  }
  const content_type = data.paths.length ? (data.text.trim() || data.audioPath ? 'mixed' : 'photo') : (data.audioPath && data.text.trim() ? 'mixed' : data.audioPath ? 'voice' : 'text');
  const { data: row, error } = await supabase.from('sealed_posts').insert({ id: data.requestId, client_request_id: data.requestId, user_id: userId,
    goal_id: data.goalId, challenge_id: data.challengeId, content_type, text_content: data.text.trim() || null, caption: data.caption.trim() || null,
    media_paths: data.paths, media_path: data.paths[0] ?? null, audio_path: data.audioPath, is_highlight: data.highlight }).select('id,created_at,goal_id,challenge_id,client_request_id').single();
  if (error) { if (error.code === '23505') { const confirmed = await existing(); if (confirmed) return confirmed; }
    throw new Error(error.code === '42501' ? 'This commitment is not open for your seal. Check the deadline and your membership.' : 'Your seal was not accepted. Try again without changing it.'); }
  return row;
});
