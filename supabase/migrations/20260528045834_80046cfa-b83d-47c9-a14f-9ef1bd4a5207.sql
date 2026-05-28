DROP TRIGGER IF EXISTS block_friend_request_to_admin_trg ON public.friend_requests;
DROP TRIGGER IF EXISTS block_friend_request_to_admin ON public.friend_requests;
DROP FUNCTION IF EXISTS public.block_friend_request_to_admin();