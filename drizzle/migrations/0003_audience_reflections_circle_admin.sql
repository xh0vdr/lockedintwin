-- 1. Settings kept private to each person --------------------------------------
CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY,
  timezone text NOT NULL DEFAULT 'UTC',
  muted_alerts text[] NOT NULL DEFAULT '{}',
  default_audience text NOT NULL DEFAULT 'me' CHECK (default_audience IN ('me', 'friends', 'selected')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.user_settings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own settings" ON public.user_settings FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Create own settings" ON public.user_settings FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Change own settings" ON public.user_settings FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- An unknown timezone would break sealing and the hourly streak job.
CREATE FUNCTION public.check_user_settings() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.timezone) THEN
    RAISE EXCEPTION 'That timezone is not recognised.';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END; $$;
CREATE TRIGGER user_settings_check BEFORE INSERT OR UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.check_user_settings();

CREATE FUNCTION public.local_today(_uid uuid) RETURNS date LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT (now() AT TIME ZONE coalesce((SELECT timezone FROM public.user_settings WHERE user_id = _uid), 'UTC'))::date;
$$;
REVOKE EXECUTE ON FUNCTION public.check_user_settings(), public.local_today(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.server_time() RETURNS timestamptz LANGUAGE sql STABLE SET search_path TO 'public' AS $$ SELECT now(); $$;
REVOKE EXECUTE ON FUNCTION public.server_time() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.server_time() TO authenticated, service_role;

-- 2. Commitments: details and an explicit audience ------------------------------
ALTER TABLE public.goals
  ADD COLUMN description text CHECK (char_length(description) <= 1000),
  ADD COLUMN success_criterion text CHECK (char_length(success_criterion) <= 300),
  ADD COLUMN checkin_every text NOT NULL DEFAULT 'daily' CHECK (checkin_every IN ('none', 'daily', 'every_other', 'weekly')),
  ADD COLUMN audience text NOT NULL DEFAULT 'friends' CHECK (audience IN ('me', 'friends', 'selected')),
  ADD COLUMN starts_at timestamptz NOT NULL DEFAULT now();
UPDATE public.goals SET starts_at = created_at;

CREATE TABLE public.goal_viewers (
  goal_id uuid NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  access text NOT NULL DEFAULT 'reveal' CHECK (access IN ('reveal', 'progress')),
  is_partner boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (goal_id, user_id)
);
CREATE INDEX goal_viewers_user_id_idx ON public.goal_viewers (user_id);
COMMENT ON TABLE public.goal_viewers IS 'Who may see a commitment. progress: that seals exist. reveal: also what the format shares after the deadline. Only counts while the two are friends.';
REVOKE ALL ON public.goal_viewers FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE, UPDATE (access, is_partner) ON public.goal_viewers TO authenticated;
GRANT ALL ON public.goal_viewers TO service_role;
ALTER TABLE public.goal_viewers ENABLE ROW LEVEL SECURITY;

-- Existing commitments stay with the friends who can see them today.
INSERT INTO public.goal_viewers (goal_id, user_id)
SELECT g.id, CASE WHEN fr.sender_id = g.user_id THEN fr.receiver_id ELSE fr.sender_id END
FROM public.goals g
JOIN public.friend_requests fr ON fr.status = 'accepted' AND g.user_id IN (fr.sender_id, fr.receiver_id)
ON CONFLICT DO NOTHING;

CREATE FUNCTION public.owns_goal(_goal_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.goals WHERE id = _goal_id AND user_id = (SELECT auth.uid()));
$$;
-- Commitments shared with the caller; _open keeps those whose reveal they may open.
CREATE FUNCTION public.my_shared_goal_ids(_open boolean) RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT gv.goal_id FROM public.goal_viewers gv JOIN public.goals g ON g.id = gv.goal_id
  WHERE gv.user_id = (SELECT auth.uid()) AND (NOT _open OR gv.access = 'reveal')
    AND public.are_friends(g.user_id, gv.user_id);
$$;
REVOKE EXECUTE ON FUNCTION public.owns_goal(uuid), public.my_shared_goal_ids(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owns_goal(uuid), public.my_shared_goal_ids(boolean) TO authenticated, service_role;

CREATE POLICY "Viewers visible to owner and to themselves" ON public.goal_viewers FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.owns_goal(goal_id));
CREATE POLICY "Owner shares with friends" ON public.goal_viewers FOR INSERT TO authenticated
  WITH CHECK (public.owns_goal(goal_id) AND public.are_friends((SELECT auth.uid()), user_id));
CREATE POLICY "Owner changes access" ON public.goal_viewers FOR UPDATE TO authenticated
  USING (public.owns_goal(goal_id)) WITH CHECK (public.owns_goal(goal_id));
CREATE POLICY "Owner revokes, viewer steps away" ON public.goal_viewers FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.owns_goal(goal_id));

