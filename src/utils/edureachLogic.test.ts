import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  canAssignAdminRole,
  canToggleAccountStatus,
  computeCompletionStatus,
  deriveInitials,
  extractYouTubeVideoId,
  filterAdminStudents,
  filterLearningResources,
  filterScholarships,
  formatDeadlineLabel,
  formatRoleLabel,
  formatStudentLevel,
  getRecentlyAddedResources,
  getYouTubeEmbedUrl,
  isAdminRole,
  isDirectVideoUrl,
  isScholarshipExpired,
  isSuperAdminRole,
  isUuid,
  isValidRecordId,
  LEARNING_CATEGORIES,
  mergeLearningCatalog,
  parseStorageObjectRef,
  resolveHighestRole,
  resolveSessionState,
  resolveStageAfterAuthChange,
  sanitizeCachedDemoProfile,
  sanitizeHttpUrl,
  sanitizeMediaUrl,
  sortScholarshipsByDeadline,
  truncateForBlueprint,
  validateApplicationStatement,
  validateChangePasswordForm,
  validateLoginForm,
  validateProfileUpdate,
  validateRegistrationForm,
  validateUploadFile,
} from './edureachLogic';
import { isForbiddenClientKey, resolveSupabaseConfig } from '../lib/supabaseConfig';
import {
  mapAnnouncementRow,
  mapApplicationRow,
  mapLearningResourceRow,
  mapNotificationRow,
  mapProfileRow,
  mapScholarshipRow,
} from '../services/supabaseMappers';
import type { StudentProfile } from '../types/edureach';
import { DEMO_LEARNING_RESOURCES, DEMO_SCHOLARSHIPS } from '../data/demoData';
import { LEARNING_RESOURCE_IDS, SCHOLARSHIP_IDS } from '../data/catalogIds';

test('validateLoginForm catches invalid email and short password', () => {
  const invalid = validateLoginForm('not-an-email', '123');
  assert.ok(invalid.email);
  assert.ok(invalid.password);

  const valid = validateLoginForm('student@university.edu', 'Secure123');
  assert.deepEqual(valid, {});
});

