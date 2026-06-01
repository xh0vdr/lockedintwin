CREATE OR REPLACE FUNCTION public.on_notification_send_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  cron_secret text;
BEGIN
  SELECT decrypted_secret INTO cron_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF cron_secret IS NULL THEN
    -- Secret not configured yet; skip push silently rather than leaking via 403 loop
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://project--5ee1c64b-ad3c-46a5-9a1c-4dd9a0d59009.lovable.app/api/public/hooks/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpcGFqZWdtZGt3cmxscHNvZGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MDM4OTYsImV4cCI6MjA5NTQ3OTg5Nn0.4eLUsA7_mfqpaMDpqv4Nr-oA16MH1DBCSEzV1J3TdX8',
      'x-cron-secret', cron_secret
    ),
    body := jsonb_build_object('notification_id', NEW.id)
  );
  RETURN NEW;
END;
$function$;