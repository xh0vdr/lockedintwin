
-- 1. Revoke EXECUTE on SECURITY DEFINER helpers from anon/PUBLIC
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_admin_user_ids() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.use_streak_freeze() FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_user_ids() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.use_streak_freeze() TO authenticated, service_role;

-- 2. Drop broad listing/read policies on storage.objects for public buckets.
-- Public buckets still serve files via the public CDN URL; these policies only
-- enabled bucket-wide listing through the Storage API, which is unintended.
DROP POLICY IF EXISTS "Authenticated can list avatars" ON storage.objects;
DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Daily posts images public read" ON storage.objects;

-- 3. Tighten messages Realtime: remove broad "any authenticated" SELECT.
-- The remaining "View own conversations" policy already scopes both PostgREST
-- reads and Realtime postgres_changes to sender/receiver only.
DROP POLICY IF EXISTS "Authenticated can use realtime" ON public.messages;