CREATE FUNCTION public.prepare_goal() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_setting('role', true) IN ('authenticated', 'anon') THEN
    NEW.starts_at := greatest(coalesce(NEW.starts_at, now()), now());
    NEW.status := 'active';
    NEW.pinned := false;
    IF NEW.deadline <= NEW.starts_at THEN RAISE EXCEPTION 'The deadline must be after the start.'; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER goals_prepare BEFORE INSERT ON public.goals FOR EACH ROW EXECUTE FUNCTION public.prepare_goal();

-- "Friends" means the friends at the start; people added later see it only if the owner shares it.
CREATE FUNCTION public.share_new_goal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.audience = 'friends' THEN
    INSERT INTO public.goal_viewers (goal_id, user_id)
    SELECT DISTINCT NEW.id, CASE WHEN fr.sender_id = NEW.user_id THEN fr.receiver_id ELSE fr.sender_id END
    FROM public.friend_requests fr
    WHERE fr.status = 'accepted' AND NEW.user_id IN (fr.sender_id, fr.receiver_id)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER goals_share AFTER INSERT ON public.goals FOR EACH ROW EXECUTE FUNCTION public.share_new_goal();
REVOKE EXECUTE ON FUNCTION public.prepare_goal(), public.share_new_goal() FROM PUBLIC, anon, authenticated;

-- Runs as the caller, so every rule above still applies; one call keeps audience and commitment together.
CREATE FUNCTION public.create_commitment(
  _title text, _category text, _deadline timestamptz, _format text, _audience text,
  _why text DEFAULT NULL, _description text DEFAULT NULL, _success_criterion text DEFAULT NULL,
  _checkin_every text DEFAULT 'daily', _starts_at timestamptz DEFAULT NULL,
  _viewers uuid[] DEFAULT '{}', _partners uuid[] DEFAULT '{}'
) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
DECLARE gid uuid := gen_random_uuid();
BEGIN
  IF char_length(btrim(_title)) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Give your commitment a title of up to 120 characters.'; END IF;
  INSERT INTO public.goals (id, user_id, title, category, deadline, format, audience, why, description, success_criterion, checkin_every, starts_at)
  VALUES (gid, auth.uid(), btrim(_title), _category, _deadline, _format, _audience, nullif(btrim(_why), ''),
    nullif(btrim(_description), ''), nullif(btrim(_success_criterion), ''), _checkin_every, coalesce(_starts_at, now()));
  IF _audience = 'selected' THEN
    INSERT INTO public.goal_viewers (goal_id, user_id) SELECT DISTINCT gid, v FROM unnest(_viewers) v ON CONFLICT DO NOTHING;
  END IF;
  INSERT INTO public.goal_viewers (goal_id, user_id, access, is_partner) SELECT DISTINCT gid, p, 'progress', true FROM unnest(_partners) p
  ON CONFLICT (goal_id, user_id) DO UPDATE SET is_partner = true;
  RETURN gid;
END; $$;
REVOKE EXECUTE ON FUNCTION public.create_commitment(text, text, timestamptz, text, text, text, text, text, text, timestamptz, uuid[], uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_commitment(text, text, timestamptz, text, text, text, text, text, text, timestamptz, uuid[], uuid[]) TO authenticated, service_role;

DROP POLICY "Goals visible to owner, friends, admins" ON public.goals;
CREATE POLICY "Goals visible to owner, chosen audience, admins" ON public.goals FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid()) OR id IN (SELECT public.my_shared_goal_ids(false))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- 3. Seals follow the audience ---------------------------------------------------
ALTER TABLE public.sealed_posts ADD COLUMN client_request_id uuid;
CREATE UNIQUE INDEX sealed_posts_request_idx ON public.sealed_posts (user_id, client_request_id) WHERE client_request_id IS NOT NULL;

-- A person who left a group takes their seals with them.
CREATE OR REPLACE FUNCTION public.is_seal_in_reveal(_post_id uuid)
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
    JOIN public.team_members tm ON tm.challenge_id = tc.id AND tm.user_id = sp.user_id
    WHERE sp.id = _post_id AND tc.deadline <= now()
  );
$$;

DROP POLICY "Seal contents visible to owner, or circle once revealed" ON public.sealed_posts;
CREATE POLICY "Seal contents visible to owner, or audience once revealed" ON public.sealed_posts FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR (
    ((challenge_id IS NULL AND goal_id IN (SELECT public.my_shared_goal_ids(true)))
      OR (challenge_id IS NOT NULL AND public.is_team_member(challenge_id, (SELECT auth.uid()))))
    AND public.is_seal_in_reveal(id)
  ));

DROP POLICY "Users seal to own open goals or team challenges" ON public.sealed_posts;
CREATE POLICY "Users seal to own open goals or team challenges" ON public.sealed_posts FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id AND (
    (challenge_id IS NULL AND EXISTS (
      SELECT 1 FROM public.goals g WHERE g.id = sealed_posts.goal_id AND g.user_id = auth.uid() AND g.starts_at <= now() AND g.deadline > now()))
    OR (goal_id IS NULL AND EXISTS (
      SELECT 1 FROM public.team_challenges tc WHERE tc.id = sealed_posts.challenge_id AND tc.deadline > now()
        AND public.is_team_member(tc.id, auth.uid())))));