test('validateRegistrationForm validates full name, email, academic metadata, password strength, and confirmation', () => {
  const mismatch = validateRegistrationForm({
    fullName: 'Amina Bello',
    email: 'amina@edu.org',
    institution: 'Ahmadu Bello University',
    courseOfStudy: 'Computer Science',
    password: 'Password1',
    confirmPassword: 'Password2',
  });
  assert.equal(mismatch.confirmPassword, 'Passwords do not match.');

  const weak = validateRegistrationForm({
    fullName: 'A',
    email: 'amina@edu.org',
    phoneNumber: '9'.repeat(35),
    institution: '',
    courseOfStudy: '',
    password: 'onlyletters',
    confirmPassword: 'onlyletters',
  });
  assert.ok(weak.fullName);
  assert.ok(weak.phoneNumber);
  assert.ok(weak.institution);
  assert.ok(weak.courseOfStudy);
  assert.ok(weak.password);

  const ok = validateRegistrationForm({
    fullName: 'Amina Bello',
    email: 'amina@edu.org',
    phoneNumber: '+234 800 123 4567',
    institution: 'Usmanu Danfodiyo University',
    department: 'Computing',
    courseOfStudy: 'B.Sc. Computer Science',
    stateOfOrigin: 'Zamfara State',
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  assert.deepEqual(ok, {});
});

test('validateProfileUpdate enforces profile field bounds including faculty', () => {
  const err = validateProfileUpdate({
    fullName: 'X',
    phoneNumber: '1'.repeat(35),
    institution: 'A'.repeat(150),
    department: 'D'.repeat(130),
    faculty: 'F'.repeat(130),
    courseOfStudy: 'Computer Science',
    academicLevel: 'Undergraduate',
    stateOfOrigin: 'S'.repeat(90),
  });
  assert.ok(err.fullName);
  assert.ok(err.phoneNumber);
  assert.ok(err.institution);
  assert.ok(err.department);
  assert.ok(err.faculty);
  assert.ok(err.stateOfOrigin);
  assert.equal(err.courseOfStudy, undefined);
});

test('isValidRecordId and validateApplicationStatement guard record writes', () => {
  assert.equal(isValidRecordId('user_123-abc'), true);
  assert.equal(isValidRecordId('../users/admin'), false);
  assert.equal(isValidRecordId(''), false);

  assert.ok(validateApplicationStatement('too short'));
  assert.ok(validateApplicationStatement('a'.repeat(2005)));
  assert.equal(
    validateApplicationStatement('I am a final-year STEM student passionate about clean water engineering in rural Nigeria.'),
    null
  );
});

test('filterScholarships filters by query, category, eligibility, expired flag, and publication status', () => {
  const stem = filterScholarships(DEMO_SCHOLARSHIPS, {
    query: 'STEM',
    category: 'STEM',
    academicLevel: 'Undergraduate',
  });
  assert.ok(stem.length >= 2);
  assert.ok(stem.every((s) => s.category === 'STEM' && s.academicLevel === 'Undergraduate'));

  const zamfara = filterScholarships(DEMO_SCHOLARSHIPS, {
    eligibilityQuery: 'Zamfara',
  });
  assert.ok(zamfara.some((s) => s.id === SCHOLARSHIP_IDS['sch-aa-yari-zamfara']));

  const activeOnly = filterScholarships(DEMO_SCHOLARSHIPS, { hideExpired: true });
  assert.ok(!activeOnly.some((s) => s.id === SCHOLARSHIP_IDS['sch-daad-research']));

  const withDraft = [
    ...DEMO_SCHOLARSHIPS,
    {
      ...DEMO_SCHOLARSHIPS[0],
      id: 'sch-draft-hidden',
      publicationStatus: 'draft' as const,
    },
  ];
  const studentVisible = filterScholarships(withDraft, {});
  assert.ok(!studentVisible.some((s) => s.id === 'sch-draft-hidden'));

  const adminVisible = filterScholarships(withDraft, { includeUnpublished: true });
  assert.ok(adminVisible.some((s) => s.id === 'sch-draft-hidden'));

  const empty = filterScholarships(DEMO_SCHOLARSHIPS, { query: 'nonexistent-xyz-999' });
  assert.equal(empty.length, 0);

  // GPA filter: student with 2.8 GPA qualifies for 2.5 minGpa scholarship but not 3.5
  const gpa28 = filterScholarships(DEMO_SCHOLARSHIPS, { studentGpa: 2.8 });
  assert.ok(gpa28.some((s) => s.id === SCHOLARSHIP_IDS['sch-zamfara-state-scheme']));
  assert.ok(!gpa28.some((s) => s.id === SCHOLARSHIP_IDS['sch-aa-yari-zamfara']));

  // Major filter: Mathematics matches Global STEM Scholars + All Majors awards, excludes DAAD
  const mathMajors = filterScholarships(DEMO_SCHOLARSHIPS, { major: 'Mathematics' });
  assert.ok(mathMajors.some((s) => s.id === SCHOLARSHIP_IDS['sch-global-stem-2027']));
  assert.ok(!mathMajors.some((s) => s.id === SCHOLARSHIP_IDS['sch-daad-research']));

  // Deadline window filter: 30d window from 2027-02-01 includes Feb 10 & Feb 28 awards
  const within30d = filterScholarships(DEMO_SCHOLARSHIPS, {
    deadlineWindow: '30d',
    todayIso: '2027-02-01',
  });
  assert.ok(within30d.some((s) => s.id === SCHOLARSHIP_IDS['sch-zamfara-state-scheme']));
  assert.ok(!within30d.some((s) => s.id === SCHOLARSHIP_IDS['sch-edureach-merit']));
});

test('isScholarshipExpired, computeCompletionStatus, sanitizeHttpUrl, and deriveInitials behave safely', () => {
  assert.equal(isScholarshipExpired('2026-01-30', '2026-12-07'), true);
  assert.equal(isScholarshipExpired('2027-03-15', '2026-12-07'), false);

  assert.equal(computeCompletionStatus(0), 'not_started');
  assert.equal(computeCompletionStatus(45), 'in_progress');
  assert.equal(computeCompletionStatus(100), 'completed');

  assert.equal(sanitizeHttpUrl('https://www.unesco.org/en/education'), 'https://www.unesco.org/en/education');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('not-a-url'), '');

  assert.equal(deriveInitials('AA Yari Scholarship'), 'AY');
  assert.equal(deriveInitials('EduReach'), 'ED');
});

test('sortScholarshipsByDeadline orders earliest deadline first', () => {
  const sorted = sortScholarshipsByDeadline(DEMO_SCHOLARSHIPS);
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i - 1].deadline <= sorted[i].deadline);
  }
});

