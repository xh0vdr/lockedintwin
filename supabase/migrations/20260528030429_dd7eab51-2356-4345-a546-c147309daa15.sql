
-- Drop the security-definer view (replaced by column-level grants).
DROP VIEW IF EXISTS public.sealed_posts_feed;

-- Restore broad row visibility on sealed_posts so the feed can list metadata,
-- but lock down which columns regular users can read.
DROP POLICY IF EXISTS "Sealed posts viewable by owner, buddy, or after reveal" ON public.sealed_posts;

CREATE POLICY "Sealed posts row visible to authenticated"
ON public.sealed_posts
FOR SELECT
TO authenticated
USING (true);

-- Strip authenticated/anon access to the sensitive content columns.
-- Only service_role (used by trusted server functions) can read them.
REVOKE SELECT (caption, text_content, media_path) ON public.sealed_posts FROM authenticated;
REVOKE SELECT (caption, text_content, media_path) ON public.sealed_posts FROM anon;

-- Re-grant the safe metadata columns explicitly to keep things crystal clear.
GRANT SELECT (id, goal_id, user_id, content_type, created_at) ON public.sealed_posts TO authenticated;
