
CREATE TABLE public.daily_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id uuid NOT NULL REFERENCES public.daily_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.daily_comments TO authenticated;
GRANT ALL ON public.daily_comments TO service_role;

ALTER TABLE public.daily_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Daily comments viewable by authenticated"
ON public.daily_comments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users insert own daily comments"
ON public.daily_comments FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND length(btrim(body)) > 0);

CREATE POLICY "Users delete own daily comments"
ON public.daily_comments FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins delete any daily comment"
ON public.daily_comments FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_daily_comments_post ON public.daily_comments(post_id, created_at);