CREATE OR REPLACE FUNCTION public.is_team_invitee(_cid uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_invites WHERE challenge_id = _cid AND receiver_id = _uid AND status = 'pending');
$$;

CREATE OR REPLACE FUNCTION public.visible_seals()
RETURNS TABLE(id uuid, goal_id uuid, challenge_id uuid, user_id uuid, content_type text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT sp.id, sp.goal_id, sp.challenge_id, sp.user_id, sp.content_type, sp.created_at
  FROM public.sealed_posts sp
  WHERE (SELECT auth.uid()) IS NOT NULL AND (
    sp.user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
    OR sp.goal_id IN (SELECT public.my_shared_goal_ids(false))
    OR (sp.challenge_id IN (
        SELECT tm.challenge_id FROM public.team_members tm WHERE tm.user_id = (SELECT auth.uid())
        UNION
        SELECT ti.challenge_id FROM public.team_invites ti WHERE ti.receiver_id = (SELECT auth.uid()) AND ti.status = 'pending'
      ) AND EXISTS (SELECT 1 FROM public.team_members a WHERE a.challenge_id = sp.challenge_id AND a.user_id = sp.user_id))
  );
$$;

ALTER POLICY "Sealed media readable after reveal" ON storage.objects TO authenticated;

-- Responses only where the person can see what they respond to.
ALTER POLICY "Users hype as self" ON public.hype_reactions
  WITH CHECK (auth.uid() = user_id AND post_id IN (SELECT vs.id FROM public.visible_seals() vs));
ALTER POLICY "Users insert own daily comments" ON public.daily_comments
  WITH CHECK (auth.uid() = user_id AND length(btrim(body)) > 0 AND post_id IN (SELECT dp.id FROM public.daily_posts dp));
ALTER POLICY "Users react as self" ON public.daily_reactions
  WITH CHECK (auth.uid() = user_id AND post_id IN (SELECT dp.id FROM public.daily_posts dp));
ALTER POLICY "Authenticated insert comments on revealed goals" ON public.reveal_comments
  WITH CHECK (auth.uid() = user_id AND public.is_goal_revealed(goal_id)
    AND (public.owns_goal(goal_id) OR goal_id IN (SELECT public.my_shared_goal_ids(true))));
DROP POLICY "Reveal comments visible with their goal" ON public.reveal_comments;
CREATE POLICY "Reveal comments visible to those who can open it" ON public.reveal_comments FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid()) OR public.owns_goal(goal_id) OR goal_id IN (SELECT public.my_shared_goal_ids(true))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- 4. Reflections, separate from the evidence --------------------------------------
CREATE TABLE public.reflections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  goal_id uuid REFERENCES public.goals(id) ON DELETE CASCADE,
  challenge_id uuid REFERENCES public.team_challenges(id) ON DELETE CASCADE,
  outcome text NOT NULL CHECK (outcome IN ('completed', 'partial', 'not_completed')),
  body text CHECK (char_length(body) <= 2000),
  changed text CHECK (char_length(changed) <= 2000),
  learned text CHECK (char_length(learned) <= 2000),
  next_time text CHECK (char_length(next_time) <= 2000),
  shared boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(goal_id, challenge_id) = 1),
  UNIQUE (user_id, goal_id),
  UNIQUE (user_id, challenge_id)
);
CREATE INDEX reflections_goal_id_idx ON public.reflections (goal_id);
CREATE INDEX reflections_challenge_id_idx ON public.reflections (challenge_id);
REVOKE ALL ON public.reflections FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reflections TO authenticated;
GRANT ALL ON public.reflections TO service_role;
ALTER TABLE public.reflections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own reflections, or shared with those who can open it" ON public.reflections FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
  OR (shared AND (goal_id IN (SELECT public.my_shared_goal_ids(true)) OR public.is_team_member(challenge_id, (SELECT auth.uid())))));
CREATE POLICY "Reflect after the reveal" ON public.reflections FOR INSERT TO authenticated WITH CHECK (
  user_id = (SELECT auth.uid()) AND (
    (public.owns_goal(goal_id) AND public.is_goal_revealed(goal_id))
    OR (public.is_team_member(challenge_id, (SELECT auth.uid())) AND public.is_challenge_revealed(challenge_id))));
CREATE POLICY "Change own reflection" ON public.reflections FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (
    user_id = (SELECT auth.uid()) AND (
      (public.owns_goal(goal_id) AND public.is_goal_revealed(goal_id))
      OR (public.is_team_member(challenge_id, (SELECT auth.uid())) AND public.is_challenge_revealed(challenge_id))));
CREATE POLICY "Delete own reflection" ON public.reflections FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE FUNCTION public.touch_reflection() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN NEW.created_at := OLD.created_at; NEW.updated_at := now(); RETURN NEW; END; $$;
CREATE TRIGGER reflections_touch BEFORE UPDATE ON public.reflections FOR EACH ROW EXECUTE FUNCTION public.touch_reflection();
REVOKE EXECUTE ON FUNCTION public.touch_reflection() FROM PUBLIC, anon, authenticated;

