-- EduReach Supabase Migration 004: Unified Schema, Hardened RLS, Triggers & Storage
-- Safe to run on top of 001–003 (and fully idempotent if re-run).
-- Non-destructive: adds missing tables/columns/constraints without dropping user data.
--
-- Recommended: take a database snapshot before applying to a live project.

BEGIN;

-- ============================================================================
-- 1. Helper: safely drop all existing CHECK constraints on a given column
--    (avoids relying on PostgreSQL auto-generated constraint names from 001).
-- ============================================================================
CREATE OR REPLACE FUNCTION public._drop_column_check_constraints(
  p_table TEXT,
  p_column TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
    WHERE n.nspname = 'public'
      AND t.relname = p_table
      AND c.contype = 'c'
      AND a.attname = p_column
      AND array_length(c.conkey, 1) = 1
  LOOP
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', p_table, r.conname);
  END LOOP;
END;
$$;

-- ============================================================================
-- 2. Harden set_updated_at() with fixed search_path
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. New table: app_settings (non-sensitive platform flags; server-managed)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY CHECK (id IN ('auth')),
  registrations_open BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (id, registrations_open)
VALUES ('auth', true)
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. Update profiles (faculty, gender, account_status, expanded levels)
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS faculty TEXT NOT NULL DEFAULT '' CHECK (char_length(faculty) <= 120),
  ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT '' CHECK (gender IN ('', 'Male', 'Female', 'Prefer not to say')),
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended'));

-- Avoid hardcoded placeholder defaults on newly provisioned profiles
ALTER TABLE public.profiles
  ALTER COLUMN institution SET DEFAULT '',
  ALTER COLUMN course_of_study SET DEFAULT '';

-- Normalize NULL or invalid avatar_url values before tightening CHECK constraint
UPDATE public.profiles
SET avatar_url = ''
WHERE avatar_url IS NULL
   OR (
     avatar_url <> ''
     AND avatar_url !~* '^https?://'
     AND NOT (
       avatar_url ~ '^avatars/[0-9a-fA-F-]{36}/'
       AND position('..' IN avatar_url) = 0
       AND position(E'\\' IN avatar_url) = 0
     )
   );

ALTER TABLE public.profiles
  ALTER COLUMN avatar_url SET NOT NULL,
  ALTER COLUMN avatar_url SET DEFAULT '';

SELECT public._drop_column_check_constraints('profiles', 'academic_level');
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS chk_profiles_academic_level,
  ADD CONSTRAINT chk_profiles_academic_level CHECK (
    academic_level IN (
      '100', '200', '300', '400', '500', 'Other',
      'High School', 'Undergraduate', 'Postgraduate', 'Doctoral'
    )
  );

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS chk_profiles_avatar_url,
  ADD CONSTRAINT chk_profiles_avatar_url CHECK (
    char_length(avatar_url) <= 500
    AND (
      avatar_url = ''
      OR avatar_url ~* '^https?://'
      OR (
        avatar_url ~ '^avatars/[0-9a-fA-F-]{36}/'
        AND position('..' IN avatar_url) = 0
        AND position(E'\\' IN avatar_url) = 0
      )
    )
  );

CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);

-- ============================================================================
-- 5. Update user_roles (add super_admin tier)
-- ============================================================================
SELECT public._drop_column_check_constraints('user_roles', 'role');
ALTER TABLE public.user_roles
  DROP CONSTRAINT IF EXISTS chk_user_roles_role,
  ADD CONSTRAINT chk_user_roles_role CHECK (role IN ('student', 'admin', 'super_admin'));

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- ============================================================================
-- 6. Update scholarships (slug, requirements, min_gpa, eligible_majors, URL/date checks)
-- ============================================================================
ALTER TABLE public.scholarships
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS requirements TEXT NOT NULL DEFAULT '' CHECK (char_length(requirements) <= 3000),
  ADD COLUMN IF NOT EXISTS min_gpa NUMERIC(3, 2),
  ADD COLUMN IF NOT EXISTS eligible_majors TEXT[] NOT NULL DEFAULT '{}';

