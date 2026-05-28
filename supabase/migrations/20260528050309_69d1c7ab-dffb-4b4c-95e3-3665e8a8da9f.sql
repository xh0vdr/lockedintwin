-- Table
CREATE TABLE public.daily_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  caption TEXT,
  image_paths TEXT[] NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  post_date DATE NOT NULL GENERATED ALWAYS AS ((created_at AT TIME ZONE 'UTC')::date) STORED,
  CONSTRAINT daily_posts_image_count CHECK (array_length(image_paths, 1) BETWEEN 1 AND 2)
);

CREATE UNIQUE INDEX daily_posts_one_per_day ON public.daily_posts (user_id, post_date);
CREATE INDEX daily_posts_created_idx ON public.daily_posts (created_at DESC);

GRANT SELECT, INSERT, DELETE ON public.daily_posts TO authenticated;
GRANT ALL ON public.daily_posts TO service_role;

ALTER TABLE public.daily_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Daily posts viewable by authenticated"
  ON public.daily_posts FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users insert own daily post"
  ON public.daily_posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own daily post"
  ON public.daily_posts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins delete any daily post"
  ON public.daily_posts FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Log deletions for admin trail
CREATE TRIGGER daily_posts_log_delete
  BEFORE DELETE ON public.daily_posts
  FOR EACH ROW EXECUTE FUNCTION public.log_row_deletion();

-- Storage bucket (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('daily-posts', 'daily-posts', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Daily posts images public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'daily-posts');

CREATE POLICY "Users upload own daily post images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'daily-posts' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users delete own daily post images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'daily-posts' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins delete any daily post image"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'daily-posts' AND has_role(auth.uid(), 'admin'::app_role));