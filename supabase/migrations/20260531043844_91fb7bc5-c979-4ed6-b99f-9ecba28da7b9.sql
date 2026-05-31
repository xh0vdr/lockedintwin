
ALTER TABLE public.sealed_posts ALTER COLUMN goal_id DROP NOT NULL;

-- Ensure a seal always belongs to EITHER a goal OR a challenge
ALTER TABLE public.sealed_posts
  ADD CONSTRAINT sealed_posts_belongs_check
  CHECK (goal_id IS NOT NULL OR challenge_id IS NOT NULL);

-- Make is_goal_revealed safe for NULL goal_id
CREATE OR REPLACE FUNCTION public.is_goal_revealed(_goal_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _goal_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.goals WHERE id = _goal_id AND deadline <= now());
$$;
