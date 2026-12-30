-- Who counts as "my circle". Both run as the caller, so existing row rules on
-- friend_requests and team_members still apply.
CREATE FUNCTION public.my_friend_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT CASE WHEN fr.sender_id = (SELECT auth.uid()) THEN fr.receiver_id ELSE fr.sender_id END
  FROM public.friend_requests fr
  WHERE fr.status = 'accepted'
    AND (fr.sender_id = (SELECT auth.uid()) OR fr.receiver_id = (SELECT auth.uid()));
$$;

CREATE FUNCTION public.my_teammate_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT tm.user_id FROM public.team_members tm
  WHERE tm.challenge_id IN (
    SELECT mine.challenge_id FROM public.team_members mine WHERE mine.user_id = (SELECT auth.uid())
  );
$$;

REVOKE EXECUTE ON FUNCTION public.my_friend_ids(), public.my_teammate_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_friend_ids(), public.my_teammate_ids() TO authenticated, service_role;

-- Goals and dailies: owner, accepted friends, admins.
DROP POLICY "Goals viewable by authenticated" ON public.goals;
CREATE POLICY "Goals visible to owner, friends, admins" ON public.goals
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR user_id IN (SELECT public.my_friend_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
  );

DROP POLICY "Daily posts viewable by authenticated" ON public.daily_posts;
CREATE POLICY "Daily posts visible to owner, friends, admins" ON public.daily_posts
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR user_id IN (SELECT public.my_friend_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
  );

-- Comments and reactions follow the visibility of what they belong to.
DROP POLICY "Daily comments viewable by authenticated" ON public.daily_comments;
CREATE POLICY "Daily comments visible with their post" ON public.daily_comments
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid()) OR post_id IN (SELECT dp.id FROM public.daily_posts dp)
  );

DROP POLICY "Daily reactions viewable by authenticated" ON public.daily_reactions;
CREATE POLICY "Daily reactions visible with their post" ON public.daily_reactions
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid()) OR post_id IN (SELECT dp.id FROM public.daily_posts dp)
  );

DROP POLICY "Comments visible to authenticated" ON public.reveal_comments;
CREATE POLICY "Reveal comments visible with their goal" ON public.reveal_comments
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid()) OR goal_id IN (SELECT g.id FROM public.goals g)
  );

-- Seal contents: owner and admins always, the circle only once revealed.
DROP POLICY "Sealed posts row visible to authenticated" ON public.sealed_posts;
CREATE POLICY "Seal contents visible to owner, or circle after reveal" ON public.sealed_posts
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
    OR goal_id IN (SELECT g.id FROM public.goals g WHERE g.deadline <= now())
    OR challenge_id IN (SELECT tc.id FROM public.team_challenges tc WHERE tc.deadline <= now())
  );

-- Locked tiles need to show that a seal exists without its contents, which a
-- row rule cannot express. This returns metadata only, for the caller's circle.
CREATE FUNCTION public.visible_seals()
RETURNS TABLE (id uuid, goal_id uuid, challenge_id uuid, user_id uuid, content_type text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sp.id, sp.goal_id, sp.challenge_id, sp.user_id, sp.content_type, sp.created_at
  FROM public.sealed_posts sp
  WHERE (SELECT auth.uid()) IS NOT NULL AND (
    sp.user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
    OR (sp.goal_id IS NOT NULL AND sp.user_id IN (SELECT public.my_friend_ids()))
    OR sp.challenge_id IN (
      SELECT tm.challenge_id FROM public.team_members tm WHERE tm.user_id = (SELECT auth.uid())
      UNION
      SELECT ti.challenge_id FROM public.team_invites ti WHERE ti.receiver_id = (SELECT auth.uid())
    )
  );
$$;
REVOKE EXECUTE ON FUNCTION public.visible_seals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.visible_seals() TO authenticated, service_role;

DROP POLICY "Hype viewable by authenticated" ON public.hype_reactions;
CREATE POLICY "Hype visible with its seal" ON public.hype_reactions
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid()) OR post_id IN (SELECT vs.id FROM public.visible_seals() vs)
  );

