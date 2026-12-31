CREATE TABLE public.drafts (
user_id uuid NOT NULL, kind text NOT NULL, body jsonb NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, kind), CHECK (octet_length(body::text) <= 20000));
REVOKE ALL ON public.drafts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.drafts TO authenticated;
GRANT ALL ON public.drafts TO service_role;
ALTER TABLE public.drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own drafts" ON public.drafts FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE FUNCTION public.my_vault_summary() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $$
SELECT jsonb_build_object(
'active', (SELECT count(*) FROM public.goals WHERE user_id = auth.uid() AND deadline > now() AND starts_at <= now()),
'scheduled', (SELECT count(*) FROM public.goals WHERE user_id = auth.uid() AND starts_at > now()),
'revealed', (SELECT count(*) FROM public.goals WHERE user_id = auth.uid() AND deadline <= now()),
'seals', (SELECT count(*) FROM public.sealed_posts WHERE user_id = auth.uid()),
'reflections', (SELECT count(*) FROM public.reflections WHERE user_id = auth.uid()),
'activity', (SELECT coalesce(jsonb_agg(day ORDER BY day), '[]') FROM (
SELECT DISTINCT (created_at AT TIME ZONE coalesce((SELECT timezone FROM public.user_settings WHERE user_id = auth.uid()), 'UTC'))::date AS day
FROM public.sealed_posts WHERE user_id = auth.uid() AND created_at > now() - interval '8 days') d)); $$;
REVOKE EXECUTE ON FUNCTION public.my_vault_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_vault_summary() TO authenticated, service_role;
CREATE FUNCTION public.goal_post_counts() RETURNS TABLE (goal_id uuid, seals bigint, last_seal timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public' AS $$
SELECT s.goal_id, count(*), max(s.created_at) FROM public.visible_seals() s WHERE s.goal_id IS NOT NULL GROUP BY s.goal_id; $$;
REVOKE EXECUTE ON FUNCTION public.goal_post_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.goal_post_counts() TO authenticated, service_role;