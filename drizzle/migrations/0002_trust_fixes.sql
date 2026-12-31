-- 1. Reveal formats, enforced in the database --------------------------------
ALTER TABLE public.sealed_posts ADD COLUMN is_highlight boolean NOT NULL DEFAULT false;
ALTER TABLE public.goals ADD CONSTRAINT goals_format_check CHECK (format IN ('reel', 'final', 'highlights'));

CREATE FUNCTION public.is_seal_in_reveal(_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    JOIN public.goals g ON g.id = sp.goal_id
    WHERE sp.id = _post_id AND sp.challenge_id IS NULL AND g.deadline <= now()
      AND (
        g.format = 'reel'
        OR (g.format = 'highlights' AND sp.is_highlight)
        OR (g.format = 'final' AND NOT EXISTS (
          SELECT 1 FROM public.sealed_posts later
          WHERE later.goal_id = sp.goal_id AND (later.created_at, later.id) > (sp.created_at, sp.id)
        ))
      )
  ) OR EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    JOIN public.team_challenges tc ON tc.id = sp.challenge_id
    WHERE sp.id = _post_id AND tc.deadline <= now()
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_seal_in_reveal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_seal_in_reveal(uuid) TO authenticated, service_role;

DROP POLICY "Seal contents visible to owner, or circle after reveal" ON public.sealed_posts;
CREATE POLICY "Seal contents visible to owner, or circle once revealed" ON public.sealed_posts
FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR (
    (
      (challenge_id IS NULL AND user_id IN (SELECT public.my_friend_ids()))
      OR (challenge_id IS NOT NULL AND public.is_team_member(challenge_id, (SELECT auth.uid())))
    )
    AND public.is_seal_in_reveal(id)
  )
);

CREATE FUNCTION public.set_seal_highlight(_post_id uuid, _on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.sealed_posts sp SET is_highlight = _on
  FROM public.goals g
  WHERE sp.id = _post_id AND sp.user_id = auth.uid()
    AND g.id = sp.goal_id AND g.format = 'highlights';
  IF NOT FOUND THEN RAISE EXCEPTION 'This seal cannot be a highlight.'; END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.set_seal_highlight(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_seal_highlight(uuid, boolean) TO authenticated, service_role;

-- 2. Commitments are fixed once created --------------------------------------
-- Applies to admins too: moving a deadline would open seals early.
CREATE FUNCTION public.lock_commitment()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE editable text[] := ARRAY['pinned', 'status', 'buddy_id'];
BEGIN
  IF current_setting('role', true) IN ('authenticated', 'anon')
     AND (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'A commitment cannot be changed after it starts.';
  END IF;
  RETURN NEW;
END; $$;
CREATE FUNCTION public.start_commitment()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) IN ('authenticated', 'anon') THEN
    NEW.created_at := now();
    IF NEW.deadline <= now() THEN RAISE EXCEPTION 'The deadline must be in the future.'; END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.lock_commitment(), public.start_commitment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER trg_prevent_revealed_deadline_change ON public.goals;
DROP FUNCTION public.prevent_revealed_deadline_change();
CREATE TRIGGER goals_lock BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.lock_commitment();
CREATE TRIGGER goals_start BEFORE INSERT ON public.goals FOR EACH ROW EXECUTE FUNCTION public.start_commitment();
CREATE TRIGGER team_challenges_lock BEFORE UPDATE ON public.team_challenges FOR EACH ROW EXECUTE FUNCTION public.lock_commitment();
CREATE TRIGGER team_challenges_start BEFORE INSERT ON public.team_challenges FOR EACH ROW EXECUTE FUNCTION public.start_commitment();

DROP POLICY "Owners delete own challenges" ON public.team_challenges;
CREATE POLICY "Admins delete any challenge" ON public.team_challenges
FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- 3. Seals: server time, own uploaded files only -----------------------------
CREATE FUNCTION public.check_new_seal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p text;
BEGIN
  IF current_setting('role', true) NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  NEW.created_at := now();
  FOREACH p IN ARRAY array_remove(coalesce(NEW.media_paths, '{}') || ARRAY[NEW.media_path, NEW.audio_path], NULL) LOOP
    IF split_part(p, '/', 1) <> NEW.user_id::text
       OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'sealed-media' AND o.name = p) THEN
      RAISE EXCEPTION 'An attached file is missing. Please add it again.';
    END IF;
  END LOOP;
  IF NEW.is_highlight AND NOT EXISTS (
    SELECT 1 FROM public.goals g WHERE g.id = NEW.goal_id AND g.format = 'highlights'
  ) THEN
    NEW.is_highlight := false;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.check_new_seal() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sealed_posts_check BEFORE INSERT ON public.sealed_posts FOR EACH ROW EXECUTE FUNCTION public.check_new_seal();

-- A seal belongs to one goal or one challenge; both at once got past the goal's deadline.
DROP POLICY "Users insert own posts on own goals or team challenges" ON public.sealed_posts;
CREATE POLICY "Users seal to own open goals or team challenges" ON public.sealed_posts
FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id AND (
    (challenge_id IS NULL AND EXISTS (
      SELECT 1 FROM public.goals g WHERE g.id = sealed_posts.goal_id AND g.user_id = auth.uid() AND g.deadline > now()))
    OR (goal_id IS NULL AND EXISTS (
      SELECT 1 FROM public.team_challenges tc WHERE tc.id = sealed_posts.challenge_id AND tc.deadline > now()
        AND public.is_team_member(tc.id, auth.uid())))
  )
);
DROP POLICY "Users delete own unrevealed posts" ON public.sealed_posts;
CREATE POLICY "Users delete own unrevealed posts" ON public.sealed_posts
FOR DELETE TO authenticated USING (
  auth.uid() = user_id AND NOT public.is_goal_revealed(goal_id) AND NOT public.is_challenge_revealed(challenge_id)
);