UPDATE public.scholarships
SET image_url = ''
WHERE image_url IS NULL
   OR (
     image_url <> ''
     AND image_url !~* '^https?://'
     AND NOT (
       image_url ~ '^(scholarship-images/|/assets/|/src/assets/)'
       AND position('..' IN image_url) = 0
       AND position(E'\\' IN image_url) = 0
     )
   );

UPDATE public.scholarships
SET opening_date = LEAST(opening_date, application_deadline)
WHERE opening_date > application_deadline;

UPDATE public.scholarships
SET min_gpa = NULL
WHERE min_gpa IS NOT NULL AND (min_gpa < 0 OR min_gpa > 5.0);

UPDATE public.scholarships
SET application_url = 'https://www.unesco.org/en/education'
WHERE application_url !~* '^https?://';

ALTER TABLE public.scholarships
  ALTER COLUMN image_url SET NOT NULL,
  ALTER COLUMN image_url SET DEFAULT '';

ALTER TABLE public.scholarships
  DROP CONSTRAINT IF EXISTS chk_scholarships_min_gpa,
  ADD CONSTRAINT chk_scholarships_min_gpa CHECK (min_gpa IS NULL OR (min_gpa >= 0 AND min_gpa <= 5.0)),
  DROP CONSTRAINT IF EXISTS chk_scholarships_dates,
  ADD CONSTRAINT chk_scholarships_dates CHECK (application_deadline >= opening_date),
  DROP CONSTRAINT IF EXISTS chk_scholarships_application_url,
  ADD CONSTRAINT chk_scholarships_application_url CHECK (application_url ~* '^https?://'),
  DROP CONSTRAINT IF EXISTS chk_scholarships_image_url,
  ADD CONSTRAINT chk_scholarships_image_url CHECK (
    char_length(image_url) <= 500
    AND (
      image_url = ''
      OR image_url ~* '^https?://'
      OR (
        image_url ~ '^(scholarship-images/|/assets/|/src/assets/)'
        AND position('..' IN image_url) = 0
        AND position(E'\\' IN image_url) = 0
      )
    )
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_scholarships_slug_unique
  ON public.scholarships(slug)
  WHERE slug IS NOT NULL;

-- ============================================================================
-- 7. Update learning_resources (Picture type, slug, metadata, URL checks)
-- ============================================================================
ALTER TABLE public.learning_resources
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS subject TEXT NOT NULL DEFAULT '' CHECK (char_length(subject) <= 120),
  ADD COLUMN IF NOT EXISTS file_type TEXT NOT NULL DEFAULT '' CHECK (char_length(file_type) <= 80),
  ADD COLUMN IF NOT EXISTS date_uploaded DATE,
  ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS unavailable_reason TEXT NOT NULL DEFAULT '' CHECK (char_length(unavailable_reason) <= 300);

SELECT public._drop_column_check_constraints('learning_resources', 'resource_type');
ALTER TABLE public.learning_resources
  DROP CONSTRAINT IF EXISTS chk_learning_resources_type,
  ADD CONSTRAINT chk_learning_resources_type CHECK (resource_type IN ('Course', 'Reading', 'Video', 'Picture'));

UPDATE public.learning_resources
SET thumbnail_url = ''
WHERE thumbnail_url IS NULL
   OR (
     thumbnail_url <> ''
     AND thumbnail_url !~* '^https?://'
     AND NOT (
       thumbnail_url ~ '^(learning-materials/|/assets/|/src/assets/)'
       AND position('..' IN thumbnail_url) = 0
       AND position(E'\\' IN thumbnail_url) = 0
     )
   );

UPDATE public.learning_resources
SET resource_url = ''
WHERE resource_url IS NULL
   OR (
     resource_url <> ''
     AND resource_url !~* '^https?://'
     AND NOT (
       resource_url ~ '^(learning-materials/|/assets/|/src/assets/)'
       AND position('..' IN resource_url) = 0
       AND position(E'\\' IN resource_url) = 0
     )
   );

ALTER TABLE public.learning_resources
  ALTER COLUMN thumbnail_url SET NOT NULL,
  ALTER COLUMN thumbnail_url SET DEFAULT '',
  ALTER COLUMN resource_url SET NOT NULL,
  ALTER COLUMN resource_url SET DEFAULT '';

ALTER TABLE public.learning_resources
  DROP CONSTRAINT IF EXISTS chk_learning_resources_thumbnail_url,
  ADD CONSTRAINT chk_learning_resources_thumbnail_url CHECK (
    char_length(thumbnail_url) <= 500
    AND (
      thumbnail_url = ''
      OR thumbnail_url ~* '^https?://'
      OR (
        thumbnail_url ~ '^(learning-materials/|/assets/|/src/assets/)'
        AND position('..' IN thumbnail_url) = 0
        AND position(E'\\' IN thumbnail_url) = 0
      )
    )
  ),
  DROP CONSTRAINT IF EXISTS chk_learning_resources_resource_url,
  ADD CONSTRAINT chk_learning_resources_resource_url CHECK (
    char_length(resource_url) <= 500
    AND (
      resource_url = ''
      OR resource_url ~* '^https?://'
      OR (
        resource_url ~ '^(learning-materials/|/assets/|/src/assets/)'
        AND position('..' IN resource_url) = 0
        AND position(E'\\' IN resource_url) = 0
      )
    )
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_resources_slug_unique
  ON public.learning_resources(slug)
  WHERE slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_learning_resources_type ON public.learning_resources(resource_type);

-- ============================================================================
-- 8. Update announcements (image_url)
-- ============================================================================
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

UPDATE public.announcements
SET image_url = ''
WHERE image_url IS NULL
   OR (
     image_url <> ''
     AND image_url !~* '^https?://'
     AND NOT (
       image_url ~ '^(scholarship-images/|/assets/|/src/assets/)'
       AND position('..' IN image_url) = 0
       AND position(E'\\' IN image_url) = 0
     )
   );

ALTER TABLE public.announcements
  DROP CONSTRAINT IF EXISTS chk_announcements_image_url,
  ADD CONSTRAINT chk_announcements_image_url CHECK (
    char_length(image_url) <= 500
    AND (
      image_url = ''
      OR image_url ~* '^https?://'
      OR (
        image_url ~ '^(scholarship-images/|/assets/|/src/assets/)'
        AND position('..' IN image_url) = 0
        AND position(E'\\' IN image_url) = 0
      )
    )
  );

-- ============================================================================
-- 9. New table: applications (in-app scholarship applications)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scholarship_id UUID NOT NULL REFERENCES public.scholarships(id) ON DELETE CASCADE,
  application_status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (application_status IN ('submitted', 'under_review', 'accepted', 'rejected')),
  statement TEXT NOT NULL DEFAULT '' CHECK (char_length(statement) <= 4000),
  document_url TEXT NOT NULL DEFAULT '' CHECK (
    char_length(document_url) <= 500
    AND (
      document_url = ''
      OR document_url ~* '^https?://'
      OR (
        document_url ~ '^applications/[0-9a-fA-F-]{36}/'
        AND position('..' IN document_url) = 0
        AND position(E'\\' IN document_url) = 0
      )
    )
  ),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, scholarship_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_scholarship_id ON public.applications(scholarship_id);
CREATE INDEX IF NOT EXISTS idx_applications_status_submitted ON public.applications(application_status, submitted_at DESC);

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 10. Trusted RBAC & account-status helper functions
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_not_suspended()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role IN ('admin', 'super_admin')
      AND p.account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'super_admin'
      AND p.account_status = 'active'
  );
$$;

-- ============================================================================
-- 11. Column-protection & email-sync triggers
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enforce_profile_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow server-side service_role / SQL Editor / internal email-sync trigger.
  IF auth.role() IN ('authenticated', 'anon')
     AND current_setting('app.internal_profile_sync', true) IS DISTINCT FROM 'on' THEN
    NEW.id := OLD.id;
    NEW.email := OLD.email;
    NEW.created_at := OLD.created_at;
    NEW.account_status := OLD.account_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_columns ON public.profiles;
CREATE TRIGGER trg_profiles_protect_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_protected_columns();

CREATE OR REPLACE FUNCTION public.sync_profile_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe_email TEXT;
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS NOT NULL THEN
    safe_email := LEFT(LOWER(TRIM(NEW.email)), 160);
    IF char_length(safe_email) >= 3 THEN
      PERFORM set_config('app.internal_profile_sync', 'on', true);
      UPDATE public.profiles
      SET email = safe_email
      WHERE id = NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_email();

-- Harden notification update trigger (respects active admin/super_admin and service_role)
CREATE OR REPLACE FUNCTION public.enforce_notification_read_only_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    NEW.user_id := OLD.user_id;
    NEW.title := OLD.title;
    NEW.message := OLD.message;
    NEW.category := OLD.category;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 12. Hardened handle_new_user() trigger (OAuth, short names, registration gate)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  app_meta JSONB := COALESCE(NEW.raw_app_meta_data, '{}'::jsonb);
  is_open BOOLEAN := true;
  raw_name TEXT;
  safe_email TEXT;
  raw_avatar TEXT;
  raw_level TEXT;
  raw_gender TEXT;
BEGIN
  -- Enforce admin registration gate unless explicitly bypassed via server-only app_metadata
  SELECT registrations_open INTO is_open
  FROM public.app_settings
  WHERE id = 'auth';

  IF COALESCE(is_open, true) = false
     AND COALESCE(app_meta->>'bypass_registration_gate', 'false') <> 'true' THEN
    RAISE EXCEPTION 'REGISTRATIONS_CLOSED: New student registrations are currently closed.';
  END IF;

  raw_name := COALESCE(
    NULLIF(TRIM(meta->>'full_name'), ''),
    NULLIF(TRIM(meta->>'name'), ''),
    ''
  );
  IF char_length(raw_name) < 2 THEN
    raw_name := 'EduReach Student';
  END IF;
  raw_name := LEFT(raw_name, 100);

  safe_email := LEFT(LOWER(TRIM(COALESCE(NEW.email, ''))), 160);
  IF char_length(safe_email) < 3 THEN
    safe_email := NEW.id::text || '@noemail.local';
  END IF;

  raw_avatar := LEFT(
    TRIM(COALESCE(NULLIF(meta->>'avatar_url', ''), NULLIF(meta->>'picture', ''), '')),
    500
  );
  IF raw_avatar !~* '^https?://' THEN
    raw_avatar := '';
  END IF;

  raw_level := TRIM(COALESCE(meta->>'academic_level', ''));
  IF raw_level NOT IN (
    '100', '200', '300', '400', '500', 'Other',
    'High School', 'Undergraduate', 'Postgraduate', 'Doctoral'
  ) THEN
    raw_level := 'Undergraduate';
  END IF;

  raw_gender := TRIM(COALESCE(meta->>'gender', ''));
  IF raw_gender NOT IN ('', 'Male', 'Female', 'Prefer not to say') THEN
    raw_gender := '';
  END IF;

  -- Never read role or account_status from raw_user_meta_data
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone_number,
    gender,
    avatar_url,
    institution,
    faculty,
    department,
    course_of_study,
    academic_level,
    state_of_origin,
    account_status
  )
  VALUES (
    NEW.id,
    raw_name,
    safe_email,
    LEFT(TRIM(COALESCE(meta->>'phone_number', '')), 30),
    raw_gender,
    raw_avatar,
    LEFT(TRIM(COALESCE(meta->>'institution', '')), 140),
    LEFT(TRIM(COALESCE(meta->>'faculty', '')), 120),
    LEFT(TRIM(COALESCE(meta->>'department', '')), 120),
    LEFT(TRIM(COALESCE(meta->>'course_of_study', '')), 120),
    raw_level,
    LEFT(TRIM(COALESCE(meta->>'state_of_origin', '')), 80),
    'active'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, category)
  VALUES (
    NEW.id,
    'Welcome to EduReach',
    'Complete your academic profile and bookmark scholarships to track deadlines.',
    'account'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 13. Notification fan-out triggers & broadcast RPC (replaces Firebase Functions)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.notify_on_announcement_published()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.publication_status = 'published'
     AND (TG_OP = 'INSERT' OR OLD.publication_status IS DISTINCT FROM 'published') THEN
    INSERT INTO public.notifications (user_id, title, message, category, is_read)
    SELECT
      p.id,
      LEFT(NEW.title, 140),
      LEFT(NEW.summary, 500),
      'announcement',
      false
    FROM public.profiles p
    WHERE p.account_status = 'active'
      AND p.notifications_enabled = true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_announcements_notify_published ON public.announcements;
CREATE TRIGGER trg_announcements_notify_published
  AFTER INSERT OR UPDATE OF publication_status ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_announcement_published();

CREATE OR REPLACE FUNCTION public.notify_on_application_status_changed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sch_title TEXT;
  status_label TEXT;
BEGIN
  IF OLD.application_status IS DISTINCT FROM NEW.application_status THEN
    SELECT COALESCE(title, 'your scholarship') INTO sch_title
    FROM public.scholarships
    WHERE id = NEW.scholarship_id;

    status_label := CASE NEW.application_status
      WHEN 'under_review' THEN 'Under Review'
      WHEN 'accepted' THEN 'Accepted'
      WHEN 'rejected' THEN 'Not Selected'
      ELSE 'Submitted'
    END;

    INSERT INTO public.notifications (user_id, title, message, category, is_read)
    VALUES (
      NEW.user_id,
      LEFT('Application Update: ' || status_label, 140),
      LEFT('Your application for ' || COALESCE(sch_title, 'a scholarship') || ' is now marked as ' || status_label || '.', 500),
      'scholarship',
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_notify_status ON public.applications;
CREATE TRIGGER trg_applications_notify_status
  AFTER UPDATE OF application_status ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_application_status_changed();

-- Set-based broadcast RPC (no 1,000-row PostgREST cap; service_role only)
CREATE OR REPLACE FUNCTION public.broadcast_active_notification(
  p_title TEXT,
  p_message TEXT,
  p_category TEXT DEFAULT 'announcement'
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_count INTEGER := 0;
  safe_category TEXT;
BEGIN
  safe_category := CASE
    WHEN p_category IN ('scholarship', 'deadline', 'learning', 'announcement', 'account')
    THEN p_category
    ELSE 'announcement'
  END;

  INSERT INTO public.notifications (user_id, title, message, category, is_read)
  SELECT
    p.id,
    LEFT(TRIM(p_title), 140),
    LEFT(TRIM(p_message), 500),
    safe_category,
    false
  FROM public.profiles p
  WHERE p.account_status = 'active'
    AND p.notifications_enabled = true;

  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.broadcast_active_notification(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.broadcast_active_notification(TEXT, TEXT, TEXT) TO service_role;

-- ============================================================================
-- 14. Enable RLS on all 11 tables & apply hardened, idempotent policies
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- app_settings
DROP POLICY IF EXISTS "Public read auth settings" ON public.app_settings;
CREATE POLICY "Public read auth settings"
  ON public.app_settings FOR SELECT
  TO anon, authenticated
  USING (id = 'auth');

DROP POLICY IF EXISTS "Block client app_settings writes" ON public.app_settings;
CREATE POLICY "Block client app_settings writes"
  ON public.app_settings FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "Block client app_settings updates" ON public.app_settings;
CREATE POLICY "Block client app_settings updates"
  ON public.app_settings FOR UPDATE
  TO anon, authenticated
  USING (false);

DROP POLICY IF EXISTS "Block client app_settings deletes" ON public.app_settings;
CREATE POLICY "Block client app_settings deletes"
  ON public.app_settings FOR DELETE
  TO anon, authenticated
  USING (false);

-- profiles (suspended users may read their OWN row so clients can detect suspension & sign out)
DROP POLICY IF EXISTS "Students view own profile or admin views all" ON public.profiles;
CREATE POLICY "Students view own profile or admin views all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Students insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Block direct profile inserts" ON public.profiles;
CREATE POLICY "Block direct profile inserts"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "Students update own profile" ON public.profiles;
CREATE POLICY "Students update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id AND public.is_not_suspended())
  WITH CHECK (auth.uid() = id AND public.is_not_suspended());

-- user_roles (never client-writable)
DROP POLICY IF EXISTS "Users read own role or admin reads all" ON public.user_roles;
CREATE POLICY "Users read own role or admin reads all"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Block client role escalation inserts" ON public.user_roles;
CREATE POLICY "Block client role escalation inserts"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "Block client role escalation updates" ON public.user_roles;
CREATE POLICY "Block client role escalation updates"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (false);

DROP POLICY IF EXISTS "Block client role escalation deletes" ON public.user_roles;
CREATE POLICY "Block client role escalation deletes"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (false);

-- scholarships
DROP POLICY IF EXISTS "Authenticated users read published scholarships or admin reads all" ON public.scholarships;
CREATE POLICY "Authenticated users read published scholarships or admin reads all"
  ON public.scholarships FOR SELECT
  TO authenticated
  USING ((publication_status = 'published' AND public.is_not_suspended()) OR public.is_admin());

DROP POLICY IF EXISTS "Only admins insert scholarships" ON public.scholarships;
CREATE POLICY "Only admins insert scholarships"
  ON public.scholarships FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins update scholarships" ON public.scholarships;
CREATE POLICY "Only admins update scholarships"
  ON public.scholarships FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins delete scholarships" ON public.scholarships;
CREATE POLICY "Only admins delete scholarships"
  ON public.scholarships FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- saved_scholarships
DROP POLICY IF EXISTS "Students view own saved scholarships" ON public.saved_scholarships;
CREATE POLICY "Students view own saved scholarships"
  ON public.saved_scholarships FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students insert own saved scholarships" ON public.saved_scholarships;
CREATE POLICY "Students insert own saved scholarships"
  ON public.saved_scholarships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students delete own saved scholarships" ON public.saved_scholarships;
CREATE POLICY "Students delete own saved scholarships"
  ON public.saved_scholarships FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

-- learning_resources
DROP POLICY IF EXISTS "Authenticated users read published learning resources or admin reads all" ON public.learning_resources;
CREATE POLICY "Authenticated users read published learning resources or admin reads all"
  ON public.learning_resources FOR SELECT
  TO authenticated
  USING ((publication_status = 'published' AND public.is_not_suspended()) OR public.is_admin());

DROP POLICY IF EXISTS "Only admins insert learning resources" ON public.learning_resources;
CREATE POLICY "Only admins insert learning resources"
  ON public.learning_resources FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins update learning resources" ON public.learning_resources;
CREATE POLICY "Only admins update learning resources"
  ON public.learning_resources FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins delete learning resources" ON public.learning_resources;
CREATE POLICY "Only admins delete learning resources"
  ON public.learning_resources FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- saved_resources
DROP POLICY IF EXISTS "Students view own saved resources" ON public.saved_resources;
CREATE POLICY "Students view own saved resources"
  ON public.saved_resources FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students insert own saved resources" ON public.saved_resources;
CREATE POLICY "Students insert own saved resources"
  ON public.saved_resources FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students delete own saved resources" ON public.saved_resources;
CREATE POLICY "Students delete own saved resources"
  ON public.saved_resources FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

-- learning_progress
DROP POLICY IF EXISTS "Students view own learning progress" ON public.learning_progress;
CREATE POLICY "Students view own learning progress"
  ON public.learning_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students insert own learning progress" ON public.learning_progress;
CREATE POLICY "Students insert own learning progress"
  ON public.learning_progress FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students update own learning progress" ON public.learning_progress;
CREATE POLICY "Students update own learning progress"
  ON public.learning_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended())
  WITH CHECK (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Students delete own learning progress" ON public.learning_progress;
CREATE POLICY "Students delete own learning progress"
  ON public.learning_progress FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended());

-- notifications
DROP POLICY IF EXISTS "Students view own notifications" ON public.notifications;
CREATE POLICY "Students view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((auth.uid() = user_id AND public.is_not_suspended()) OR public.is_admin());

DROP POLICY IF EXISTS "Students update own notification read status" ON public.notifications;
CREATE POLICY "Students update own notification read status"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND public.is_not_suspended())
  WITH CHECK (auth.uid() = user_id AND public.is_not_suspended());

DROP POLICY IF EXISTS "Only admins create notifications" ON public.notifications;
CREATE POLICY "Only admins create notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins delete notifications" ON public.notifications;
CREATE POLICY "Only admins delete notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- announcements
DROP POLICY IF EXISTS "Authenticated users read published announcements or admin reads all" ON public.announcements;
CREATE POLICY "Authenticated users read published announcements or admin reads all"
  ON public.announcements FOR SELECT
  TO authenticated
  USING ((publication_status = 'published' AND public.is_not_suspended()) OR public.is_admin());

DROP POLICY IF EXISTS "Only admins insert announcements" ON public.announcements;
CREATE POLICY "Only admins insert announcements"
  ON public.announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins update announcements" ON public.announcements;
CREATE POLICY "Only admins update announcements"
  ON public.announcements FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins delete announcements" ON public.announcements;
CREATE POLICY "Only admins delete announcements"
  ON public.announcements FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- applications
DROP POLICY IF EXISTS "Students view own applications or admin views all" ON public.applications;
CREATE POLICY "Students view own applications or admin views all"
  ON public.applications FOR SELECT
  TO authenticated
  USING ((auth.uid() = user_id AND public.is_not_suspended()) OR public.is_admin());

DROP POLICY IF EXISTS "Students submit own applications" ON public.applications;
CREATE POLICY "Students submit own applications"
  ON public.applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_not_suspended()
    AND application_status = 'submitted'
  );

DROP POLICY IF EXISTS "Only admins update applications" ON public.applications;
CREATE POLICY "Only admins update applications"
  ON public.applications FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Students withdraw submitted applications or admin deletes" ON public.applications;
CREATE POLICY "Students withdraw submitted applications or admin deletes"
  ON public.applications FOR DELETE
  TO authenticated
  USING (
    (auth.uid() = user_id AND public.is_not_suspended() AND application_status = 'submitted')
    OR public.is_admin()
  );

-- ============================================================================
-- 15. Backfill any legacy learning_progress.is_saved into saved_resources
-- ============================================================================
INSERT INTO public.saved_resources (user_id, resource_id)
SELECT user_id, resource_id
FROM public.learning_progress
WHERE is_saved = true
ON CONFLICT (user_id, resource_id) DO NOTHING;

-- ============================================================================
-- 16. Storage buckets & hardened policies (avatars private with signed URLs)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'scholarship-images',
    'scholarship-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'learning-materials',
    'learning-materials',
    false,
    52428800,
    ARRAY[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'text/plain'
    ]
  ),
  (
    'applications',
    'applications',
    false,
    10485760,
    ARRAY[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage: avatars (private; <uid>/... owned by active student or readable/removable by admin)
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users read own avatar or admin reads all" ON storage.objects;
CREATE POLICY "Users read own avatar or admin reads all"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      public.is_admin()
      OR ((storage.foldername(name))[1] = auth.uid()::text AND public.is_not_suspended())
    )
  );