test('filterLearningResources filters by format, query, and publication status', () => {
  const videos = filterLearningResources(DEMO_LEARNING_RESOURCES, { format: 'Video' });
  assert.ok(videos.length >= 1);
  assert.ok(videos.every((r) => r.format === 'Video'));

  const withDraft = [
    ...DEMO_LEARNING_RESOURCES,
    { ...DEMO_LEARNING_RESOURCES[0], id: 'res-draft', publicationStatus: 'draft' as const },
  ];
  assert.ok(!filterLearningResources(withDraft, {}).some((r) => r.id === 'res-draft'));
});

test('calculateResourceProgress and calculateOverallProgress clamp and deduplicate lessons', () => {
  assert.equal(calculateResourceProgress(['a', 'a', 'b'], 4), 50);
  assert.equal(calculateResourceProgress(['a', 'b', 'c', 'd', 'e'], 4), 100);
  assert.equal(calculateResourceProgress([], 0), 0);

  const summary = calculateOverallProgress(DEMO_LEARNING_RESOURCES, {
    [DEMO_LEARNING_RESOURCES[0].id]: [
      DEMO_LEARNING_RESOURCES[0].lessons[0].id,
      DEMO_LEARNING_RESOURCES[0].lessons[1].id,
    ],
  });
  assert.equal(summary.completedLessons, 2);
  assert.ok(summary.overallPercent > 0 && summary.overallPercent < 100);
});

test('formatDeadlineLabel and truncateForBlueprint work deterministically', () => {
  assert.equal(formatDeadlineLabel('2027-03-15'), 'Mar 15, 2027');
  assert.equal(truncateForBlueprint('  hello world  ', 5), 'hello');
});

test('resolveSessionState and resolveStageAfterAuthChange manage authenticated and preview sessions', () => {
  assert.deepEqual(
    resolveSessionState({
      authReady: false,
      hasAuthenticatedUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    { authStatus: 'loading', isAuthenticated: false, isDemoSession: false }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasAuthenticatedUser: true,
      hasDemoSession: true,
      isAutostart: false,
    }),
    { authStatus: 'authenticated', isAuthenticated: true, isDemoSession: false }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasAuthenticatedUser: false,
      hasDemoSession: true,
      isAutostart: false,
    }),
    { authStatus: 'demo', isAuthenticated: true, isDemoSession: true }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasAuthenticatedUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    { authStatus: 'unauthenticated', isAuthenticated: false, isDemoSession: false }
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'main',
      hasAuthenticatedUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'auth'
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'onboarding',
      hasAuthenticatedUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'onboarding'
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'splash',
      hasAuthenticatedUser: true,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'main'
  );
});