DROP POLICY "Users update own sealed media" ON storage.objects;
DROP POLICY "Users delete own sealed media" ON storage.objects;
CREATE POLICY "Users delete own unattached sealed media" ON storage.objects
FOR DELETE TO authenticated USING (
  bucket_id = 'sealed-media' AND (auth.uid())::text = (storage.foldername(name))[1]
  AND NOT EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    WHERE sp.media_path = objects.name OR objects.name = ANY (sp.media_paths) OR sp.audio_path = objects.name
  )
);

-- 4. Admins: remove seals without reading them -------------------------------
CREATE FUNCTION public.admin_delete_seal(_post_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Admins only.'; END IF;
  DELETE FROM public.sealed_posts WHERE id = _post_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_delete_seal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_seal(uuid) TO authenticated, service_role;

DROP POLICY "Admins read deletion log" ON public.deletion_log;
CREATE POLICY "Admins read deletion log except seals" ON public.deletion_log
FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role) AND table_name <> 'sealed_posts');

CREATE FUNCTION public.admin_deletion_log(_table text DEFAULT NULL)
RETURNS TABLE(id uuid, table_name text, row_id uuid, row_user_id uuid, row_data jsonb, deleted_by uuid, deleted_by_is_admin boolean, deleted_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT l.id, l.table_name, l.row_id, l.row_user_id,
    CASE WHEN l.table_name = 'sealed_posts'
      THEN l.row_data - ARRAY['text_content', 'caption', 'media_path', 'media_paths', 'audio_path']
      ELSE l.row_data END,
    l.deleted_by, l.deleted_by_is_admin, l.deleted_at
  FROM public.deletion_log l
  WHERE public.has_role((SELECT auth.uid()), 'admin'::app_role) AND (_table IS NULL OR l.table_name = _table)
  ORDER BY l.deleted_at DESC
  LIMIT 200;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_deletion_log(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_deletion_log(text) TO authenticated, service_role;

DROP TRIGGER auto_grant_admin_on_profile ON public.profiles;
DROP FUNCTION public.auto_grant_admin();

-- 5. Streaks and freezes -----------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN lost_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN streak_lost_at timestamptz;

-- Profiles are created at sign-up by handle_new_user().
DROP POLICY "Users insert own profile" ON public.profiles;

CREATE OR REPLACE FUNCTION public.protect_profile_metrics()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) IN ('authenticated', 'anon')
     AND coalesce(current_setting('app.bypass_metrics_guard', true), '') <> 'on'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.vault_score := OLD.vault_score;
    NEW.streak := OLD.streak;
    NEW.last_seal_date := OLD.last_seal_date;
    NEW.lost_streak := OLD.lost_streak;
    NEW.streak_lost_at := OLD.streak_lost_at;
    NEW.streak_freeze_used_at := OLD.streak_freeze_used_at;
    NEW.bonus_freezes := OLD.bonus_freezes;
    NEW.last_reminded_at := OLD.last_reminded_at;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.reset_inactive_streaks()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE affected integer;
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);
  UPDATE public.profiles
  SET lost_streak = streak, streak_lost_at = now(), streak = 0
  WHERE streak > 0
    AND (last_seal_date IS NULL OR last_seal_date < (now() AT TIME ZONE 'utc')::date - 1);
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END; $$;

