
-- Storage: SELECT policies for public buckets so authenticated users can't enumerate other users' folders via storage API
CREATE POLICY "Users read own avatar objects"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users read own daily post objects"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'daily-posts' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- Storage: UPDATE policy for sealed-media (owner-only)
CREATE POLICY "Users update own sealed media"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'sealed-media' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'sealed-media' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- Revoke anon EXECUTE on SECURITY DEFINER helpers that don't need anonymous access
REVOKE EXECUTE ON FUNCTION public.is_challenge_revealed(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_team_invitee(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_goal_revealed(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.are_friends(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_admin_user_ids() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.use_streak_freeze() FROM anon, public;

GRANT EXECUTE ON FUNCTION public.is_challenge_revealed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_team_invitee(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_goal_revealed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.are_friends(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_user_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION public.use_streak_freeze() TO authenticated;
