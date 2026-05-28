
-- 1. Notifications: remove client-side INSERT (only service role / triggers should create notifications)
DROP POLICY IF EXISTS "Users insert own notifications" ON public.notifications;

-- 2. sealed_posts: tighten SELECT so unrevealed content is only visible to owner & buddy
DROP POLICY IF EXISTS "Posts metadata viewable by authenticated" ON public.sealed_posts;

CREATE POLICY "Sealed posts viewable by owner, buddy, or after reveal"
ON public.sealed_posts
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR auth.uid() = (SELECT buddy_id FROM public.goals WHERE id = sealed_posts.goal_id)
  OR public.is_goal_revealed(goal_id)
);

-- Public feed view: metadata-only columns, bypasses base RLS via definer view.
-- This lets the social feed list every post by metadata without exposing
-- caption / text_content / media_path before reveal.
CREATE OR REPLACE VIEW public.sealed_posts_feed
WITH (security_invoker = off) AS
SELECT id, goal_id, user_id, content_type, created_at
FROM public.sealed_posts;

GRANT SELECT ON public.sealed_posts_feed TO authenticated;

-- 3. Storage: only allow reading sealed media after the goal has been revealed
DROP POLICY IF EXISTS "Users view own sealed media" ON storage.objects;

CREATE POLICY "Sealed media readable after reveal"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'sealed-media'
  AND EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    WHERE sp.media_path = storage.objects.name
      AND public.is_goal_revealed(sp.goal_id)
  )
);

-- 4. Realtime: lock down realtime.messages (broadcast/presence) to authenticated
--    users only. Postgres-changes subscriptions remain governed by source-table RLS.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can use realtime" ON realtime.messages;
CREATE POLICY "Authenticated can use realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);
