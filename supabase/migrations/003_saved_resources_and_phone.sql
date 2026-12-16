-- Incremental migration for projects that already applied 001_initial_schema.sql
-- Adds profiles.phone_number and the saved_resources table with strict RLS.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone_number TEXT NOT NULL DEFAULT '' CHECK (char_length(phone_number) <= 30);

CREATE TABLE IF NOT EXISTS public.saved_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.learning_resources(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_resources_user_id ON public.saved_resources(user_id);

ALTER TABLE public.saved_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own saved resources" ON public.saved_resources;
CREATE POLICY "Students view own saved resources"
  ON public.saved_resources FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students insert own saved resources" ON public.saved_resources;
CREATE POLICY "Students insert own saved resources"
  ON public.saved_resources FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students delete own saved resources" ON public.saved_resources;
CREATE POLICY "Students delete own saved resources"
  ON public.saved_resources FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Backfill any existing saved resources marked in learning_progress
INSERT INTO public.saved_resources (user_id, resource_id)
SELECT user_id, resource_id
FROM public.learning_progress
WHERE is_saved = true
ON CONFLICT (user_id, resource_id) DO NOTHING;