DROP POLICY "Follows viewable by authenticated" ON public.follows;
CREATE POLICY "Follows visible to both sides and admins" ON public.follows
  FOR SELECT TO authenticated USING (
    follower_id = (SELECT auth.uid())
    OR followee_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
  );

-- Full profiles: self, friends, teammates, admins.
DROP POLICY "Profiles viewable by authenticated" ON public.profiles;
CREATE POLICY "Profiles visible to self, circle, admins" ON public.profiles
  FOR SELECT TO authenticated USING (
    id = (SELECT auth.uid())
    OR id IN (SELECT public.my_friend_ids())
    OR id IN (SELECT public.my_teammate_ids())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
  );

-- Basic cards, so people can be found, requests answered and commenters named.
-- Never returns reminder settings, freezes or activity dates.
CREATE FUNCTION public.get_profile_cards(_ids uuid[])
RETURNS TABLE (id uuid, username text, display_name text, avatar_emoji text, avatar_url text, vault_score integer, streak integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_emoji, p.avatar_url, p.vault_score, p.streak
  FROM public.profiles p
  WHERE (SELECT auth.uid()) IS NOT NULL AND p.id = ANY (_ids);
$$;

CREATE FUNCTION public.get_profile_card_by_username(_username text)
RETURNS TABLE (id uuid, username text, display_name text, avatar_emoji text, avatar_url text, vault_score integer, streak integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_emoji, p.avatar_url, p.vault_score, p.streak
  FROM public.profiles p
  WHERE (SELECT auth.uid()) IS NOT NULL AND p.username = lower(_username);
$$;

CREATE FUNCTION public.search_profile_cards(_query text)
RETURNS TABLE (id uuid, username text, display_name text, avatar_emoji text, avatar_url text, vault_score integer, streak integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.display_name, p.avatar_emoji, p.avatar_url, p.vault_score, p.streak
  FROM public.profiles p
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND length(btrim(_query)) >= 2
    AND position(lower(btrim(_query)) IN lower(p.username)) > 0
    AND p.id <> (SELECT auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role = 'admin'::app_role)
  ORDER BY p.username
  LIMIT 20;
$$;

REVOKE EXECUTE ON FUNCTION public.get_profile_cards(uuid[]), public.get_profile_card_by_username(text), public.search_profile_cards(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_profile_cards(uuid[]), public.get_profile_card_by_username(text), public.search_profile_cards(text) TO authenticated, service_role;

-- The rules above trust friendship and membership, so neither can be self-granted.
DROP POLICY "Users send as self" ON public.friend_requests;
CREATE POLICY "Users send pending requests as self" ON public.friend_requests
  FOR INSERT TO authenticated WITH CHECK (sender_id = (SELECT auth.uid()) AND status = 'pending');
REVOKE UPDATE ON public.friend_requests FROM anon, authenticated;
GRANT UPDATE (status, responded_at) ON public.friend_requests TO authenticated;

DROP POLICY "Self insert membership" ON public.team_members;
CREATE POLICY "Join own or invited challenges" ON public.team_members
  FOR INSERT TO authenticated WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (
      public.is_team_invitee(challenge_id, (SELECT auth.uid()))
      OR EXISTS (SELECT 1 FROM public.team_challenges tc WHERE tc.id = challenge_id AND tc.owner_id = (SELECT auth.uid()))
    )
  );
REVOKE UPDATE ON public.team_invites FROM anon, authenticated;
GRANT UPDATE (status, responded_at) ON public.team_invites TO authenticated;

CREATE INDEX IF NOT EXISTS daily_posts_user_created_idx ON public.daily_posts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS daily_comments_user_idx ON public.daily_comments (user_id);
CREATE INDEX IF NOT EXISTS daily_reactions_user_idx ON public.daily_reactions (user_id);
CREATE INDEX IF NOT EXISTS reveal_comments_user_idx ON public.reveal_comments (user_id);
CREATE INDEX IF NOT EXISTS hype_reactions_user_idx ON public.hype_reactions (user_id);
CREATE INDEX IF NOT EXISTS follows_followee_idx ON public.follows (followee_id);