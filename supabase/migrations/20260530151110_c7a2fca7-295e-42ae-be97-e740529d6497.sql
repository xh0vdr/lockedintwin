
-- =============== daily_reactions ===============
CREATE TABLE IF NOT EXISTS public.daily_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  user_id uuid NOT NULL,
  reaction text NOT NULL CHECK (reaction IN ('fire','heart','clap','eyes')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id, reaction)
);

GRANT SELECT, INSERT, DELETE ON public.daily_reactions TO authenticated;
GRANT ALL ON public.daily_reactions TO service_role;

ALTER TABLE public.daily_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Daily reactions viewable by authenticated"
  ON public.daily_reactions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users react as self"
  ON public.daily_reactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users unreact own"
  ON public.daily_reactions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins delete any daily reaction"
  ON public.daily_reactions FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- =============== notify helpers ===============

-- Insert a notification for every friend of a given user.
CREATE OR REPLACE FUNCTION public.notify_friends(
  _author uuid,
  _type text,
  _data jsonb
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, data)
  SELECT DISTINCT
    CASE WHEN fr.sender_id = _author THEN fr.receiver_id ELSE fr.sender_id END,
    _type,
    _data
  FROM public.friend_requests fr
  WHERE fr.status = 'accepted'
    AND (fr.sender_id = _author OR fr.receiver_id = _author);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.notify_friends(uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_friends(uuid, text, jsonb) TO service_role;

-- ---- sealed_posts: notify friends; differentiate "added to seal"
CREATE OR REPLACE FUNCTION public.on_sealed_post_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prior_count int;
  g_title text;
  author_username text;
BEGIN
  SELECT count(*) INTO prior_count FROM public.sealed_posts WHERE goal_id = NEW.goal_id AND id <> NEW.id;
  SELECT title INTO g_title FROM public.goals WHERE id = NEW.goal_id;
  SELECT username INTO author_username FROM public.profiles WHERE id = NEW.user_id;

  PERFORM public.notify_friends(
    NEW.user_id,
    CASE WHEN prior_count > 0 THEN 'friend_added_to_seal' ELSE 'friend_sealed' END,
    jsonb_build_object(
      'goal_id', NEW.goal_id,
      'goal_title', g_title,
      'post_id', NEW.id,
      'actor_id', NEW.user_id,
      'actor_username', author_username
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sealed_post_notify ON public.sealed_posts;
CREATE TRIGGER trg_sealed_post_notify
  AFTER INSERT ON public.sealed_posts
  FOR EACH ROW EXECUTE FUNCTION public.on_sealed_post_insert();

-- ---- daily_posts: notify friends
CREATE OR REPLACE FUNCTION public.on_daily_post_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  author_username text;
BEGIN
  SELECT username INTO author_username FROM public.profiles WHERE id = NEW.user_id;
  PERFORM public.notify_friends(
    NEW.user_id,
    'friend_daily',
    jsonb_build_object(
      'post_id', NEW.id,
      'actor_id', NEW.user_id,
      'actor_username', author_username
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_daily_post_notify ON public.daily_posts;
CREATE TRIGGER trg_daily_post_notify
  AFTER INSERT ON public.daily_posts
  FOR EACH ROW EXECUTE FUNCTION public.on_daily_post_insert();

-- ---- daily_comments: notify post owner
CREATE OR REPLACE FUNCTION public.on_daily_comment_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
  actor_username text;
BEGIN
  SELECT user_id INTO owner_id FROM public.daily_posts WHERE id = NEW.post_id;
  IF owner_id IS NULL OR owner_id = NEW.user_id THEN RETURN NEW; END IF;
  SELECT username INTO actor_username FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications (user_id, type, data)
  VALUES (owner_id, 'daily_comment', jsonb_build_object(
    'post_id', NEW.post_id,
    'actor_id', NEW.user_id,
    'actor_username', actor_username,
    'body', left(NEW.body, 120)
  ));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_daily_comment_notify ON public.daily_comments;
CREATE TRIGGER trg_daily_comment_notify
  AFTER INSERT ON public.daily_comments
  FOR EACH ROW EXECUTE FUNCTION public.on_daily_comment_insert();

-- ---- daily_reactions: notify post owner
CREATE OR REPLACE FUNCTION public.on_daily_reaction_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner_id uuid;
  actor_username text;
BEGIN
  SELECT user_id INTO owner_id FROM public.daily_posts WHERE id = NEW.post_id;
  IF owner_id IS NULL OR owner_id = NEW.user_id THEN RETURN NEW; END IF;
  SELECT username INTO actor_username FROM public.profiles WHERE id = NEW.user_id;
  INSERT INTO public.notifications (user_id, type, data)
  VALUES (owner_id, 'daily_reaction', jsonb_build_object(
    'post_id', NEW.post_id,
    'actor_id', NEW.user_id,
    'actor_username', actor_username,
    'reaction', NEW.reaction
  ));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_daily_reaction_notify ON public.daily_reactions;
CREATE TRIGGER trg_daily_reaction_notify
  AFTER INSERT ON public.daily_reactions
  FOR EACH ROW EXECUTE FUNCTION public.on_daily_reaction_insert();

-- ---- friend_requests: notify receiver on insert, sender on accept
CREATE OR REPLACE FUNCTION public.on_friend_request_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_username text;
BEGIN
  IF NEW.status <> 'pending' THEN RETURN NEW; END IF;
  SELECT username INTO sender_username FROM public.profiles WHERE id = NEW.sender_id;
  INSERT INTO public.notifications (user_id, type, data)
  VALUES (NEW.receiver_id, 'friend_request', jsonb_build_object(
    'request_id', NEW.id,
    'actor_id', NEW.sender_id,
    'actor_username', sender_username
  ));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_friend_request_notify ON public.friend_requests;
CREATE TRIGGER trg_friend_request_notify
  AFTER INSERT ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.on_friend_request_insert();

CREATE OR REPLACE FUNCTION public.on_friend_request_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  receiver_username text;
BEGIN
  IF NEW.status = 'accepted' AND OLD.status <> 'accepted' THEN
    SELECT username INTO receiver_username FROM public.profiles WHERE id = NEW.receiver_id;
    INSERT INTO public.notifications (user_id, type, data)
    VALUES (NEW.sender_id, 'friend_accepted', jsonb_build_object(
      'request_id', NEW.id,
      'actor_id', NEW.receiver_id,
      'actor_username', receiver_username
    ));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_friend_request_update_notify ON public.friend_requests;
CREATE TRIGGER trg_friend_request_update_notify
  AFTER UPDATE ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.on_friend_request_update();

-- =============== push dispatch ===============
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.on_notification_send_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://project--5ee1c64b-ad3c-46a5-9a1c-4dd9a0d59009.lovable.app/api/public/hooks/send-push',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpcGFqZWdtZGt3cmxscHNvZGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MDM4OTYsImV4cCI6MjA5NTQ3OTg5Nn0.4eLUsA7_mfqpaMDpqv4Nr-oA16MH1DBCSEzV1J3TdX8"}'::jsonb,
    body := jsonb_build_object('notification_id', NEW.id)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_send_push ON public.notifications;
CREATE TRIGGER trg_notifications_send_push
  AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.on_notification_send_push();

-- =============== cron: streak warning ===============
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Unschedule if present (idempotent re-run)
DO $$
BEGIN
  PERFORM cron.unschedule('streak-warning-hourly');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'streak-warning-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://project--5ee1c64b-ad3c-46a5-9a1c-4dd9a0d59009.lovable.app/api/public/hooks/streak-warning',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpcGFqZWdtZGt3cmxscHNvZGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MDM4OTYsImV4cCI6MjA5NTQ3OTg5Nn0.4eLUsA7_mfqpaMDpqv4Nr-oA16MH1DBCSEzV1J3TdX8"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
