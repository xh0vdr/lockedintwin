
-- Prevent sending friend requests to admins
CREATE OR REPLACE FUNCTION public.block_friend_request_to_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(NEW.receiver_id, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Cannot send friend request to an admin';
  END IF;
  IF public.has_role(NEW.sender_id, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admins cannot send friend requests';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS block_friend_request_to_admin_trg ON public.friend_requests;
CREATE TRIGGER block_friend_request_to_admin_trg
BEFORE INSERT ON public.friend_requests
FOR EACH ROW EXECUTE FUNCTION public.block_friend_request_to_admin();

-- Expose admin user ids so clients can filter them out of search
CREATE OR REPLACE FUNCTION public.get_admin_user_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_user_ids() TO authenticated, anon;
