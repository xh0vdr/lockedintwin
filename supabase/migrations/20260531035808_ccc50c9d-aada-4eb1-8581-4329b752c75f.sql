ALTER TABLE public.sealed_posts ADD COLUMN media_paths text[] NOT NULL DEFAULT '{}';

-- Backfill from existing single media_path
UPDATE public.sealed_posts SET media_paths = ARRAY[media_path] WHERE media_path IS NOT NULL AND (media_paths IS NULL OR array_length(media_paths,1) IS NULL);