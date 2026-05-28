
-- 1. Prevent users from self-awarding streak / vault_score via direct profile UPDATE
CREATE OR REPLACE FUNCTION public.protect_profile_metrics()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    NEW.vault_score := OLD.vault_score;
    NEW.streak := OLD.streak;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_profile_metrics ON public.profiles;
CREATE TRIGGER enforce_profile_metrics
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_metrics();

-- 2. Normalize existing usernames so the CHECK constraint can be applied
UPDATE public.profiles
SET username = 'user_' || substr(id::text, 1, 8)
WHERE username !~ '^[a-z0-9_]{3,30}$';

-- 3. Enforce username format at the database level
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS username_format;
ALTER TABLE public.profiles
  ADD CONSTRAINT username_format CHECK (username ~ '^[a-z0-9_]{3,30}$');

-- 4. Sanitize usernames in the signup trigger so invalid metadata can't bypass validation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  raw_username text := NEW.raw_user_meta_data->>'username';
  safe_username text;
BEGIN
  IF raw_username IS NOT NULL AND lower(raw_username) ~ '^[a-z0-9_]{3,30}$' THEN
    safe_username := lower(raw_username);
  ELSE
    safe_username := 'user_' || substr(NEW.id::text, 1, 8);
  END IF;

  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    safe_username,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$function$;
