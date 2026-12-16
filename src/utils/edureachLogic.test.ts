import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  computeCompletionStatus,
  deriveInitials,
  filterLearningResources,
  filterScholarships,
  formatDeadlineLabel,
  isScholarshipExpired,
  resolveSessionState,
  resolveStageAfterAuthChange,
  sanitizeHttpUrl,
  sortScholarshipsByDeadline,
  truncateForBlueprint,
  validateLoginForm,
  validateProfileUpdate,
  validateRegistrationForm,
} from './edureachLogic';
import { DEMO_LEARNING_RESOURCES, DEMO_SCHOLARSHIPS } from '../data/demoData';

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

test('validateProfileUpdate enforces Supabase profile field bounds', () => {
  const err = validateProfileUpdate({
    fullName: 'X',
    phoneNumber: '1'.repeat(35),
    institution: 'A'.repeat(150),
    department: 'D'.repeat(130),
    courseOfStudy: 'Computer Science',
    academicLevel: 'Undergraduate',
    stateOfOrigin: 'S'.repeat(90),
  });
  assert.ok(err.fullName);
  assert.ok(err.phoneNumber);
  assert.ok(err.institution);
  assert.ok(err.department);
  assert.ok(err.stateOfOrigin);
  assert.equal(err.courseOfStudy, undefined);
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
  assert.ok(zamfara.some((s) => s.id === 'sch-aa-yari-zamfara'));

  const activeOnly = filterScholarships(DEMO_SCHOLARSHIPS, { hideExpired: true });
  assert.ok(!activeOnly.some((s) => s.id === 'sch-daad-research'));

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
