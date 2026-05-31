
-- Team Challenges
CREATE TABLE public.team_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  deadline timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.team_members (
  challenge_id uuid NOT NULL,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (challenge_id, user_id)
);

CREATE TABLE public.team_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (challenge_id, receiver_id)
);

ALTER TABLE public.sealed_posts ADD COLUMN challenge_id uuid;
CREATE INDEX idx_sealed_posts_challenge ON public.sealed_posts(challenge_id);
CREATE INDEX idx_team_members_user ON public.team_members(user_id);
CREATE INDEX idx_team_invites_receiver ON public.team_invites(receiver_id) WHERE status = 'pending';

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_challenges TO authenticated;
GRANT ALL ON public.team_challenges TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_invites TO authenticated;
GRANT ALL ON public.team_invites TO service_role;

-- Helper: is_team_member (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_team_member(_cid uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_members WHERE challenge_id = _cid AND user_id = _uid);
$$;

CREATE OR REPLACE FUNCTION public.is_team_invitee(_cid uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_invites WHERE challenge_id = _cid AND receiver_id = _uid);
$$;

-- RLS
ALTER TABLE public.team_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invites ENABLE ROW LEVEL SECURITY;

-- team_challenges policies
CREATE POLICY "Challenges visible to members, invitees, admins"
ON public.team_challenges FOR SELECT TO authenticated
USING (
  owner_id = auth.uid()
  OR public.is_team_member(id, auth.uid())
  OR public.is_team_invitee(id, auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Owners create challenges"
ON public.team_challenges FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners update own challenges"
ON public.team_challenges FOR UPDATE TO authenticated
USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners delete own challenges"
ON public.team_challenges FOR DELETE TO authenticated
USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- team_members policies
CREATE POLICY "Members visible to fellow members and invitees"
ON public.team_members FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_team_member(challenge_id, auth.uid())
  OR public.is_team_invitee(challenge_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

-- Self-join only when an accepted invite exists (server fn manages this; allow self-insert)
CREATE POLICY "Self insert membership"
ON public.team_members FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Self leave membership"
ON public.team_members FOR DELETE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- team_invites policies
CREATE POLICY "Invites visible to participants"
ON public.team_invites FOR SELECT TO authenticated
USING (sender_id = auth.uid() OR receiver_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can invite"
ON public.team_invites FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND public.is_team_member(challenge_id, auth.uid())
);

CREATE POLICY "Receiver responds to invite"
ON public.team_invites FOR UPDATE TO authenticated
USING (receiver_id = auth.uid())
WITH CHECK (receiver_id = auth.uid());

CREATE POLICY "Either party deletes invite"
ON public.team_invites FOR DELETE TO authenticated
USING (sender_id = auth.uid() OR receiver_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Extend sealed_posts insert: allow when posting to a team challenge you're a member of
DROP POLICY IF EXISTS "Users insert own posts on own goals" ON public.sealed_posts;
CREATE POLICY "Users insert own posts on own goals or team challenges"
ON public.sealed_posts FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND (
    (challenge_id IS NULL AND EXISTS (
      SELECT 1 FROM public.goals
      WHERE goals.id = sealed_posts.goal_id
        AND goals.user_id = auth.uid()
        AND goals.deadline > now()
    ))
    OR (challenge_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.team_challenges tc
      WHERE tc.id = sealed_posts.challenge_id
        AND tc.deadline > now()
        AND public.is_team_member(tc.id, auth.uid())
    ))
  )
);

-- Trigger: invite insert → notify receiver
CREATE OR REPLACE FUNCTION public.on_team_invite_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sender_username text; ctitle text;
BEGIN
  IF NEW.status <> 'pending' THEN RETURN NEW; END IF;
  SELECT username INTO sender_username FROM public.profiles WHERE id = NEW.sender_id;
  SELECT title INTO ctitle FROM public.team_challenges WHERE id = NEW.challenge_id;
  INSERT INTO public.notifications (user_id, type, data)
  VALUES (NEW.receiver_id, 'team_invite', jsonb_build_object(
    'invite_id', NEW.id,
    'challenge_id', NEW.challenge_id,
    'challenge_title', ctitle,
    'actor_id', NEW.sender_id,
    'actor_username', sender_username
  ));
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_team_invite_insert
AFTER INSERT ON public.team_invites
FOR EACH ROW EXECUTE FUNCTION public.on_team_invite_insert();

-- Trigger: invite accepted → notify existing members + auto-add member
CREATE OR REPLACE FUNCTION public.on_team_invite_accepted()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor_username text; ctitle text;
BEGIN
  IF NEW.status = 'accepted' AND OLD.status <> 'accepted' THEN
    INSERT INTO public.team_members (challenge_id, user_id)
    VALUES (NEW.challenge_id, NEW.receiver_id)
    ON CONFLICT DO NOTHING;
    SELECT username INTO actor_username FROM public.profiles WHERE id = NEW.receiver_id;
    SELECT title INTO ctitle FROM public.team_challenges WHERE id = NEW.challenge_id;
    INSERT INTO public.notifications (user_id, type, data)
    SELECT tm.user_id, 'team_member_joined', jsonb_build_object(
      'challenge_id', NEW.challenge_id,
      'challenge_title', ctitle,
      'actor_id', NEW.receiver_id,
      'actor_username', actor_username
    )
    FROM public.team_members tm
    WHERE tm.challenge_id = NEW.challenge_id AND tm.user_id <> NEW.receiver_id;
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_team_invite_accepted
AFTER UPDATE ON public.team_invites
FOR EACH ROW EXECUTE FUNCTION public.on_team_invite_accepted();

-- Auto-add owner as member when challenge is created
CREATE OR REPLACE FUNCTION public.on_team_challenge_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.team_members (challenge_id, user_id)
  VALUES (NEW.id, NEW.owner_id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_team_challenge_insert
AFTER INSERT ON public.team_challenges
FOR EACH ROW EXECUTE FUNCTION public.on_team_challenge_insert();

-- Extend sealed_post insert trigger: notify team members when posting to a challenge
CREATE OR REPLACE FUNCTION public.on_sealed_post_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prior_count int;
  g_title text;
  c_title text;
  author_username text;
  prior_user_posts int;
BEGIN
  SELECT username INTO author_username FROM public.profiles WHERE id = NEW.user_id;

  IF NEW.challenge_id IS NOT NULL THEN
    SELECT title INTO c_title FROM public.team_challenges WHERE id = NEW.challenge_id;
    SELECT count(*) INTO prior_user_posts
      FROM public.sealed_posts
      WHERE challenge_id = NEW.challenge_id AND user_id = NEW.user_id AND id <> NEW.id;
    -- Notify other team members
    INSERT INTO public.notifications (user_id, type, data)
    SELECT tm.user_id,
      CASE WHEN prior_user_posts = 0 THEN 'team_member_completed' ELSE 'team_seal_added' END,
      jsonb_build_object(
        'challenge_id', NEW.challenge_id,
        'challenge_title', c_title,
        'post_id', NEW.id,
        'actor_id', NEW.user_id,
        'actor_username', author_username
      )
    FROM public.team_members tm
    WHERE tm.challenge_id = NEW.challenge_id AND tm.user_id <> NEW.user_id;
    RETURN NEW;
  END IF;

  -- Original goal flow
  SELECT count(*) INTO prior_count FROM public.sealed_posts WHERE goal_id = NEW.goal_id AND id <> NEW.id;
  SELECT title INTO g_title FROM public.goals WHERE id = NEW.goal_id;

  PERFORM public.notify_friends(
    NEW.user_id,
    CASE WHEN prior_count > 0 THEN 'friend_added_to_seal' ELSE 'friend_sealed' END,
    jsonb_build_object(
      'goal_id', NEW.goal_id,
      'goal_title', g_title,
      'post_id', NEW.id,
      'actor_id', NEW.user_id,
      'actor_username', author_username
    )
  );
  RETURN NEW;
END; $$;
