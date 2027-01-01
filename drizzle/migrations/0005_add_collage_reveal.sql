ALTER TABLE public.goals DROP CONSTRAINT goals_format_check;
ALTER TABLE public.goals ADD CONSTRAINT goals_format_check CHECK (format IN ('reel', 'collage', 'final', 'highlights'));

-- Collage shares the same seals as Reel; only how they are shown differs.
CREATE OR REPLACE FUNCTION public.is_seal_in_reveal(_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.sealed_posts sp
    JOIN public.goals g ON g.id = sp.goal_id
    WHERE sp.id = _post_id AND sp.challenge_id IS NULL AND g.deadline <= now()
      AND (
        g.format IN ('reel', 'collage')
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