DROP POLICY IF EXISTS "Students upload own avatar" ON storage.objects;
CREATE POLICY "Students upload own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  );

DROP POLICY IF EXISTS "Students update own avatar" ON storage.objects;
CREATE POLICY "Students update own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  );

DROP POLICY IF EXISTS "Students delete own avatar" ON storage.objects;
CREATE POLICY "Students delete own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      public.is_admin()
      OR ((storage.foldername(name))[1] = auth.uid()::text AND public.is_not_suspended())
    )
  );

-- Storage: scholarship-images (public catalog banners; admin write only)
DROP POLICY IF EXISTS "Authenticated read scholarship images" ON storage.objects;
DROP POLICY IF EXISTS "Public read scholarship images" ON storage.objects;
CREATE POLICY "Public read scholarship images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'scholarship-images');

DROP POLICY IF EXISTS "Admins manage scholarship images" ON storage.objects;
CREATE POLICY "Admins manage scholarship images"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'scholarship-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'scholarship-images' AND public.is_admin());

-- Storage: learning-materials (private; active student read, admin write)
DROP POLICY IF EXISTS "Authenticated download learning materials" ON storage.objects;
CREATE POLICY "Authenticated download learning materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND (public.is_not_suspended() OR public.is_admin())
  );

DROP POLICY IF EXISTS "Admins manage learning materials" ON storage.objects;
CREATE POLICY "Admins manage learning materials"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'learning-materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'learning-materials' AND public.is_admin());

