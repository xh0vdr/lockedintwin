
-- Allow reading sealed media after team challenge reveal
CREATE OR REPLACE FUNCTION public.is_challenge_revealed(_cid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _cid IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.team_challenges WHERE id = _cid AND deadline <= now()
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_challenge_revealed(uuid) TO authenticated, anon;

-- Update storage policy: read either revealed goal posts OR revealed challenge posts
DROP POLICY IF EXISTS "Sealed media readable after reveal" ON storage.objects;
CREATE POLICY "Sealed media readable after reveal"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'sealed-media' AND EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    WHERE (sp.media_path = storage.objects.name
           OR storage.objects.name = ANY(sp.media_paths)
           OR sp.audio_path = storage.objects.name)
      AND (public.is_goal_revealed(sp.goal_id) OR public.is_challenge_revealed(sp.challenge_id))
  )
);
