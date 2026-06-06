
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION public.reset_inactive_streaks()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  affected integer;
BEGIN
  PERFORM set_config('app.bypass_metrics_guard', 'on', true);

  WITH updated AS (
    UPDATE public.profiles
    SET streak = 0
    WHERE streak > 0
      AND (last_seal_date IS NULL OR last_seal_date < (now() AT TIME ZONE 'utc')::date - INTERVAL '1 day')
      AND (streak_freeze_used_at IS NULL OR streak_freeze_used_at < now() - INTERVAL '24 hours')
    RETURNING 1
  )
  SELECT count(*) INTO affected FROM updated;

  RETURN affected;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reset_inactive_streaks() FROM anon, authenticated, public;

-- Remove any previous schedule with this name, then re-schedule hourly
DO $$
BEGIN
  PERFORM cron.unschedule('reset-inactive-streaks-hourly');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'reset-inactive-streaks-hourly',
  '0 * * * *',
  $$ SELECT public.reset_inactive_streaks(); $$
);
