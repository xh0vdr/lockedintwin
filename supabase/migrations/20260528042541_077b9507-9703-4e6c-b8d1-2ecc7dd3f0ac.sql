
CREATE TABLE IF NOT EXISTS public.deletion_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  row_id uuid,
  row_user_id uuid,
  row_data jsonb NOT NULL,
  deleted_by uuid,
  deleted_by_is_admin boolean NOT NULL DEFAULT false,
  deleted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS deletion_log_table_idx ON public.deletion_log (table_name, deleted_at DESC);
CREATE INDEX IF NOT EXISTS deletion_log_user_idx ON public.deletion_log (row_user_id);

GRANT SELECT ON public.deletion_log TO authenticated;
GRANT ALL ON public.deletion_log TO service_role;

ALTER TABLE public.deletion_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read deletion log"
  ON public.deletion_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Generic trigger function: writes the OLD row into deletion_log
CREATE OR REPLACE FUNCTION public.log_row_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  is_admin boolean := false;
  row_uid uuid := NULL;
  rid uuid := NULL;
BEGIN
  BEGIN
    row_uid := (to_jsonb(OLD) ->> 'user_id')::uuid;
  EXCEPTION WHEN OTHERS THEN
    row_uid := NULL;
  END;
  IF row_uid IS NULL THEN
    BEGIN
      row_uid := (to_jsonb(OLD) ->> 'id')::uuid;
    EXCEPTION WHEN OTHERS THEN
      row_uid := NULL;
    END;
  END IF;
  BEGIN
    rid := (to_jsonb(OLD) ->> 'id')::uuid;
  EXCEPTION WHEN OTHERS THEN
    rid := NULL;
  END;
  IF uid IS NOT NULL THEN
    is_admin := public.has_role(uid, 'admin'::app_role);
  END IF;
  INSERT INTO public.deletion_log
    (table_name, row_id, row_user_id, row_data, deleted_by, deleted_by_is_admin)
  VALUES
    (TG_TABLE_NAME, rid, row_uid, to_jsonb(OLD), uid, is_admin);
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS log_delete_goals ON public.goals;
CREATE TRIGGER log_delete_goals
  AFTER DELETE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

DROP TRIGGER IF EXISTS log_delete_sealed_posts ON public.sealed_posts;
CREATE TRIGGER log_delete_sealed_posts
  AFTER DELETE ON public.sealed_posts
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

DROP TRIGGER IF EXISTS log_delete_friend_requests ON public.friend_requests;
CREATE TRIGGER log_delete_friend_requests
  AFTER DELETE ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

DROP TRIGGER IF EXISTS log_delete_hype_reactions ON public.hype_reactions;
CREATE TRIGGER log_delete_hype_reactions
  AFTER DELETE ON public.hype_reactions
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

DROP TRIGGER IF EXISTS log_delete_reveal_comments ON public.reveal_comments;
CREATE TRIGGER log_delete_reveal_comments
  AFTER DELETE ON public.reveal_comments
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

DROP TRIGGER IF EXISTS log_delete_profiles ON public.profiles;
CREATE TRIGGER log_delete_profiles
  AFTER DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();