-- Storage: applications (private; <uid>/... owned by active student, admin read/delete)
DROP POLICY IF EXISTS "Users read own application docs or admin reads all" ON storage.objects;
CREATE POLICY "Users read own application docs or admin reads all"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'applications'
    AND (
      public.is_admin()
      OR ((storage.foldername(name))[1] = auth.uid()::text AND public.is_not_suspended())
    )
  );

DROP POLICY IF EXISTS "Students upload own application docs" ON storage.objects;
CREATE POLICY "Students upload own application docs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'applications'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  );

DROP POLICY IF EXISTS "Students update own application docs" ON storage.objects;
CREATE POLICY "Students update own application docs"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'applications'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  )
  WITH CHECK (
    bucket_id = 'applications'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_not_suspended()
  );

DROP POLICY IF EXISTS "Students delete own application docs or admin deletes" ON storage.objects;
CREATE POLICY "Students delete own application docs or admin deletes"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'applications'
    AND (
      public.is_admin()
      OR ((storage.foldername(name))[1] = auth.uid()::text AND public.is_not_suspended())
    )
  );

-- ============================================================================
-- 17. Enable Supabase Realtime on public.notifications (idempotent)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'notifications'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
  END IF;
END;
$$;

-- Clean up temporary migration helper
DROP FUNCTION IF EXISTS public._drop_column_check_constraints(TEXT, TEXT);

COMMIT;

-- ============================================================================
-- One-time Super Admin bootstrap (run manually in Supabase SQL Editor AFTER
-- the administrator registers and confirms their email address):
--
--   INSERT INTO public.user_roles (user_id, role)
--   SELECT id, 'super_admin'
--   FROM auth.users
--   WHERE LOWER(email) = LOWER('<admin-email>@example.edu')
--   ON CONFLICT (user_id, role) DO NOTHING;
-- ============================================================================
