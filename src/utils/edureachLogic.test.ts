import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  filterLearningResources,
  filterScholarships,
  formatDeadlineLabel,
  resolveSessionState,
  resolveStageAfterAuthChange,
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

test('validateRegistrationForm validates full name, email, password strength, and confirmation', () => {
  const mismatch = validateRegistrationForm({
    fullName: 'Amina Bello',
    email: 'amina@edu.org',
    password: 'Password1',
    confirmPassword: 'Password2',
  });
  assert.equal(mismatch.confirmPassword, 'Passwords do not match.');

  const weak = validateRegistrationForm({
    fullName: 'A',
    email: 'amina@edu.org',
    password: 'onlyletters',
    confirmPassword: 'onlyletters',
  });
  assert.ok(weak.fullName);
  assert.ok(weak.password);

  const ok = validateRegistrationForm({
    fullName: 'Amina Bello',
    email: 'amina@edu.org',
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  assert.deepEqual(ok, {});
});

test('validateProfileUpdate enforces blueprint string bounds', () => {
  const err = validateProfileUpdate({
    fullName: 'X',
    institution: 'A'.repeat(150),
    courseOfStudy: 'Computer Science',
    academicLevel: 'Undergraduate',
  });
  assert.ok(err.fullName);
  assert.ok(err.institution);
  assert.equal(err.courseOfStudy, undefined);
});

test('filterScholarships filters by query, category, and academic level', () => {
  const stem = filterScholarships(DEMO_SCHOLARSHIPS, {
    query: 'STEM',
    category: 'STEM',
    academicLevel: 'Undergraduate',
  });
  assert.ok(stem.length >= 2);
  assert.ok(stem.every((s) => s.category === 'STEM' && s.academicLevel === 'Undergraduate'));

  const empty = filterScholarships(DEMO_SCHOLARSHIPS, { query: 'nonexistent-xyz-999' });
  assert.equal(empty.length, 0);
});

test('sortScholarshipsByDeadline orders earliest deadline first', () => {
  const sorted = sortScholarshipsByDeadline(DEMO_SCHOLARSHIPS);
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i - 1].deadline <= sorted[i].deadline);
  }
});

test('filterLearningResources filters by format and query', () => {
  const videos = filterLearningResources(DEMO_LEARNING_RESOURCES, { format: 'Video' });
  assert.ok(videos.length >= 1);
  assert.ok(videos.every((r) => r.format === 'Video'));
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

test('resolveSessionState and resolveStageAfterAuthChange manage logged-in and demo sessions', () => {
  assert.deepEqual(
    resolveSessionState({
      authReady: false,
      hasFirebaseUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    { authStatus: 'loading', isAuthenticated: false, isDemoSession: false }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasFirebaseUser: true,
      hasDemoSession: true,
      isAutostart: false,
    }),
    { authStatus: 'authenticated', isAuthenticated: true, isDemoSession: false }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasFirebaseUser: false,
      hasDemoSession: true,
      isAutostart: false,
    }),
    { authStatus: 'demo', isAuthenticated: true, isDemoSession: true }
  );

  assert.deepEqual(
    resolveSessionState({
      authReady: true,
      hasFirebaseUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    { authStatus: 'unauthenticated', isAuthenticated: false, isDemoSession: false }
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'main',
      hasFirebaseUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'auth'
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'onboarding',
      hasFirebaseUser: false,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'onboarding'
  );

  assert.equal(
    resolveStageAfterAuthChange({
      currentStage: 'splash',
      hasFirebaseUser: true,
      hasDemoSession: false,
      isAutostart: false,
    }),
    'main'
  );
});
