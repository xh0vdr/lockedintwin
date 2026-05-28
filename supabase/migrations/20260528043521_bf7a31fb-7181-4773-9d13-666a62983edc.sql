-- Add bonus_freezes column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bonus_freezes integer NOT NULL DEFAULT 0;

-- Update use_streak_freeze function to check bonus_freezes first
CREATE OR REPLACE FUNCTION public.use_streak_freeze()
RETURNS timestamp with time zone
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  last_used TIMESTAMPTZ;
  uid UUID := auth.uid();
  current_bonus integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT streak_freeze_used_at, bonus_freezes INTO last_used, current_bonus FROM public.profiles WHERE id = uid;
  
  -- Use bonus freeze first if available
  IF current_bonus > 0 THEN
    UPDATE public.profiles SET bonus_freezes = bonus_freezes - 1 WHERE id = uid;
    RETURN now();
  END IF;
  
  -- Fall back to weekly cooldown
  IF last_used IS NOT NULL AND last_used > now() - INTERVAL '7 days' THEN
    RAISE EXCEPTION 'freeze already used this week';
  END IF;
  
  UPDATE public.profiles SET streak_freeze_used_at = now() WHERE id = uid;
  RETURN now();
END;
$function$;
