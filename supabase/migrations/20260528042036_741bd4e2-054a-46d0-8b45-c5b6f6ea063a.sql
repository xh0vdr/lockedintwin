
-- Pin a revealed goal on the profile
ALTER TABLE public.goals
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS goals_pinned_idx ON public.goals (user_id) WHERE pinned;

-- Reveal comments
CREATE TABLE IF NOT EXISTS public.reveal_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL,
  user_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reveal_comments_goal_idx
  ON public.reveal_comments (goal_id, created_at);

GRANT SELECT, INSERT, DELETE ON public.reveal_comments TO authenticated;
GRANT ALL ON public.reveal_comments TO service_role;

ALTER TABLE public.reveal_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments visible to authenticated"
  ON public.reveal_comments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated insert comments on revealed goals"
  ON public.reveal_comments FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_goal_revealed(goal_id)
  );

CREATE POLICY "Users delete own comments"
  ON public.reveal_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins delete any comment"
  ON public.reveal_comments FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.reveal_comments;
