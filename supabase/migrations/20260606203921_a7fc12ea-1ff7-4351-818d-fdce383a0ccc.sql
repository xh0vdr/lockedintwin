
REVOKE EXECUTE ON FUNCTION public.on_daily_comment_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_daily_post_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_daily_reaction_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_friend_request_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_friend_request_update() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_notification_send_push() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_sealed_post_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_sealed_post_update_metrics() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_team_challenge_insert() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_team_invite_accepted() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.on_team_invite_insert() FROM anon, authenticated, public;