-- 5. Blocking, unfriending, reporting ---------------------------------------------
CREATE TABLE public.blocks (
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX blocks_blocked_id_idx ON public.blocks (blocked_id);
REVOKE ALL ON public.blocks FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.blocks TO authenticated;
GRANT ALL ON public.blocks TO service_role;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "See own blocks" ON public.blocks FOR SELECT TO authenticated USING (blocker_id = (SELECT auth.uid()));
CREATE POLICY "Block as self" ON public.blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = (SELECT auth.uid()));
CREATE POLICY "Unblock own" ON public.blocks FOR DELETE TO authenticated USING (blocker_id = (SELECT auth.uid()));

CREATE FUNCTION public.on_block() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.friend_requests
  WHERE (sender_id, receiver_id) IN ((NEW.blocker_id, NEW.blocked_id), (NEW.blocked_id, NEW.blocker_id));
  DELETE FROM public.team_invites WHERE status = 'pending'
    AND (sender_id, receiver_id) IN ((NEW.blocker_id, NEW.blocked_id), (NEW.blocked_id, NEW.blocker_id));
  RETURN NEW;
END; $$;
CREATE TRIGGER blocks_apply AFTER INSERT ON public.blocks FOR EACH ROW EXECUTE FUNCTION public.on_block();

CREATE FUNCTION public.refuse_blocked_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.blocks WHERE (blocker_id, blocked_id) IN ((NEW.sender_id, NEW.receiver_id), (NEW.receiver_id, NEW.sender_id))) THEN
    RAISE EXCEPTION 'You can''t add this person.';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER friend_requests_not_blocked BEFORE INSERT ON public.friend_requests FOR EACH ROW EXECUTE FUNCTION public.refuse_blocked_request();

-- Ending a friendship ends the access it gave; becoming friends again does not restore it.
CREATE FUNCTION public.revoke_shared_goals() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF OLD.status = 'accepted' AND (TG_OP = 'DELETE' OR NEW.status <> 'accepted') THEN
    DELETE FROM public.goal_viewers gv USING public.goals g
    WHERE g.id = gv.goal_id AND (g.user_id, gv.user_id) IN ((OLD.sender_id, OLD.receiver_id), (OLD.receiver_id, OLD.sender_id));
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER friend_requests_revoke AFTER UPDATE OR DELETE ON public.friend_requests FOR EACH ROW EXECUTE FUNCTION public.revoke_shared_goals();
REVOKE EXECUTE ON FUNCTION public.on_block(), public.refuse_blocked_request(), public.revoke_shared_goals() FROM PUBLIC, anon, authenticated;

-- Group invitations go to friends, while the challenge is open.
ALTER POLICY "Members can invite" ON public.team_invites WITH CHECK (
  sender_id = auth.uid() AND status = 'pending' AND public.is_team_member(challenge_id, auth.uid())
  AND public.are_friends(sender_id, receiver_id) AND NOT public.is_challenge_revealed(challenge_id));

CREATE OR REPLACE FUNCTION public.search_profile_cards(_query text)
RETURNS TABLE(id uuid, username text, display_name text, avatar_emoji text, avatar_url text, vault_score integer, streak integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_emoji, p.avatar_url, p.vault_score, p.streak
  FROM public.profiles p
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND length(btrim(_query)) >= 2
    AND position(lower(btrim(_query)) IN lower(p.username)) > 0
    AND p.id <> (SELECT auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role = 'admin'::app_role)
    AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.blocker_id = p.id AND b.blocked_id = (SELECT auth.uid()))
  ORDER BY p.username
  LIMIT 20;
$$;
CREATE OR REPLACE FUNCTION public.get_profile_card_by_username(_username text)
RETURNS TABLE(id uuid, username text, display_name text, avatar_emoji text, avatar_url text, vault_score integer, streak integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_emoji, p.avatar_url, p.vault_score, p.streak
  FROM public.profiles p
  WHERE (SELECT auth.uid()) IS NOT NULL AND p.username = lower(_username)
    AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.blocker_id = p.id AND b.blocked_id = (SELECT auth.uid()));
