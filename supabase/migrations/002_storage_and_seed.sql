-- EduReach Supabase Storage Buckets, Policies, and Initial Published Seed Data

-- 1. Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('scholarship-images', 'scholarship-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('learning-materials', 'learning-materials', false, 20971520, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'video/mp4'])
ON CONFLICT (id) DO NOTHING;

-- 2. Storage policies: avatars (students manage only their own folder <uid>/...)
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Students upload own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Students update own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Students delete own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Storage policies: scholarship-images (admin write only)
CREATE POLICY "Authenticated read scholarship images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'scholarship-images');

CREATE POLICY "Admins manage scholarship images"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'scholarship-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'scholarship-images' AND public.is_admin());

-- 4. Storage policies: learning-materials (authenticated read, admin write only)
CREATE POLICY "Authenticated download learning materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'learning-materials');

CREATE POLICY "Admins manage learning materials"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'learning-materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'learning-materials' AND public.is_admin());

-- 5. Initial published scholarships seed (idempotent)
INSERT INTO public.scholarships (
  id, title, sponsor, description, eligibility_requirements, eligibility_level,
  category, funding_type, amount, location, opening_date, application_deadline,
  application_url, publication_status, featured
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'AA Yari Scholarship For Zamfara Students',
    'AA Yari Educational Foundation',
    'Supports high-achieving undergraduate students from Zamfara State across Medicine, Engineering, Computer Science, and Education with full tuition and annual upkeep.',
    ARRAY[
      'Indigene of Zamfara State admitted into an accredited tertiary institution',
      'Minimum CGPA of 3.5 / 5.0 or equivalent admission merit score',
      'Personal statement outlining academic and community impact goals'
    ],
    'Undergraduate',
    'Undergraduate',
    'Full Tuition + Stipend',
    'Full Tuition + Living Allowance',
    'Nigeria & Partner Universities',
    '2026-10-01',
    '2027-03-15',
    'https://www.unesco.org/en/education',
    'published',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Zamfara State Scholarship Scheme',
    'Zamfara State Scholarship Board',
    'State-sponsored academic assistance scheme enabling students in public universities, polytechnics, and colleges of education to complete their degrees without financial disruption.',
    ARRAY[
      'Full-time student enrolled in an accredited Nigerian tertiary institution',
      'Verified academic transcript or admission letter',
      'State of Origin certificate and departmental endorsement'
    ],
    'Undergraduate',
    'STEM',
    'Tuition Waiver',
    'Annual Tuition Grant',
    'Nigeria',
    '2026-10-15',
    '2027-02-28',
    'https://sdgs.un.org/goals/goal4',
    'published',
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'EduReach Merit Scholarship',
    'EduReach SDG 4 Scholars Fund',
    'Awards tuition support, laptop stipends, and mentorship to motivated students championing peer education and digital literacy in their communities.',
    ARRAY[
      'Enrolled or accepted into an accredited undergraduate or postgraduate program',
      'Demonstrated academic merit and peer-mentorship involvement',
      'Two recommendation letters from faculty or community leaders'
    ],
    'Undergraduate',
    'Leadership',
    'Full Tuition + Stipend',
    '$12,000 / year',
    'Multi-Region Partner Universities',
    '2026-11-01',
    '2027-04-10',
    'https://www.unesco.org/en/education',
    'published',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Initial published learning resources seed
INSERT INTO public.learning_resources (
  id, title, description, category, instructor, resource_url, resource_type,
  level_label, duration, lessons, publication_status
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'Introduction to Computer Science',
    'Foundational computer science concepts covering computational thinking, binary logic, algorithms, and structured problem solving for new undergraduates.',
    'Computer Science',
    'Prof. Kenji Takahashi',
    'https://ocw.mit.edu/',
    'Course',
    'Beginner',
    '6h 20m',
    '[
      {"id":"cs-1","title":"Computational Thinking & Binary Foundations","duration":"30 min","type":"video","summary":"Understand how computers represent numbers, text, and logic using binary states.","content":"Every digital system decomposes complex problems into clear, repeatable steps."},
      {"id":"cs-2","title":"Variables, Control Flow & Functions","duration":"45 min","type":"reading","summary":"Write clean modular functions using conditionals, loops, and typed data.","content":"Functions encapsulate logic so programs stay readable and testable."}
    ]'::jsonb,
    'published'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Winning Scholarship Essays & Personal Statements',
    'Step-by-step framework for structuring compelling personal statements, articulating SDG impact, and avoiding common scholarship application pitfalls.',
    'Scholarship Prep',
    'Dr. Nadia Mensah',
    'https://sdgs.un.org/goals/goal4',
    'Course',
    'All Levels',
    '2h 15m',
    '[
      {"id":"essay-1","title":"Understanding Reviewer Rubrics","duration":"25 min","type":"video","summary":"Learn how scholarship committees score leadership, academic readiness, and clarity.","content":"Reviewers evaluate personal statements across three anchors: academic readiness, community leadership, and post-study impact."},
      {"id":"essay-2","title":"The Situation-Action-Impact Narrative Arc","duration":"35 min","type":"reading","summary":"Craft a crisp 500-word personal essay anchored in measurable outcomes.","content":"Open with a concrete academic challenge, detail your actions, and close with measurable outcomes."}
    ]'::jsonb,
    'published'
  )
ON CONFLICT (id) DO NOTHING;

-- 7. Initial announcements seed
INSERT INTO public.announcements (id, title, summary, target_tab, publication_status)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '2027 Zamfara & EduReach Merit Applications Open',
    'Apply for AA Yari Scholarship, Zamfara State Scholarship Scheme, and EduReach Merit Awards before deadlines.',
    'scholarships',
    'published'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'Introduction to Computer Science Course Live',
    'Start the beginner-friendly Computer Science module and track your lesson progress.',
    'learning',
    'published'
  )
ON CONFLICT (id) DO NOTHING;

-- NOTE: Promote an initial admin safely via SQL Editor using their registered email:
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin' FROM auth.users WHERE email = 'abdulrahmansanda23@gmail.com'
-- ON CONFLICT (user_id, role) DO NOTHING;