CREATE OR REPLACE FUNCTION public.on_sealed_post_update_metrics()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  today date := (now() AT TIME ZONE 'utc')::date;
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);
  UPDATE public.profiles SET
    vault_score = vault_score + 1,
    -- A gap ends the streak; remember it so a freeze can bring it back.
    lost_streak = CASE WHEN streak > 0 AND last_seal_date < today - 1 THEN streak ELSE lost_streak END,
    streak_lost_at = CASE WHEN streak > 0 AND last_seal_date < today - 1 THEN now() ELSE streak_lost_at END,
    streak = CASE
      WHEN last_seal_date = today THEN greatest(streak, 1)
      WHEN last_seal_date = today - 1 THEN streak + 1
      ELSE 1 END,
    last_seal_date = today
  WHERE id = NEW.user_id;
  RETURN NEW;
END; $$;

-- Adds no seals: it brings back the lost count and leaves the rest of today to continue it.
CREATE OR REPLACE FUNCTION public.use_streak_freeze()
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  p public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO p FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p.lost_streak = 0 OR p.streak_lost_at IS NULL OR p.streak_lost_at < now() - interval '7 days' THEN
    RAISE EXCEPTION 'There is no lost streak to bring back.';
  END IF;
  IF p.bonus_freezes = 0 AND p.streak_freeze_used_at > now() - interval '7 days' THEN
    RAISE EXCEPTION 'You already used this week''s freeze.';
  END IF;
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);
  UPDATE public.profiles SET
    streak = p.streak + p.lost_streak,
    lost_streak = 0,
    streak_lost_at = NULL,
    last_seal_date = greatest(p.last_seal_date, (now() AT TIME ZONE 'utc')::date - 1),
    bonus_freezes = CASE WHEN p.bonus_freezes > 0 THEN p.bonus_freezes - 1 ELSE 0 END,
    streak_freeze_used_at = CASE WHEN p.bonus_freezes > 0 THEN p.streak_freeze_used_at ELSE now() END
  WHERE id = p.id;
  RETURN now();
END; $$;

-- 6. Messages: the receiver may only mark as read ----------------------------
REVOKE UPDATE ON public.messages FROM anon, authenticated;
GRANT UPDATE (read_at) ON public.messages TO authenticated;

-- 7. Daily photos open with their post, for signed links ---------------------
CREATE POLICY "Daily photos readable with their post" ON storage.objects
FOR SELECT TO authenticated USING (
  bucket_id = 'daily-posts' AND EXISTS (
    SELECT 1 FROM public.daily_posts dp
    WHERE objects.name = ANY (dp.image_paths) AND dp.user_id::text = (storage.foldername(objects.name))[1]
  )
);

-- 8. Alerts: a one-time ticket per alert proves the call came from here ------
CREATE TABLE public.push_queue (
  notification_id uuid PRIMARY KEY REFERENCES public.notifications(id) ON DELETE CASCADE,
  ticket uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.push_queue FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.push_queue TO service_role;
ALTER TABLE public.push_queue ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.push_queue IS 'Server only: no access policies on purpose.';

CREATE OR REPLACE FUNCTION public.on_notification_send_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE t uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.push_subscriptions WHERE user_id = NEW.user_id) THEN RETURN NEW; END IF;
  DELETE FROM public.push_queue WHERE created_at < now() - interval '1 day';
  INSERT INTO public.push_queue (notification_id) VALUES (NEW.id) RETURNING ticket INTO t;
  PERFORM net.http_post(
    url := 'https://project--5ee1c64b-ad3c-46a5-9a1c-4dd9a0d59009.lovable.app/api/public/hooks/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('notification_id', NEW.id, 'ticket', t)
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- An alert that cannot be sent must not undo the seal that caused it.
  RAISE WARNING 'push alert not queued: %', SQLERRM;
  RETURN NEW;
END; $$;