$$;

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('user', 'goal', 'daily', 'comment', 'challenge')),
  target_id uuid NOT NULL,
  target_user_id uuid,
  reason text NOT NULL CHECK (reason IN ('harassment', 'harmful', 'inappropriate', 'impersonation', 'spam', 'other')),
  details text CHECK (char_length(details) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  resolution text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX reports_one_open_idx ON public.reports (reporter_id, target_type, target_id) WHERE status = 'open';
CREATE INDEX reports_status_idx ON public.reports (status, created_at DESC);
REVOKE ALL ON public.reports FROM anon, authenticated;
GRANT SELECT, INSERT (reporter_id, target_type, target_id, target_user_id, reason, details) ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Report as self" ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id = (SELECT auth.uid()));
CREATE POLICY "Reports visible to reporter and admins" ON public.reports FOR SELECT TO authenticated USING (
  reporter_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- 6. Groups: leaving, removing, handing over ----------------------------------------
CREATE OR REPLACE FUNCTION public.lock_commitment()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE editable text[] := ARRAY['pinned', 'status', 'buddy_id'];
BEGIN
  IF coalesce(current_setting('app.hand_over', true), '') = 'on' THEN editable := editable || 'owner_id'::text; END IF;
  IF current_setting('role', true) IN ('authenticated', 'anon')
     AND (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'A commitment cannot be changed after it starts.';
  END IF;
  RETURN NEW;
END; $$;

CREATE FUNCTION public.leave_challenge(_challenge_id uuid, _user_id uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  me uuid := auth.uid();
  target uuid := coalesce(_user_id, auth.uid());
  c public.team_challenges%ROWTYPE;
  heir uuid;
BEGIN
  SELECT * INTO c FROM public.team_challenges WHERE id = _challenge_id FOR UPDATE;
  IF NOT FOUND OR me IS NULL OR NOT public.is_team_member(_challenge_id, target) THEN RAISE EXCEPTION 'This person is not in the challenge.'; END IF;
  IF target <> me AND (c.owner_id <> me OR c.deadline <= now()) THEN RAISE EXCEPTION 'Only the organiser can remove someone, before the reveal.'; END IF;
  IF target = c.owner_id THEN
    SELECT user_id INTO heir FROM public.team_members WHERE challenge_id = _challenge_id AND user_id <> target ORDER BY joined_at, user_id LIMIT 1;
    IF heir IS NULL THEN RAISE EXCEPTION 'You are the only member, so there is nobody to hand this challenge to.'; END IF;
    PERFORM set_config('app.hand_over', 'on', true);
    UPDATE public.team_challenges SET owner_id = heir WHERE id = _challenge_id;
    PERFORM set_config('app.hand_over', '', true);
  END IF;
  DELETE FROM public.team_invites WHERE challenge_id = _challenge_id AND receiver_id = target;
  DELETE FROM public.team_members WHERE challenge_id = _challenge_id AND user_id = target;
END; $$;
REVOKE EXECUTE ON FUNCTION public.leave_challenge(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_challenge(uuid, uuid) TO authenticated, service_role;

-- 7. Alerts: audience, encouragement, partners, and what each person switched off -----
CREATE FUNCTION public.notify_audience(_goal_id uuid, _author uuid, _type text, _data jsonb)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
  INSERT INTO public.notifications (user_id, type, data)
  SELECT gv.user_id, _type, _data FROM public.goal_viewers gv
  WHERE gv.goal_id = _goal_id AND public.are_friends(_author, gv.user_id);
$$;

CREATE OR REPLACE FUNCTION public.on_sealed_post_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  author_username text;
  parent_title text;
  prior int;
BEGIN
  SELECT username INTO author_username FROM public.profiles WHERE id = NEW.user_id;
  IF NEW.challenge_id IS NOT NULL THEN
    SELECT title INTO parent_title FROM public.team_challenges WHERE id = NEW.challenge_id;
    SELECT count(*) INTO prior FROM public.sealed_posts WHERE challenge_id = NEW.challenge_id AND user_id = NEW.user_id AND id <> NEW.id;
    INSERT INTO public.notifications (user_id, type, data)
    SELECT tm.user_id,
      CASE WHEN prior = 0 THEN 'team_member_completed' ELSE 'team_seal_added' END,
      jsonb_build_object('challenge_id', NEW.challenge_id, 'challenge_title', parent_title, 'post_id', NEW.id,
        'actor_id', NEW.user_id, 'actor_username', author_username)
    FROM public.team_members tm
    WHERE tm.challenge_id = NEW.challenge_id AND tm.user_id <> NEW.user_id;
    RETURN NEW;
  END IF;
  SELECT count(*) INTO prior FROM public.sealed_posts WHERE goal_id = NEW.goal_id AND id <> NEW.id;
  SELECT title INTO parent_title FROM public.goals WHERE id = NEW.goal_id;
  PERFORM public.notify_audience(NEW.goal_id, NEW.user_id,
    CASE WHEN prior > 0 THEN 'friend_added_to_seal' ELSE 'friend_sealed' END,
    jsonb_build_object('goal_id', NEW.goal_id, 'goal_title', parent_title, 'post_id', NEW.id,
      'actor_id', NEW.user_id, 'actor_username', author_username));
  RETURN NEW;
END; $$;

CREATE FUNCTION public.on_partner_added() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.is_partner AND (TG_OP = 'INSERT' OR NOT OLD.is_partner) THEN
    INSERT INTO public.notifications (user_id, type, data)
    SELECT NEW.user_id, 'partner_added', jsonb_build_object('goal_id', g.id, 'goal_title', g.title, 'actor_id', g.user_id, 'actor_username', p.username)
    FROM public.goals g JOIN public.profiles p ON p.id = g.user_id WHERE g.id = NEW.goal_id;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER goal_viewers_partner AFTER INSERT OR UPDATE ON public.goal_viewers FOR EACH ROW EXECUTE FUNCTION public.on_partner_added();

CREATE FUNCTION public.on_encouragement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s public.sealed_posts%ROWTYPE; note jsonb;
BEGIN
  SELECT * INTO s FROM public.sealed_posts WHERE id = NEW.post_id;
  IF NOT FOUND OR s.user_id = NEW.user_id THEN RETURN NEW; END IF;
  -- Pressing the button again the same day must not alert again.
  IF EXISTS (SELECT 1 FROM public.notifications n WHERE n.user_id = s.user_id AND n.type = 'encouraged'
      AND n.data->>'actor_id' = NEW.user_id::text AND n.data->>'post_id' = s.id::text) THEN RETURN NEW; END IF;
  SELECT jsonb_build_object('post_id', s.id, 'goal_id', s.goal_id, 'challenge_id', s.challenge_id, 'actor_id', NEW.user_id, 'actor_username', p.username,
    'goal_title', coalesce((SELECT title FROM public.goals WHERE id = s.goal_id), (SELECT title FROM public.team_challenges WHERE id = s.challenge_id)))
  INTO note FROM public.profiles p WHERE p.id = NEW.user_id;
  INSERT INTO public.notifications (user_id, type, data) VALUES (s.user_id, 'encouraged', note);
  RETURN NEW;
END; $$;
CREATE TRIGGER hype_encourage AFTER INSERT ON public.hype_reactions FOR EACH ROW EXECUTE FUNCTION public.on_encouragement();

CREATE FUNCTION public.drop_muted_alert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE topic text := CASE
    WHEN NEW.type IN ('friend_sealed', 'friend_added_to_seal', 'friend_daily') THEN 'circle'
    WHEN NEW.type IN ('daily_comment', 'daily_reaction', 'encouraged') THEN 'responses'
    WHEN NEW.type IN ('team_member_joined', 'team_member_completed', 'team_seal_added') THEN 'groups'
    WHEN NEW.type IN ('reminder', 'streak_warning', 'buddy_missed') THEN 'reminders'
  END;
BEGIN
  IF EXISTS (SELECT 1 FROM public.user_settings WHERE user_id = NEW.user_id AND topic = ANY (muted_alerts)) THEN RETURN NULL; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER notifications_muted BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.drop_muted_alert();
REVOKE EXECUTE ON FUNCTION public.notify_audience(uuid, uuid, text, jsonb), public.on_partner_added(), public.on_encouragement(), public.drop_muted_alert()
  FROM PUBLIC, anon, authenticated;

-- 8. Streaks follow each person's own calendar day ---------------------------------------
CREATE OR REPLACE FUNCTION public.reset_inactive_streaks()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE affected integer;
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);
  UPDATE public.profiles
  SET lost_streak = streak, streak_lost_at = now(), streak = 0
  WHERE streak > 0 AND (last_seal_date IS NULL OR last_seal_date < public.local_today(id) - 1);
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END; $$;

CREATE OR REPLACE FUNCTION public.on_sealed_post_update_metrics()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE today date := public.local_today(NEW.user_id);
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);
  UPDATE public.profiles SET
    vault_score = vault_score + 1,
    -- A gap ends the streak; remember it so a freeze can bring it back.
    lost_streak = CASE WHEN streak > 0 AND last_seal_date < today - 1 THEN streak ELSE lost_streak END,
    streak_lost_at = CASE WHEN streak > 0 AND last_seal_date < today - 1 THEN now() ELSE streak_lost_at END,
    -- Travelling west can put the last seal "tomorrow"; that day already counted.
    streak = CASE
      WHEN last_seal_date >= today THEN greatest(streak, 1)
      WHEN last_seal_date = today - 1 THEN streak + 1
      ELSE 1 END,
    last_seal_date = greatest(last_seal_date, today)
  WHERE id = NEW.user_id;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.use_streak_freeze()
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p public.profiles%ROWTYPE;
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
    last_seal_date = greatest(p.last_seal_date, public.local_today(p.id) - 1),
    bonus_freezes = CASE WHEN p.bonus_freezes > 0 THEN p.bonus_freezes - 1 ELSE 0 END,
    streak_freeze_used_at = CASE WHEN p.bonus_freezes > 0 THEN p.streak_freeze_used_at ELSE now() END
  WHERE id = p.id;
  RETURN now();
END; $$;

-- 9. Administration: less reach, more record -----------------------------------------------
DROP POLICY "Admins view any message" ON public.messages;
DROP POLICY "Admins delete any message" ON public.messages;
DROP POLICY "Admins view any notification" ON public.notifications;
DROP POLICY "Admins update any notification" ON public.notifications;
-- An admin could have accepted a friendship for someone and opened their reveals.
DROP POLICY "Admins update any friend request" ON public.friend_requests;

DROP POLICY "Admins read deletion log except seals" ON public.deletion_log;
CREATE POLICY "Admins read deletion log except private content" ON public.deletion_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role) AND table_name NOT IN ('sealed_posts', 'messages'));
CREATE OR REPLACE FUNCTION public.admin_deletion_log(_table text DEFAULT NULL)
RETURNS TABLE(id uuid, table_name text, row_id uuid, row_user_id uuid, row_data jsonb, deleted_by uuid, deleted_by_is_admin boolean, deleted_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT l.id, l.table_name, l.row_id, l.row_user_id,
    CASE l.table_name
      WHEN 'sealed_posts' THEN l.row_data - ARRAY['text_content', 'caption', 'media_path', 'media_paths', 'audio_path']
      WHEN 'messages' THEN l.row_data - 'body'
      ELSE l.row_data END,
    l.deleted_by, l.deleted_by_is_admin, l.deleted_at
  FROM public.deletion_log l
  WHERE public.has_role((SELECT auth.uid()), 'admin'::app_role) AND (_table IS NULL OR l.table_name = _table)
  ORDER BY l.deleted_at DESC
  LIMIT 200;
$$;

CREATE TABLE public.admin_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  target_user_id uuid,
  reason text,
  outcome text NOT NULL DEFAULT 'done',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_actions_created_at_idx ON public.admin_actions (created_at DESC);
REVOKE ALL ON public.admin_actions FROM anon, authenticated;
GRANT SELECT ON public.admin_actions TO authenticated;
GRANT ALL ON public.admin_actions TO service_role;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read the action log" ON public.admin_actions FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));

-- Records what an admin did to someone else's things, never the private content itself.
CREATE FUNCTION public.log_admin_action() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  me uuid := auth.uid();
  was jsonb := to_jsonb(OLD);
  who uuid := coalesce(was->>'user_id', was->>'owner_id', CASE WHEN TG_TABLE_NAME = 'profiles' THEN was->>'id' END)::uuid;
  did text := 'removed';
BEGIN
  -- Depth above 1 is a knock-on of an action already recorded.
  IF me IS NULL OR who = me OR pg_trigger_depth() > 1 OR NOT public.has_role(me, 'admin'::app_role) THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' THEN
    SELECT 'changed ' || string_agg(n.key, ', ' ORDER BY n.key) INTO did
    FROM jsonb_each(to_jsonb(NEW)) n WHERE n.value IS DISTINCT FROM was->n.key;
    IF did IS NULL THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.admin_actions (admin_id, action, target_type, target_id, target_user_id, reason)
  VALUES (me, did, TG_TABLE_NAME, (was->>'id')::uuid, who, nullif(current_setting('app.admin_reason', true), ''));
  RETURN NULL;
END; $$;
REVOKE EXECUTE ON FUNCTION public.log_admin_action() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER goals_admin_log AFTER UPDATE OR DELETE ON public.goals FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER sealed_posts_admin_log AFTER DELETE ON public.sealed_posts FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER reveal_comments_admin_log AFTER DELETE ON public.reveal_comments FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER daily_posts_admin_log AFTER DELETE ON public.daily_posts FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER daily_comments_admin_log AFTER DELETE ON public.daily_comments FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER team_challenges_admin_log AFTER DELETE ON public.team_challenges FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();
CREATE TRIGGER profiles_admin_log AFTER UPDATE OR DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();

-- Returns the photos of a removed daily post, so they can be deleted too.
CREATE FUNCTION public.admin_remove(_type text, _id uuid, _reason text)
RETURNS text[] LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE files text[] := '{}';
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Admins only.'; END IF;
  IF char_length(btrim(coalesce(_reason, ''))) < 3 THEN RAISE EXCEPTION 'Say why you are removing this.'; END IF;
  PERFORM set_config('app.admin_reason', left(btrim(_reason), 500), true);
  CASE _type
    WHEN 'goal' THEN DELETE FROM public.goals WHERE id = _id;
    WHEN 'seal' THEN DELETE FROM public.sealed_posts WHERE id = _id;
    WHEN 'comment' THEN DELETE FROM public.reveal_comments WHERE id = _id;
    WHEN 'daily' THEN DELETE FROM public.daily_posts WHERE id = _id RETURNING image_paths INTO files;
    WHEN 'challenge' THEN DELETE FROM public.team_challenges WHERE id = _id;
    ELSE RAISE EXCEPTION 'Unknown item.';
  END CASE;
  PERFORM set_config('app.admin_reason', '', true);
  RETURN coalesce(files, '{}');
END; $$;

CREATE FUNCTION public.admin_resolve_report(_id uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.reports%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Admins only.'; END IF;
  IF _status NOT IN ('resolved', 'dismissed') THEN RAISE EXCEPTION 'Unknown decision.'; END IF;
  IF char_length(btrim(coalesce(_note, ''))) < 3 THEN RAISE EXCEPTION 'Add a short note about the decision.'; END IF;
  UPDATE public.reports SET status = _status, resolution = left(btrim(_note), 500), resolved_by = auth.uid(), resolved_at = now()
  WHERE id = _id AND status = 'open' RETURNING * INTO r;
  IF NOT FOUND THEN RAISE EXCEPTION 'This report is already closed.'; END IF;
  INSERT INTO public.admin_actions (admin_id, action, target_type, target_id, target_user_id, reason)
  VALUES (auth.uid(), _status || ' a report', r.target_type, r.target_id, r.target_user_id, left(btrim(_note), 500));
END; $$;

CREATE FUNCTION public.admin_overview() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Admins only.'; END IF;
  RETURN jsonb_build_object(
    'people', (SELECT count(*) FROM public.profiles),
    'sealed_this_week', (SELECT count(DISTINCT user_id) FROM public.sealed_posts WHERE created_at > now() - interval '7 days'),
    'active_commitments', (SELECT count(*) FROM public.goals WHERE deadline > now()),
    'revealed_commitments', (SELECT count(*) FROM public.goals WHERE deadline <= now()),
    'active_groups', (SELECT count(*) FROM public.team_challenges WHERE deadline > now()),
    'seals', (SELECT count(*) FROM public.sealed_posts),
    'seals_this_week', (SELECT count(*) FROM public.sealed_posts WHERE created_at > now() - interval '7 days'),
    'reflections', (SELECT count(*) FROM public.reflections),
    'open_reports', (SELECT count(*) FROM public.reports WHERE status = 'open'),
    'alerts_waiting', (SELECT count(*) FROM public.push_queue WHERE created_at < now() - interval '10 minutes'),
    'storage', (SELECT coalesce(jsonb_agg(jsonb_build_object('bucket', b.id, 'public', b.public, 'files', s.n, 'bytes', s.bytes) ORDER BY b.id), '[]')
      FROM storage.buckets b LEFT JOIN LATERAL (
        SELECT count(*) AS n, coalesce(sum((o.metadata->>'size')::bigint), 0) AS bytes FROM storage.objects o WHERE o.bucket_id = b.id) s ON true));
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_remove(text, uuid, text), public.admin_resolve_report(uuid, text, text), public.admin_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_remove(text, uuid, text), public.admin_resolve_report(uuid, text, text), public.admin_overview() TO authenticated, service_role;

-- 10. Account removal, called by the server once it has checked who is asking ----------------
CREATE FUNCTION public.erase_account_data(_uid uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c record; heir uuid;
BEGIN
  FOR c IN SELECT id FROM public.team_challenges WHERE owner_id = _uid LOOP
    SELECT user_id INTO heir FROM public.team_members WHERE challenge_id = c.id AND user_id <> _uid ORDER BY joined_at, user_id LIMIT 1;
    IF heir IS NULL THEN
      DELETE FROM public.team_invites WHERE challenge_id = c.id;
      DELETE FROM public.team_challenges WHERE id = c.id;
    ELSE
      UPDATE public.team_challenges SET owner_id = heir WHERE id = c.id;
    END IF;
  END LOOP;
  DELETE FROM public.team_members WHERE user_id = _uid;
  DELETE FROM public.team_invites WHERE _uid IN (sender_id, receiver_id);
  DELETE FROM public.goal_viewers WHERE user_id = _uid;
  DELETE FROM public.friend_requests WHERE _uid IN (sender_id, receiver_id);
  DELETE FROM public.messages WHERE _uid IN (sender_id, receiver_id);
  DELETE FROM public.daily_reactions WHERE user_id = _uid;
  DELETE FROM public.daily_comments WHERE user_id = _uid;
  DELETE FROM public.daily_posts WHERE user_id = _uid;
  DELETE FROM public.reveal_comments WHERE user_id = _uid;
  DELETE FROM public.reflections WHERE user_id = _uid;
  DELETE FROM public.hype_reactions WHERE user_id = _uid;
  DELETE FROM public.sealed_posts WHERE user_id = _uid;
  DELETE FROM public.goals WHERE user_id = _uid;
  DELETE FROM public.blocks WHERE _uid IN (blocker_id, blocked_id);
  DELETE FROM public.push_subscriptions WHERE user_id = _uid;
  DELETE FROM public.notifications WHERE user_id = _uid OR data->>'actor_id' = _uid::text;
  DELETE FROM public.reports WHERE reporter_id = _uid;
  DELETE FROM public.user_settings WHERE user_id = _uid;
END; $$;
-- The deletion log keeps copies; someone who deletes their own account takes those too.
CREATE FUNCTION public.purge_deletion_log(_uid uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
  DELETE FROM public.deletion_log
  WHERE row_user_id = _uid OR _uid::text IN (row_data->>'user_id', row_data->>'sender_id', row_data->>'receiver_id');
$$;
REVOKE EXECUTE ON FUNCTION public.erase_account_data(uuid), public.purge_deletion_log(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.erase_account_data(uuid), public.purge_deletion_log(uuid) TO service_role;
