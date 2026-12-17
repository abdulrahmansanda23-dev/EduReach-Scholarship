-- EduReach Supabase Migration 006 (DEFERRED): Drop legacy learning_progress.is_saved
--
-- WARNING: Do NOT apply this migration until BOTH the updated Web app and updated
-- Android app have shipped, passed QA, and read/write bookmarks exclusively via
-- public.saved_resources.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'learning_progress'
      AND column_name = 'is_saved'
  ) THEN
    INSERT INTO public.saved_resources (user_id, resource_id)
    SELECT user_id, resource_id
    FROM public.learning_progress
    WHERE is_saved = true
    ON CONFLICT (user_id, resource_id) DO NOTHING;

    ALTER TABLE public.learning_progress DROP COLUMN is_saved;
  END IF;
END;
$$;

COMMIT;
