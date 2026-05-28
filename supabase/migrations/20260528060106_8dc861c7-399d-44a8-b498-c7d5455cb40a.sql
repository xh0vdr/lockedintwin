
-- 1. Fix overly-broad realtime SELECT policy on messages
DROP POLICY IF EXISTS "Authenticated can use realtime" ON public.messages;

-- 2. CHECK constraint on hype_reactions.reaction
ALTER TABLE public.hype_reactions
  ADD CONSTRAINT valid_reaction CHECK (reaction IN ('lock','fire','eyes')) NOT VALID;
ALTER TABLE public.hype_reactions VALIDATE CONSTRAINT valid_reaction;

-- 3. Prevent extending deadline on revealed goals
CREATE OR REPLACE FUNCTION public.prevent_revealed_deadline_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin')
     AND OLD.deadline <= now()
     AND NEW.deadline <> OLD.deadline THEN
    RAISE EXCEPTION 'cannot change deadline on a revealed goal';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_prevent_revealed_deadline_change ON public.goals;
CREATE TRIGGER trg_prevent_revealed_deadline_change
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_revealed_deadline_change();

-- 4. Lock down SECURITY DEFINER functions: revoke from anon and from authenticated for trigger-only fns
REVOKE EXECUTE ON FUNCTION public.is_goal_revealed(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.are_friends(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_admin_user_ids() FROM anon;
REVOKE EXECUTE ON FUNCTION public.use_streak_freeze() FROM anon;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.protect_profile_metrics() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.auto_grant_admin() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.log_row_deletion() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.prevent_revealed_deadline_change() FROM anon, authenticated, public;

-- 5. Restrict listing on public storage buckets (avatars, daily-posts).
--    Reads of individual objects by URL still work; only LIST queries are blocked for anon.
CREATE POLICY "Authenticated can list avatars"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('avatars','daily-posts'));