test('media URL helpers extract YouTube IDs, detect direct video files, and safely sanitize local or HTTPS media paths', () => {
  assert.equal(sanitizeMediaUrl('/assets/illustrations/osi-model.svg'), '/assets/illustrations/osi-model.svg');
  assert.equal(sanitizeMediaUrl('/assets/../secret.txt'), '');
  assert.equal(sanitizeMediaUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeMediaUrl('https://www.youtube.com/watch?v=8mAITcNt710'), 'https://www.youtube.com/watch?v=8mAITcNt710');

  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=8mAITcNt710'), '8mAITcNt710');
  assert.equal(extractYouTubeVideoId('https://youtu.be/j9QmMEWmcfo?si=abc'), 'j9QmMEWmcfo');
  assert.equal(extractYouTubeVideoId('https://example.com/video.mp4'), null);

  assert.equal(
    getYouTubeEmbedUrl('https://www.youtube.com/watch?v=tHYis-DP0oU'),
    'https://www.youtube-nocookie.com/embed/tHYis-DP0oU?rel=0'
  );
  assert.equal(isDirectVideoUrl('https://cdn.example.com/lesson.mp4'), true);
  assert.equal(
    isDirectVideoUrl(
      'https://example.supabase.co/storage/v1/object/sign/learning-materials/vid?token=abc',
      'video/webm'
    ),
    true
  );
  assert.equal(isDirectVideoUrl('https://www.youtube.com/watch?v=tHYis-DP0oU', 'video/youtube'), false);
});

test('getRecentlyAddedResources and mergeLearningCatalog sort and merge curated media with remote records', () => {
  const recent = getRecentlyAddedResources(DEMO_LEARNING_RESOURCES, 4);
  assert.equal(recent.length, 4);
  assert.ok((recent[0].dateUploaded ?? '') >= (recent[1].dateUploaded ?? ''));

  const customVideo = {
    ...DEMO_LEARNING_RESOURCES[0],
    id: LEARNING_RESOURCE_IDS['vid-cs-intro'],
    title: 'Updated CS50 Lesson',
  };
  const merged = mergeLearningCatalog(DEMO_LEARNING_RESOURCES, [customVideo]);
  assert.equal(merged.filter((r) => r.id === LEARNING_RESOURCE_IDS['vid-cs-intro']).length, 1);
  assert.equal(merged.find((r) => r.id === LEARNING_RESOURCE_IDS['vid-cs-intro'])?.title, 'Updated CS50 Lesson');
  assert.equal(merged.length, DEMO_LEARNING_RESOURCES.length);
});

test('DEMO_LEARNING_RESOURCES contains all 5 categories, 31 verified videos, and verified local picture assets', () => {
  for (const cat of LEARNING_CATEGORIES) {
    const inCategory = filterLearningResources(DEMO_LEARNING_RESOURCES, { category: cat });
    assert.ok(inCategory.length >= 5, `Expected media resources in ${cat}`);
  }

  const videos = filterLearningResources(DEMO_LEARNING_RESOURCES, { format: 'Video' });
  assert.equal(videos.length, 31);
  for (const vid of videos) {
    assert.ok(vid.resourceUrl && extractYouTubeVideoId(vid.resourceUrl), `Invalid YouTube URL on ${vid.id}`);
    assert.ok(vid.thumbnailUrl?.startsWith('https://i.ytimg.com/vi/'), `Missing thumbnail on ${vid.id}`);
  }

  const pictures = filterLearningResources(DEMO_LEARNING_RESOURCES, { format: 'Picture' });
  assert.ok(pictures.length >= 15);
  for (const pic of pictures) {
    const picUrl = pic.resourceUrl ?? '';
    assert.ok(picUrl.startsWith('/assets/illustrations/'), `Expected illustration asset on ${pic.id}`);
    const assetPath = path.resolve(process.cwd(), 'public', picUrl.slice(1));
    assert.equal(fs.existsSync(assetPath), true, `Missing illustration file ${assetPath}`);
    if (picUrl.endsWith('.svg')) {
      const svgContent = fs.readFileSync(assetPath, 'utf8').trim();
      assert.ok(svgContent.includes('<svg') && svgContent.endsWith('</svg>'), `Malformed SVG root in ${picUrl}`);
      const withoutComments = svgContent.replace(/<!--[\s\S]*?-->/g, '');
      assert.equal(
        /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(withoutComments),
        false,
        `Unescaped ampersand found in ${picUrl}`
      );
    }
  }
});

