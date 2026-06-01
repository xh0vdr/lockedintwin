REVOKE EXECUTE ON FUNCTION public.is_goal_revealed(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_team_invitee(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_challenge_revealed(uuid) FROM anon;