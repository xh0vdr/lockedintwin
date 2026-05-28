
-- =========== PROFILES ===========
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_emoji TEXT DEFAULT '🔥',
  vault_score INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles viewable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========== GOALS ===========
CREATE TABLE public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  why TEXT,
  deadline TIMESTAMPTZ NOT NULL,
  format TEXT NOT NULL DEFAULT 'reel',
  status TEXT NOT NULL DEFAULT 'active',
  buddy_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX goals_user_idx ON public.goals(user_id);
CREATE INDEX goals_deadline_idx ON public.goals(deadline);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
GRANT ALL ON public.goals TO service_role;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Goals viewable by authenticated" ON public.goals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own goals" ON public.goals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own goals" ON public.goals FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own goals" ON public.goals FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========== SEALED POSTS ===========
CREATE TABLE public.sealed_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL,
  text_content TEXT,
  media_path TEXT,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sealed_posts_goal_idx ON public.sealed_posts(goal_id);
CREATE INDEX sealed_posts_user_idx ON public.sealed_posts(user_id);
GRANT SELECT, INSERT, DELETE ON public.sealed_posts TO authenticated;
GRANT ALL ON public.sealed_posts TO service_role;
ALTER TABLE public.sealed_posts ENABLE ROW LEVEL SECURITY;

-- Helper: is goal revealed?
CREATE OR REPLACE FUNCTION public.is_goal_revealed(_goal_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.goals WHERE id = _goal_id AND deadline <= now());
$$;

-- Anyone can SEE that a post exists (row metadata) but text_content/media stay sealed in app code.
-- Actual reveal check is in app: text_content + media URL are only returned for revealed goals.
CREATE POLICY "Posts metadata viewable by authenticated" ON public.sealed_posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own posts on own goals" ON public.sealed_posts FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.goals WHERE id = goal_id AND user_id = auth.uid() AND deadline > now())
  );
CREATE POLICY "Users delete own unrevealed posts" ON public.sealed_posts FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND NOT public.is_goal_revealed(goal_id));

-- =========== HYPE REACTIONS ===========
CREATE TABLE public.hype_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.sealed_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id, reaction)
);
CREATE INDEX hype_post_idx ON public.hype_reactions(post_id);
GRANT SELECT, INSERT, DELETE ON public.hype_reactions TO authenticated;
GRANT ALL ON public.hype_reactions TO service_role;
ALTER TABLE public.hype_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hype viewable by authenticated" ON public.hype_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users hype as self" ON public.hype_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users unhype own" ON public.hype_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========== FOLLOWS ===========
CREATE TABLE public.follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  followee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)
);
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows viewable by authenticated" ON public.follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users follow as self" ON public.follows FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users unfollow own" ON public.follows FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- =========== NOTIFICATIONS ===========
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications(user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Notifications viewable by recipient" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Notifications updatable by recipient" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "System inserts notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);

-- =========== STORAGE BUCKET ===========
INSERT INTO storage.buckets (id, name, public)
VALUES ('sealed-media', 'sealed-media', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload to own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'sealed-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users view own sealed media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'sealed-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own sealed media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'sealed-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- =========== REALTIME ===========
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sealed_posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.hype_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
