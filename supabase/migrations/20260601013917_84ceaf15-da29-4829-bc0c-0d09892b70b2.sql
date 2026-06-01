
-- Add a column to track last seal day for streak computation
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seal_date date;

-- Allow our trusted trigger to bypass the metrics guard via a per-tx GUC
CREATE OR REPLACE FUNCTION public.protect_profile_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('role', true) <> 'service_role'
     AND NOT public.has_role(auth.uid(), 'admin')
     AND coalesce(current_setting('app.bypass_metrics_guard', true), '') <> 'on' THEN
    NEW.vault_score := OLD.vault_score;
    NEW.streak := OLD.streak;
  END IF;
  RETURN NEW;
END;
$function$;

-- Trigger: on each new sealed post, bump vault_score; bump streak only on a new day
CREATE OR REPLACE FUNCTION public.on_sealed_post_update_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  last_day date;
  cur_streak integer;
  today date := (now() at time zone 'utc')::date;
  new_streak integer;
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);

  SELECT last_seal_date, streak INTO last_day, cur_streak
  FROM public.profiles WHERE id = NEW.user_id FOR UPDATE;

  IF last_day IS NULL THEN
    new_streak := 1;
  ELSIF last_day = today THEN
    new_streak := cur_streak; -- same day, streak unchanged
  ELSIF last_day = today - INTERVAL '1 day' THEN
    new_streak := cur_streak + 1;
  ELSE
    new_streak := 1; -- gap, reset
  END IF;

  UPDATE public.profiles
  SET vault_score = vault_score + 1,
      streak = new_streak,
      last_seal_date = today
  WHERE id = NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sealed_post_metrics ON public.sealed_posts;
CREATE TRIGGER trg_sealed_post_metrics
AFTER INSERT ON public.sealed_posts
FOR EACH ROW EXECUTE FUNCTION public.on_sealed_post_update_metrics();
