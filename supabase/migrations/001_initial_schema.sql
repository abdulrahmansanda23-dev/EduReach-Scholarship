-- EduReach Supabase PostgreSQL Schema & Row Level Security Migration
-- Phase 2: 8 Core Tables, Indexes, Foreign Keys, Triggers, and Hardened RLS Policies

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles table linked to Supabase Auth
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL UNIQUE CHECK (char_length(email) BETWEEN 3 AND 160),
  phone_number TEXT NOT NULL DEFAULT '' CHECK (char_length(phone_number) <= 30),
  avatar_url TEXT DEFAULT '',
  institution TEXT NOT NULL DEFAULT 'Partner University' CHECK (char_length(institution) <= 140),
  department TEXT NOT NULL DEFAULT '' CHECK (char_length(department) <= 120),
  course_of_study TEXT NOT NULL DEFAULT 'General Studies' CHECK (char_length(course_of_study) <= 120),
  academic_level TEXT NOT NULL DEFAULT 'Undergraduate' CHECK (academic_level IN ('High School', 'Undergraduate', 'Postgraduate', 'Doctoral')),
  state_of_origin TEXT NOT NULL DEFAULT '' CHECK (char_length(state_of_origin) <= 80),
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. User Roles table (strict server-managed RBAC; never client-writable)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- 3. Scholarships table
CREATE TABLE IF NOT EXISTS public.scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  sponsor TEXT NOT NULL CHECK (char_length(sponsor) BETWEEN 2 AND 140),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 3000),
  eligibility_requirements TEXT[] NOT NULL DEFAULT '{}',
  eligibility_level TEXT NOT NULL DEFAULT 'Undergraduate' CHECK (eligibility_level IN ('High School', 'Undergraduate', 'Postgraduate', 'Doctoral', 'All Levels')),
  category TEXT NOT NULL CHECK (char_length(category) BETWEEN 2 AND 60),
  funding_type TEXT NOT NULL DEFAULT 'Full Tuition + Stipend' CHECK (char_length(funding_type) <= 60),
  amount TEXT NOT NULL DEFAULT 'Full Tuition' CHECK (char_length(amount) <= 80),
  location TEXT NOT NULL DEFAULT 'Nigeria' CHECK (char_length(location) <= 100),
  opening_date DATE NOT NULL DEFAULT CURRENT_DATE,
  application_deadline DATE NOT NULL,
  application_url TEXT NOT NULL CHECK (char_length(application_url) <= 500),
  image_url TEXT DEFAULT '',
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Saved Scholarships table
CREATE TABLE IF NOT EXISTS public.saved_scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scholarship_id UUID NOT NULL REFERENCES public.scholarships(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, scholarship_id)
);

-- 5. Learning Resources table
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  category TEXT NOT NULL CHECK (char_length(category) BETWEEN 2 AND 60),
  instructor TEXT NOT NULL CHECK (char_length(instructor) BETWEEN 2 AND 100),
  thumbnail_url TEXT DEFAULT '',
  resource_url TEXT DEFAULT '',
  resource_type TEXT NOT NULL DEFAULT 'Course' CHECK (resource_type IN ('Course', 'Reading', 'Video')),
  level_label TEXT NOT NULL DEFAULT 'Beginner' CHECK (char_length(level_label) <= 40),
  duration TEXT NOT NULL DEFAULT '1h 00m' CHECK (char_length(duration) <= 40),
  lessons JSONB NOT NULL DEFAULT '[]'::jsonb,
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Learning Progress table
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.learning_resources(id) ON DELETE CASCADE,
  progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100),
  completion_status TEXT NOT NULL DEFAULT 'not_started' CHECK (completion_status IN ('not_started', 'in_progress', 'completed')),
  completed_lesson_ids TEXT[] NOT NULL DEFAULT '{}',
  is_saved BOOLEAN NOT NULL DEFAULT false,
  last_accessed TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

