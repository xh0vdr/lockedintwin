
-- 1. Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 2. Security definer role checker
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 3. Admin override policies on every user-data table

-- profiles
CREATE POLICY "Admins update any profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete any profile" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Allow admins to bypass the metric-protection trigger
CREATE OR REPLACE FUNCTION public.protect_profile_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.vault_score := OLD.vault_score;
    NEW.streak := OLD.streak;
  END IF;
  RETURN NEW;
END;
$$;

-- goals
CREATE POLICY "Admins update any goal" ON public.goals
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete any goal" ON public.goals
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- sealed_posts (override deadline guard)
CREATE POLICY "Admins delete any sealed post" ON public.sealed_posts
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- friend_requests
CREATE POLICY "Admins delete any friend request" ON public.friend_requests
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update any friend request" ON public.friend_requests
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- hype_reactions
CREATE POLICY "Admins delete any hype" ON public.hype_reactions
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- follows
CREATE POLICY "Admins delete any follow" ON public.follows
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- notifications
CREATE POLICY "Admins view any notification" ON public.notifications
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update any notification" ON public.notifications
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
