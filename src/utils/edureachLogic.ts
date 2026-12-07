import {
  AcademicLevel,
  LearningProgressMap,
  LearningResource,
  Scholarship,
} from '../types/edureach';

export type AuthStatus = 'loading' | 'authenticated' | 'demo' | 'unauthenticated';
export type SessionStage = 'splash' | 'onboarding' | 'auth' | 'main';

export function resolveSessionState(params: {
  authReady: boolean;
  hasFirebaseUser: boolean;
  hasDemoSession: boolean;
  isAutostart: boolean;
}): {
  authStatus: AuthStatus;
  isAuthenticated: boolean;
  isDemoSession: boolean;
} {
  if (params.hasFirebaseUser) {
    return {
      authStatus: 'authenticated',
      isAuthenticated: true,
      isDemoSession: false,
    };
  }
  if (params.hasDemoSession || params.isAutostart) {
    return {
      authStatus: 'demo',
      isAuthenticated: true,
      isDemoSession: true,
    };
  }
  if (!params.authReady) {
    return {
      authStatus: 'loading',
      isAuthenticated: false,
      isDemoSession: false,
    };
  }
  return {
    authStatus: 'unauthenticated',
    isAuthenticated: false,
    isDemoSession: false,
  };
}

export function resolveStageAfterAuthChange(params: {
  currentStage: SessionStage;
  hasFirebaseUser: boolean;
  hasDemoSession: boolean;
  isAutostart: boolean;
}): SessionStage {
  if (params.hasFirebaseUser || params.hasDemoSession || params.isAutostart) {
    return 'main';
  }
  if (params.currentStage === 'main') {
    return 'auth';
  }
  return params.currentStage;
}

export interface LoginErrors {
  email?: string;
  password?: string;
}

export interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export interface ProfileErrors {
  fullName?: string;
  institution?: string;
  courseOfStudy?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLoginForm(email: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Please enter your password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export function validateRegistrationForm(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterErrors {
  const errors: RegisterErrors = {};
  const name = input.fullName.trim();
  const email = input.email.trim();

  if (name.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (name.length > 100) {
    errors.fullName = 'Full name cannot exceed 100 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    errors.password = 'Include both a letter and a number.';
  }

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateProfileUpdate(input: {
  fullName: string;
  institution: string;
  courseOfStudy: string;
  academicLevel: AcademicLevel;
}): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = input.fullName.trim();
  if (name.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (name.length > 100) {
    errors.fullName = 'Full name cannot exceed 100 characters.';
  }
  if (input.institution.trim().length > 140) {
    errors.institution = 'Institution name must be 140 characters or fewer.';
  }
  if (input.courseOfStudy.trim().length > 120) {
    errors.courseOfStudy = 'Course of study must be 120 characters or fewer.';
  }
  return errors;
}

export function filterScholarships(
  scholarships: Scholarship[],
  options: {
    query?: string;
    category?: string;
    academicLevel?: string;
    fundingType?: string;
  }
): Scholarship[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const level = options.academicLevel ?? 'All';
  const funding = options.fundingType ?? 'All';

  return scholarships.filter((item) => {
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.provider.toLowerCase().includes(q) ||
      item.country.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    const matchesCategory = category === 'All' || item.category === category;
    const matchesLevel = level === 'All' || item.academicLevel === level;
    const matchesFunding = funding === 'All' || item.fundingType === funding;

    return matchesQuery && matchesCategory && matchesLevel && matchesFunding;
  });
}

export function sortScholarshipsByDeadline(scholarships: Scholarship[]): Scholarship[] {
  return [...scholarships].sort((a, b) => a.deadline.localeCompare(b.deadline));
}

export function filterLearningResources(
  resources: LearningResource[],
  options: {
    query?: string;
    category?: string;
    format?: string;
  }
): LearningResource[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const format = options.format ?? 'All';

  return resources.filter((item) => {
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.instructor.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    const matchesCategory = category === 'All' || item.category === category;
    const matchesFormat = format === 'All' || item.format === format;

    return matchesQuery && matchesCategory && matchesFormat;
  });
}

export function calculateResourceProgress(
  completedLessonIds: string[],
  totalLessons: number
): number {
  if (totalLessons <= 0) return 0;
  const uniqueCount = new Set(completedLessonIds).size;
  const pct = Math.round((uniqueCount / totalLessons) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function calculateOverallProgress(
  resources: LearningResource[],
  progressMap: LearningProgressMap
): {
  completedLessons: number;
  totalLessons: number;
  overallPercent: number;
} {
  let completedLessons = 0;
  let totalLessons = 0;

  for (const resource of resources) {
    totalLessons += resource.lessons.length;
    const completed = progressMap[resource.id] ?? [];
    const validCompleted = completed.filter((id) =>
      resource.lessons.some((lesson) => lesson.id === id)
    );
    completedLessons += new Set(validCompleted).size;
  }

  const overallPercent =
    totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

  return {
    completedLessons,
    totalLessons,
    overallPercent,
  };
}

export function formatDeadlineLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function truncateForBlueprint(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return trimmed.slice(0, maxLength);
}