-- 7. Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 2 AND 500),
  category TEXT NOT NULL DEFAULT 'announcement' CHECK (category IN ('scholarship', 'deadline', 'learning', 'announcement', 'account')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Announcements table
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  summary TEXT NOT NULL CHECK (char_length(summary) BETWEEN 5 AND 600),
  target_tab TEXT NOT NULL DEFAULT 'scholarships' CHECK (target_tab IN ('home', 'scholarships', 'learning')),
  publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('draft', 'published')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Saved Learning Resources table
CREATE TABLE IF NOT EXISTS public.saved_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.learning_resources(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_scholarships_status_deadline ON public.scholarships(publication_status, application_deadline);
CREATE INDEX IF NOT EXISTS idx_scholarships_category ON public.scholarships(category);
CREATE INDEX IF NOT EXISTS idx_saved_scholarships_user_id ON public.saved_scholarships(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_resources_status_cat ON public.learning_resources(publication_status, category);
CREATE INDEX IF NOT EXISTS idx_saved_resources_user_id ON public.saved_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON public.announcements(publication_status, published_at DESC);

-- Helper: Trusted server-side admin check (bypasses RLS safely)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Trigger helper: auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_scholarships_updated_at ON public.scholarships;
CREATE TRIGGER trg_scholarships_updated_at
  BEFORE UPDATE ON public.scholarships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_learning_resources_updated_at ON public.learning_resources;
CREATE TRIGGER trg_learning_resources_updated_at
  BEFORE UPDATE ON public.learning_resources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_learning_progress_updated_at ON public.learning_progress;
CREATE TRIGGER trg_learning_progress_updated_at
  BEFORE UPDATE ON public.learning_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger: Provision profile and default 'student' role on auth.users signup
-- Never reads role from user_metadata so students cannot self-promote.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone_number,
    avatar_url,
    institution,
    department,
    course_of_study,
    academic_level,
    state_of_origin
  )
  VALUES (
    NEW.id,
    LEFT(COALESCE(NULLIF(TRIM(meta->>'full_name'), ''), 'EduReach Student'), 100),
    LEFT(COALESCE(NEW.email, ''), 160),
    LEFT(COALESCE(TRIM(meta->>'phone_number'), ''), 30),
    LEFT(COALESCE(meta->>'avatar_url', ''), 500),
    LEFT(COALESCE(NULLIF(TRIM(meta->>'institution'), ''), 'Partner University'), 140),
    LEFT(COALESCE(TRIM(meta->>'department'), ''), 120),
    LEFT(COALESCE(NULLIF(TRIM(meta->>'course_of_study'), ''), 'General Studies'), 120),
    CASE
      WHEN meta->>'academic_level' IN ('High School', 'Undergraduate', 'Postgraduate', 'Doctoral')
      THEN meta->>'academic_level'
      ELSE 'Undergraduate'
    END,
    LEFT(COALESCE(TRIM(meta->>'state_of_origin'), ''), 80)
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

-- Enable Row Level Security on ALL 9 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- RLS: profiles
CREATE POLICY "Students view own profile or admin views all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Students insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Students update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- RLS: user_roles (read own role only; block all client mutations)
CREATE POLICY "Users read own role or admin reads all"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Block client role escalation inserts"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK (false);

CREATE POLICY "Block client role escalation updates"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING (false);

CREATE POLICY "Block client role escalation deletes"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING (false);

-- RLS: scholarships
CREATE POLICY "Authenticated users read published scholarships or admin reads all"
  ON public.scholarships FOR SELECT
  TO authenticated
  USING (publication_status = 'published' OR public.is_admin());

CREATE POLICY "Only admins insert scholarships"
  ON public.scholarships FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins update scholarships"
  ON public.scholarships FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins delete scholarships"
  ON public.scholarships FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- RLS: saved_scholarships
CREATE POLICY "Students view own saved scholarships"
  ON public.saved_scholarships FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Students insert own saved scholarships"
  ON public.saved_scholarships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students delete own saved scholarships"
  ON public.saved_scholarships FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS: learning_resources
CREATE POLICY "Authenticated users read published learning resources or admin reads all"
  ON public.learning_resources FOR SELECT
  TO authenticated
  USING (publication_status = 'published' OR public.is_admin());

CREATE POLICY "Only admins insert learning resources"
  ON public.learning_resources FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins update learning resources"
  ON public.learning_resources FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins delete learning resources"
  ON public.learning_resources FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- RLS: saved_resources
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

-- RLS: learning_progress
CREATE POLICY "Students view own learning progress"
  ON public.learning_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Students insert own learning progress"
  ON public.learning_progress FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students update own learning progress"
  ON public.learning_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students delete own learning progress"
  ON public.learning_progress FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS: notifications
CREATE POLICY "Students view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Students update own notification read status"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.enforce_notification_read_only_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.user_id := OLD.user_id;
    NEW.title := OLD.title;
    NEW.message := OLD.message;
    NEW.category := OLD.category;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_read_only ON public.notifications;
CREATE TRIGGER trg_notifications_read_only
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_notification_read_only_update();

CREATE POLICY "Only admins create notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins delete notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- RLS: announcements
CREATE POLICY "Authenticated users read published announcements or admin reads all"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (publication_status = 'published' OR public.is_admin());

CREATE POLICY "Only admins insert announcements"
  ON public.announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins update announcements"
  ON public.announcements FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Only admins delete announcements"
  ON public.announcements FOR DELETE
  TO authenticated
  USING (public.is_admin());