test('validateRegistrationForm enforces extended profile fields and Terms agreement when requested', () => {
  const missing = validateRegistrationForm({
    fullName: 'Ibrahim Musa',
    email: 'ibrahim@edu.ng',
    phoneNumber: '',
    gender: 'x'.repeat(45),
    stateOfOrigin: '',
    institution: '',
    faculty: '',
    department: '',
    password: 'Password1',
    confirmPassword: 'Password1',
    acceptedTerms: false,
    requireExtendedProfile: true,
  });
  assert.ok(missing.phoneNumber);
  assert.ok(missing.gender);
  assert.ok(missing.stateOfOrigin);
  assert.ok(missing.institution);
  assert.ok(missing.faculty);
  assert.ok(missing.department);
  assert.ok(missing.acceptedTerms);
  assert.equal(missing.fullName, undefined);
  assert.equal(missing.email, undefined);

  const validWithBlankGender = validateRegistrationForm({
    fullName: 'Ibrahim Musa',
    email: 'ibrahim@edu.ng',
    phoneNumber: '+2348012345678',
    gender: '',
    stateOfOrigin: 'Zamfara',
    institution: 'Federal University Gusau',
    faculty: 'Science',
    department: 'Computer Science',
    password: 'Password1',
    confirmPassword: 'Password1',
    acceptedTerms: true,
    requireExtendedProfile: true,
  });
  assert.deepEqual(validWithBlankGender, {});

  const profileGenderErr = validateProfileUpdate({
    fullName: 'Ibrahim Musa',
    gender: 'g'.repeat(45),
    institution: 'Federal University Gusau',
    courseOfStudy: 'Computer Science',
    academicLevel: '300',
  });
  assert.ok(profileGenderErr.gender);
});

