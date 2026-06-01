DROP TRIGGER IF EXISTS trg_team_challenge_insert ON public.team_challenges;
CREATE TRIGGER trg_team_challenge_insert
AFTER INSERT ON public.team_challenges
FOR EACH ROW
EXECUTE FUNCTION public.on_team_challenge_insert();

DROP TRIGGER IF EXISTS trg_team_invite_accepted ON public.team_invites;
CREATE TRIGGER trg_team_invite_accepted
AFTER UPDATE ON public.team_invites
FOR EACH ROW
EXECUTE FUNCTION public.on_team_invite_accepted();

DROP TRIGGER IF EXISTS trg_team_invite_insert ON public.team_invites;
CREATE TRIGGER trg_team_invite_insert
AFTER INSERT ON public.team_invites
FOR EACH ROW
EXECUTE FUNCTION public.on_team_invite_insert();