test('validateChangePasswordForm checks required fields, strength, uniqueness, and confirmation', () => {
  const empty = validateChangePasswordForm({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  assert.ok(empty.currentPassword);
  assert.ok(empty.newPassword);

  const weak = validateChangePasswordForm({
    currentPassword: 'OldPassword1',
    newPassword: 'onlyletters',
    confirmNewPassword: 'onlyletters',
  });
  assert.ok(weak.newPassword);

  const reused = validateChangePasswordForm({
    currentPassword: 'SamePassword1',
    newPassword: 'SamePassword1',
    confirmNewPassword: 'SamePassword1',
  });
  assert.ok(reused.newPassword);

  const mismatch = validateChangePasswordForm({
    currentPassword: 'OldPassword1',
    newPassword: 'NewPassword2',
    confirmNewPassword: 'NewPassword3',
  });
  assert.equal(mismatch.confirmNewPassword, 'Passwords do not match.');

  const ok = validateChangePasswordForm({
    currentPassword: 'OldPassword1',
    newPassword: 'NewPassword2',
    confirmNewPassword: 'NewPassword2',
  });
  assert.deepEqual(ok, {});
});

test('role and student level formatters classify and format values accurately', () => {
  assert.equal(isAdminRole('student'), false);
  assert.equal(isAdminRole('admin'), true);
  assert.equal(isAdminRole('super_admin'), true);
  assert.equal(isAdminRole(undefined), false);

  assert.equal(isSuperAdminRole('student'), false);
  assert.equal(isSuperAdminRole('admin'), false);
  assert.equal(isSuperAdminRole('super_admin'), true);

  assert.equal(formatRoleLabel('super_admin'), 'Super Admin');
  assert.equal(formatRoleLabel('admin'), 'Administrator');
  assert.equal(formatRoleLabel('student'), 'Student');
  assert.equal(formatRoleLabel(undefined), 'Student');

  assert.equal(formatStudentLevel('100'), '100 Level');
  assert.equal(formatStudentLevel('500'), '500 Level');
  assert.equal(formatStudentLevel('Other'), 'Other');
  assert.equal(formatStudentLevel('Undergraduate'), 'Undergraduate');
  assert.equal(formatStudentLevel(undefined), 'Not set');
});

test('filterAdminStudents filters by query, accountStatus, and role group', () => {
  const base: Omit<StudentProfile, 'uid' | 'fullName' | 'email' | 'role' | 'accountStatus'> = {
    institution: 'Federal University Gusau',
    faculty: 'Science',
    department: 'Computer Science',
    courseOfStudy: 'Computer Science',
    academicLevel: '300',
    stateOfOrigin: 'Zamfara',
    photoUrl: '',
    notificationsEnabled: true,
  };
  const accounts: StudentProfile[] = [
    { ...base, uid: 'u-1', fullName: 'Amina Bello', email: 'amina@edu.ng', role: 'student', accountStatus: 'active' },
    {
      ...base,
      uid: 'u-2',
      fullName: 'Yusuf Danjuma',
      email: 'yusuf@abu.edu.ng',
      institution: 'Ahmadu Bello University',
      faculty: 'Engineering',
      department: 'Civil Engineering',
      stateOfOrigin: 'Kaduna',
      role: 'student',
      accountStatus: 'suspended',
    },
    { ...base, uid: 'u-3', fullName: 'Fatima Sani', email: 'fatima@edu.ng', role: 'admin', accountStatus: 'active' },
    { ...base, uid: 'u-4', fullName: 'Abdulrahman Sanda', email: 'super@edu.ng', role: 'super_admin', accountStatus: 'active' },
  ];

  assert.equal(filterAdminStudents(accounts, { query: 'Amina' }).length, 1);
  assert.equal(filterAdminStudents(accounts, { query: 'abu.edu.ng' })[0]?.uid, 'u-2');
  assert.equal(filterAdminStudents(accounts, { query: 'Ahmadu Bello' })[0]?.uid, 'u-2');
  assert.equal(filterAdminStudents(accounts, { query: 'Engineering' })[0]?.uid, 'u-2');
  assert.equal(filterAdminStudents(accounts, { query: 'Civil' })[0]?.uid, 'u-2');
  assert.equal(filterAdminStudents(accounts, { query: 'Kaduna' })[0]?.uid, 'u-2');

  assert.deepEqual(
    filterAdminStudents(accounts, { status: 'suspended' }).map((s) => s.uid),
    ['u-2']
  );
  assert.deepEqual(
    filterAdminStudents(accounts, { status: 'active', role: 'student' }).map((s) => s.uid),
    ['u-1']
  );
  assert.deepEqual(
    filterAdminStudents(accounts, { role: 'admin' }).map((s) => s.uid),
    ['u-3', 'u-4']
  );
});

test('canToggleAccountStatus and canAssignAdminRole enforce Super Admin hierarchy and self-protection', () => {
  const student = { uid: 's1', role: 'student' as const };
  const adminA = { uid: 'a1', role: 'admin' as const };
  const adminB = { uid: 'a2', role: 'admin' as const };
  const superA = { uid: 'sa1', role: 'super_admin' as const };
  const superB = { uid: 'sa2', role: 'super_admin' as const };

  assert.equal(canToggleAccountStatus(student, student), false);
  assert.equal(canToggleAccountStatus(student, adminA), false);

  assert.equal(canToggleAccountStatus(adminA, adminA), false);
  assert.equal(canToggleAccountStatus(adminA, student), true);
  assert.equal(canToggleAccountStatus(adminA, adminB), false);
  assert.equal(canToggleAccountStatus(adminA, superA), false);

  assert.equal(canToggleAccountStatus(superA, superA), false);
  assert.equal(canToggleAccountStatus(superA, superB), false);
  assert.equal(canToggleAccountStatus(superA, student), true);
  assert.equal(canToggleAccountStatus(superA, adminA), true);

  assert.equal(canAssignAdminRole(student, student), false);
  assert.equal(canAssignAdminRole(adminA, student), false);
  assert.equal(canAssignAdminRole(adminA, adminB), false);
  assert.equal(canAssignAdminRole(superA, superA), false);
  assert.equal(canAssignAdminRole(superA, superB), false);
  assert.equal(canAssignAdminRole(superA, student), true);
  assert.equal(canAssignAdminRole(superA, adminA), true);
});

test('resolveSupabaseConfig fails closed on missing/invalid config, rejects secret keys, and restricts demo mode to dev', () => {
  const missingProd = resolveSupabaseConfig({ DEV: false });
  assert.equal(missingProd.isConfigured, false);
  assert.equal(missingProd.isDemoModeAllowed, false);
  assert.ok(missingProd.configError?.includes('VITE_SUPABASE_URL'));

  const missingDev = resolveSupabaseConfig({ DEV: true });
  assert.equal(missingDev.isConfigured, false);
  assert.equal(missingDev.isDemoModeAllowed, true);

  const disabledDevDemo = resolveSupabaseConfig({ DEV: true, VITE_ENABLE_DEMO_MODE: 'false' });
  assert.equal(disabledDevDemo.isDemoModeAllowed, false);

  const httpProd = resolveSupabaseConfig({
    DEV: false,
    VITE_SUPABASE_URL: 'http://example.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_123',
  });
  assert.equal(httpProd.isConfigured, false);

  const httpLocalDev = resolveSupabaseConfig({
    DEV: true,
    VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig',
  });
  assert.equal(httpLocalDev.isConfigured, true);
  assert.equal(httpLocalDev.url, 'http://127.0.0.1:54321');

  const secretKey = resolveSupabaseConfig({
    DEV: true,
    VITE_SUPABASE_URL: 'https://demo.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_should_never_be_in_browser',
  });
  assert.equal(secretKey.isConfigured, false);
  assert.ok(secretKey.configError?.includes('service_role'));

  const serviceRoleJwt =
    'eyJhbGciOiJIUzI1NiJ9.' +
    Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url') +
    '.sig';
  assert.equal(isForbiddenClientKey(serviceRoleJwt), true);
  assert.equal(isForbiddenClientKey('sb_publishable_public_key'), false);

  const validProd = resolveSupabaseConfig({
    DEV: false,
    VITE_SUPABASE_URL: 'https://demo.supabase.co/rest/v1',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_public_key',
  });
  assert.equal(validProd.isConfigured, true);
  assert.equal(validProd.url, 'https://demo.supabase.co');
  assert.equal(validProd.isDemoModeAllowed, false);
});

test('sanitizeCachedDemoProfile strips tampered role, status, uid, and unsafe URLs', () => {
  const fallback: StudentProfile = {
    uid: 'demo-student-01',
    fullName: 'Amina Musa',
    email: 'student@example.edu',
    institution: 'Partner University',
    department: 'Computer Science',
    courseOfStudy: 'B.Sc. Computer Science',
    academicLevel: 'Undergraduate',
    stateOfOrigin: 'Zamfara State',
    photoUrl: '/src/assets/images/student_avatar_1796640548978.jpg',
    notificationsEnabled: true,
    role: 'student',
    accountStatus: 'active',
    isDemoUser: true,
  };

  const sanitized = sanitizeCachedDemoProfile(
    {
      uid: '00000000-0000-0000-0000-000000000000',
      fullName: '  Zainab Ali  ',
      email: 'attacker@evil.test',
      role: 'super_admin',
      accountStatus: 'suspended',
      isDemoUser: false,
      academicLevel: '999',
      gender: 'InvalidGender',
      photoUrl: 'javascript:alert(1)',
    },
    fallback
  );

  assert.equal(sanitized.uid, 'demo-student-01');
  assert.equal(sanitized.fullName, 'Zainab Ali');
  assert.equal(sanitized.email, 'student@example.edu');
  assert.equal(sanitized.role, 'student');
  assert.equal(sanitized.accountStatus, 'active');
  assert.equal(sanitized.isDemoUser, true);
  assert.equal(sanitized.academicLevel, 'Undergraduate');
  assert.equal(sanitized.gender, '');
  assert.equal(sanitized.photoUrl, fallback.photoUrl);
});

test('parseStorageObjectRef, isUuid, resolveHighestRole, and validateUploadFile enforce bucket and RBAC contracts', () => {
  assert.equal(isUuid('11111111-1111-4111-8111-111111111111'), true);
  assert.equal(isUuid('sch-123'), false);

  assert.equal(resolveHighestRole([]), 'student');
  assert.equal(resolveHighestRole(['student', 'admin']), 'admin');
  assert.equal(resolveHighestRole(['admin', 'super_admin']), 'super_admin');

  assert.deepEqual(parseStorageObjectRef('avatars/uid-1/pic.png'), {
    bucket: 'avatars',
    path: 'uid-1/pic.png',
    isPrivate: true,
  });
  assert.deepEqual(parseStorageObjectRef('scholarship-images/banner.jpg'), {
    bucket: 'scholarship-images',
    path: 'banner.jpg',
    isPrivate: false,
  });
  assert.equal(parseStorageObjectRef('avatars/../other/pic.png'), null);
  assert.equal(parseStorageObjectRef('https://example.com/pic.png'), null);
  assert.equal(parseStorageObjectRef('unknown-bucket/file.png'), null);

  assert.equal(validateUploadFile({ type: 'image/png', size: 1024 }, 'avatars'), null);
  assert.ok(validateUploadFile({ type: 'image/svg+xml', size: 1024 }, 'learning-materials'));
  assert.ok(validateUploadFile({ type: 'image/png', size: 6 * 1024 * 1024 }, 'avatars'));
  assert.ok(validateUploadFile({ type: 'application/pdf', size: 0 }, 'applications'));
  assert.equal(validateUploadFile({ type: 'application/pdf', size: 500_000 }, 'applications'), null);
});

test('supabaseMappers transform database rows safely into domain entities', () => {
  const profile = mapProfileRow(
    {
      id: 'u-1',
      full_name: 'Musa Bello',
      email: 'musa@example.edu',
      academic_level: '300',
      account_status: 'suspended',
      avatar_url: 'javascript:alert(1)',
      notifications_enabled: false,
    },
    'admin'
  );
  assert.equal(profile.uid, 'u-1');
  assert.equal(profile.role, 'admin');
  assert.equal(profile.accountStatus, 'suspended');
  assert.equal(profile.photoUrl, '');
  assert.equal(profile.notificationsEnabled, false);
  assert.equal(profile.isDemoUser, false);

  const scholarship = mapScholarshipRow({
    id: SCHOLARSHIP_IDS['sch-global-stem-2027'],
    title: 'STEM Futures',
    sponsor: 'EduReach',
    description: 'Full tuition award',
    application_deadline: '2027-06-01',
    application_url: 'https://example.org/apply',
    min_gpa: '3.50',
    featured: true,
    publication_status: 'published',
  });
  assert.equal(scholarship.initials, 'SF');
  assert.equal(scholarship.minGpa, 3.5);
  assert.equal(scholarship.officialUrl, 'https://example.org/apply');

  const resource = mapLearningResourceRow({
    id: LEARNING_RESOURCE_IDS['vid-cs-intro'],
    title: 'Intro CS',
    description: 'Foundations',
    resource_type: 'Picture',
    instructor: 'EduReach',
    thumbnail_url: '/assets/illustrations/osi.svg',
    resource_url: 'learning-materials/file.png',
    is_available: true,
  }, undefined, 'https://demo.supabase.co/signed');
  assert.equal(resource.format, 'Picture');
  assert.equal(resource.resourceUrl, 'https://demo.supabase.co/signed');

  const ann = mapAnnouncementRow({
    id: 'a-1',
    title: 'New Cycle',
    summary: 'Applications are open.',
    target_tab: 'scholarships',
  });
  assert.equal(ann.actionTab, 'scholarships');

  const notif = mapNotificationRow(
    {
      id: 'n-1',
      title: 'Welcome',
      message: 'Hello student',
      category: 'account',
      is_read: false,
      created_at: '2026-01-01T00:00:00Z',
    },
    Date.parse('2026-01-01T00:05:00Z')
  );
  assert.equal(notif.read, false);
  assert.equal(notif.timeLabel, '5m ago');

  const app = mapApplicationRow({
    id: 'app-1',
    user_id: 'u-1',
    scholarship_id: scholarship.id,
    application_status: 'under_review',
    document_url: 'javascript:alert(1)',
    scholarships: { title: 'STEM Futures' },
  });
  assert.equal(app.applicationId, 'app-1');
  assert.equal(app.scholarshipTitle, 'STEM Futures');
  assert.equal(app.documentUrl, undefined);
});

