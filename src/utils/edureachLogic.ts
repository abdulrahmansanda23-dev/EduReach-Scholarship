import {
  AccountStatus,
  LearningProgressMap,
  LearningResource,
  Scholarship,
  StudentLevel,
  StudentProfile,
  UserRole,
} from '../types/edureach';

export type AuthStatus = 'loading' | 'authenticated' | 'demo' | 'unauthenticated';
export type SessionStage = 'splash' | 'onboarding' | 'auth' | 'main';
export type CompletionStatus = 'not_started' | 'in_progress' | 'completed';
export type DeadlineWindow = 'all' | 'upcoming' | '30d' | '90d' | '180d' | 'custom' | 'expired';

export const STUDENT_LEVEL_OPTIONS = ['100', '200', '300', '400', '500', 'Other'] as const;

export const VALID_STUDENT_LEVELS: readonly StudentLevel[] = [
  ...STUDENT_LEVEL_OPTIONS,
  'High School',
  'Undergraduate',
  'Postgraduate',
  'Doctoral',
];

export const GENDER_OPTIONS = ['', 'Male', 'Female', 'Prefer not to say'] as const;

export function isAdminRole(role?: UserRole): boolean {
  return role === 'admin' || role === 'super_admin';
}

export function isSuperAdminRole(role?: UserRole): boolean {
  return role === 'super_admin';
}

export function formatRoleLabel(role?: UserRole): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Administrator';
  return 'Student';
}

export function formatStudentLevel(level?: string): string {
  if (!level) return 'Not set';
  if (['100', '200', '300', '400', '500'].includes(level)) {
    return `${level} Level`;
  }
  return level;
}

export function resolveSessionState(params: {
  authReady: boolean;
  hasAuthenticatedUser: boolean;
  hasDemoSession: boolean;
  isAutostart: boolean;
}): {
  authStatus: AuthStatus;
  isAuthenticated: boolean;
  isDemoSession: boolean;
} {
  if (params.hasAuthenticatedUser) {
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
  hasAuthenticatedUser: boolean;
  hasDemoSession: boolean;
  isAutostart: boolean;
}): SessionStage {
  if (params.hasAuthenticatedUser || params.hasDemoSession || params.isAutostart) {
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
  phoneNumber?: string;
  gender?: string;
  institution?: string;
  department?: string;
  faculty?: string;
  courseOfStudy?: string;
  stateOfOrigin?: string;
  password?: string;
  confirmPassword?: string;
  acceptedTerms?: string;
}

export interface ProfileErrors {
  fullName?: string;
  phoneNumber?: string;
  gender?: string;
  institution?: string;
  department?: string;
  faculty?: string;
  courseOfStudy?: string;
  stateOfOrigin?: string;
}

export interface ChangePasswordErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RECORD_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidRecordId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && RECORD_ID_REGEX.test(id);
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export const LEARNING_CATEGORIES = [
  'Computer Science',
  'Mathematics',
  'English Language',
  'Science and Technology',
  'Digital Skills',
] as const;

export function sanitizeHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\')
  ) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const segments = parsed.pathname.split('/').filter(Boolean);
      if ((segments[0] === 'embed' || segments[0] === 'shorts') && segments[1] && /^[a-zA-Z0-9_-]{11}$/.test(segments[1])) {
        return segments[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = extractYouTubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}

export function isDirectVideoUrl(url: string, fileType?: string): boolean {
  if (extractYouTubeVideoId(url)) return false;
  const ft = (fileType ?? '').toLowerCase();
  if (ft && ft !== 'video/youtube' && ft.startsWith('video/')) return true;
  const clean = url.split('?')[0].toLowerCase();
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov');
}

export function deriveInitials(title: string): string {
  const words = title
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'ER';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function isScholarshipExpired(isoDeadline: string, todayIso?: string): boolean {
  if (!isoDeadline) return false;
  const reference = todayIso ?? new Date().toISOString().slice(0, 10);
  return isoDeadline < reference;
}

export function extractScholarshipMinGpa(scholarship: Scholarship): number | null {
  if (typeof scholarship.minGpa === 'number' && !Number.isNaN(scholarship.minGpa)) {
    return scholarship.minGpa;
  }
  const haystack = `${scholarship.summary} ${scholarship.requirements ?? ''} ${scholarship.eligibility.join(' ')}`;
  const match = haystack.match(/(?:cgpa|gpa)[^0-9]{0,20}(\d(?:\.\d{1,2})?)/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isNaN(parsed) ? null : parsed;
}

export function getScholarshipMajors(scholarship: Scholarship): string[] {
  if (scholarship.eligibleMajors && scholarship.eligibleMajors.length > 0) {
    return scholarship.eligibleMajors;
  }
  if (scholarship.category === 'STEM') {
    return ['Computer Science', 'Engineering', 'Mathematics'];
  }
  if (scholarship.category === 'Leadership') {
    return ['All Majors', 'Leadership & Policy'];
  }
  return ['All Majors'];
}

export function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return baseIso;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeCompletionStatus(progressPercent: number): CompletionStatus {
  if (progressPercent <= 0) return 'not_started';
  if (progressPercent >= 100) return 'completed';
  return 'in_progress';
}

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
  phoneNumber?: string;
  gender?: string;
  institution?: string;
  department?: string;
  faculty?: string;
  courseOfStudy?: string;
  stateOfOrigin?: string;
  password: string;
  confirmPassword: string;
  acceptedTerms?: boolean;
  requireExtendedProfile?: boolean;
}): RegisterErrors {
  const errors: RegisterErrors = {};
  const name = input.fullName.trim();
  const email = input.email.trim();
  const extended = Boolean(input.requireExtendedProfile);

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

  if (input.phoneNumber !== undefined) {
    const phone = input.phoneNumber.trim();
    if (extended && phone.length < 7) {
      errors.phoneNumber = 'Please enter a valid phone number.';
    } else if (phone.length > 30) {
      errors.phoneNumber = 'Phone number cannot exceed 30 characters.';
    }
  } else if (extended) {
    errors.phoneNumber = 'Please enter a valid phone number.';
  }

  if (input.gender !== undefined && input.gender.trim().length > 40) {
    errors.gender = 'Gender cannot exceed 40 characters.';
  }

  if (input.institution !== undefined) {
    const inst = input.institution.trim();
    if (inst.length < 2) {
      errors.institution = 'Please enter your institution name.';
    } else if (inst.length > 140) {
      errors.institution = 'Institution name cannot exceed 140 characters.';
    }
  } else if (extended) {
    errors.institution = 'Please enter your institution name.';
  }

  if (input.department !== undefined) {
    const dept = input.department.trim();
    if (extended && dept.length < 2) {
      errors.department = 'Please enter your department.';
    } else if (dept.length > 120) {
      errors.department = 'Department cannot exceed 120 characters.';
    }
  } else if (extended) {
    errors.department = 'Please enter your department.';
  }

  if (input.faculty !== undefined) {
    const fac = input.faculty.trim();
    if (extended && fac.length < 2) {
      errors.faculty = 'Please enter your faculty.';
    } else if (fac.length > 120) {
      errors.faculty = 'Faculty cannot exceed 120 characters.';
    }
  } else if (extended) {
    errors.faculty = 'Please enter your faculty.';
  }

  if (input.courseOfStudy !== undefined && input.courseOfStudy.trim().length < 2) {
    errors.courseOfStudy = 'Please enter your course of study.';
  }

  if (input.stateOfOrigin !== undefined) {
    const state = input.stateOfOrigin.trim();
    if (extended && state.length < 2) {
      errors.stateOfOrigin = 'Please enter your state of origin.';
    } else if (state.length > 80) {
      errors.stateOfOrigin = 'State of origin cannot exceed 80 characters.';
    }
  } else if (extended) {
    errors.stateOfOrigin = 'Please enter your state of origin.';
  }

  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    errors.password = 'Include both a letter and a number.';
  }

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (input.acceptedTerms === false) {
    errors.acceptedTerms = 'You must agree to the Terms and Conditions and Privacy Policy.';
  }

  return errors;
}

export function validateProfileUpdate(input: {
  fullName: string;
  phoneNumber?: string;
  gender?: string;
  institution: string;
  department?: string;
  faculty?: string;
  courseOfStudy: string;
  academicLevel: StudentLevel;
  stateOfOrigin?: string;
}): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = input.fullName.trim();
  if (name.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (name.length > 100) {
    errors.fullName = 'Full name cannot exceed 100 characters.';
  }
  if ((input.phoneNumber ?? '').trim().length > 30) {
    errors.phoneNumber = 'Phone number must be 30 characters or fewer.';
  }
  if ((input.gender ?? '').trim().length > 40) {
    errors.gender = 'Gender must be 40 characters or fewer.';
  }
  if (input.institution.trim().length > 140) {
    errors.institution = 'Institution name must be 140 characters or fewer.';
  }
  if ((input.department ?? '').trim().length > 120) {
    errors.department = 'Department must be 120 characters or fewer.';
  }
  if ((input.faculty ?? '').trim().length > 120) {
    errors.faculty = 'Faculty must be 120 characters or fewer.';
  }
  if (input.courseOfStudy.trim().length > 120) {
    errors.courseOfStudy = 'Course of study must be 120 characters or fewer.';
  }
  if ((input.stateOfOrigin ?? '').trim().length > 80) {
    errors.stateOfOrigin = 'State of origin must be 80 characters or fewer.';
  }
  return errors;
}

export function validateChangePasswordForm(input: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}): ChangePasswordErrors {
  const errors: ChangePasswordErrors = {};
  if (!input.currentPassword) {
    errors.currentPassword = 'Please enter your current password.';
  }
  if (input.newPassword.length < 8) {
    errors.newPassword = 'New password must be at least 8 characters.';
  } else if (!/[A-Za-z]/.test(input.newPassword) || !/[0-9]/.test(input.newPassword)) {
    errors.newPassword = 'Include both a letter and a number.';
  } else if (input.currentPassword && input.newPassword === input.currentPassword) {
    errors.newPassword = 'New password must be different from your current password.';
  }
  if (input.confirmNewPassword !== input.newPassword) {
    errors.confirmNewPassword = 'Passwords do not match.';
  }
  return errors;
}

export function filterAdminStudents(
  students: StudentProfile[],
  options: {
    query?: string;
    status?: 'all' | AccountStatus;
    role?: 'all' | 'student' | 'admin';
  }
): StudentProfile[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const status = options.status ?? 'all';
  const role = options.role ?? 'all';

  return students.filter((st) => {
    const stStatus: AccountStatus = st.accountStatus === 'suspended' ? 'suspended' : 'active';
    if (status !== 'all' && stStatus !== status) return false;
    if (role === 'student' && isAdminRole(st.role)) return false;
    if (role === 'admin' && !isAdminRole(st.role)) return false;
    if (!q) return true;
    const haystack = [
      st.fullName,
      st.email,
      st.phoneNumber ?? '',
      st.institution,
      st.faculty ?? '',
      st.department,
      st.courseOfStudy,
      st.stateOfOrigin,
      st.academicLevel,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function canToggleAccountStatus(
  actor: Pick<StudentProfile, 'uid' | 'role'>,
  target: Pick<StudentProfile, 'uid' | 'role'>
): boolean {
  if (actor.uid === target.uid) return false;
  if (target.role === 'super_admin') return false;
  if (actor.role === 'super_admin') return true;
  if (actor.role === 'admin' && target.role === 'student') return true;
  return false;
}

export function canAssignAdminRole(
  actor: Pick<StudentProfile, 'uid' | 'role'>,
  target: Pick<StudentProfile, 'uid' | 'role'>
): boolean {
  return actor.role === 'super_admin' && actor.uid !== target.uid && target.role !== 'super_admin';
}

export function validateApplicationStatement(statement: string): string | null {
  const trimmed = statement.trim();
  if (trimmed.length < 20) {
    return 'Please write at least 20 characters explaining your eligibility and goals.';
  }
  if (trimmed.length > 2000) {
    return 'Statement cannot exceed 2000 characters.';
  }
  return null;
}

export function filterScholarships(
  scholarships: Scholarship[],
  options: {
    query?: string;
    category?: string;
    academicLevel?: string;
    fundingType?: string;
    eligibilityQuery?: string;
    studentGpa?: number | null;
    major?: string;
    deadlineWindow?: DeadlineWindow;
    deadlineBefore?: string;
    todayIso?: string;
    hideExpired?: boolean;
    includeUnpublished?: boolean;
  }
): Scholarship[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const eligQ = (options.eligibilityQuery ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const level = options.academicLevel ?? 'All';
  const funding = options.fundingType ?? 'All';
  const majorFilter = (options.major ?? 'All').trim().toLowerCase();
  const deadlineWindow = options.deadlineWindow ?? 'all';
  const todayIso = options.todayIso ?? new Date().toISOString().slice(0, 10);
  const studentGpa =
    typeof options.studentGpa === 'number' && !Number.isNaN(options.studentGpa)
      ? options.studentGpa
      : null;

  return scholarships.filter((item) => {
    if (!options.includeUnpublished && item.publicationStatus && item.publicationStatus !== 'published') {
      return false;
    }

    const expired = isScholarshipExpired(item.deadline, todayIso);
    if (options.hideExpired && expired) {
      return false;
    }

    if (deadlineWindow === 'upcoming' && expired) return false;
    if (deadlineWindow === 'expired' && !expired) return false;
    if (deadlineWindow === '30d' && (expired || item.deadline > addDaysIso(todayIso, 30))) {
      return false;
    }
    if (deadlineWindow === '90d' && (expired || item.deadline > addDaysIso(todayIso, 90))) {
      return false;
    }
    if (deadlineWindow === '180d' && (expired || item.deadline > addDaysIso(todayIso, 180))) {
      return false;
    }
    if (
      deadlineWindow === 'custom' &&
      options.deadlineBefore &&
      (expired || item.deadline > options.deadlineBefore)
    ) {
      return false;
    }

    if (studentGpa !== null) {
      const minGpa = extractScholarshipMinGpa(item);
      if (minGpa !== null && studentGpa < minGpa) {
        return false;
      }
    }

    if (majorFilter && majorFilter !== 'all' && majorFilter !== 'all majors') {
      const majors = getScholarshipMajors(item).map((m) => m.toLowerCase());
      const openToAll = majors.some((m) => m === 'all majors');
      const fullText = `${item.title} ${item.summary} ${item.category} ${item.eligibility.join(' ')}`.toLowerCase();
      const matchesMajor =
        openToAll ||
        majors.some((m) => m.includes(majorFilter) || majorFilter.includes(m)) ||
        fullText.includes(majorFilter);
      if (!matchesMajor) {
        return false;
      }
    }

    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.provider.toLowerCase().includes(q) ||
      item.country.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    const matchesElig =
      !eligQ ||
      item.academicLevel.toLowerCase().includes(eligQ) ||
      item.eligibility.some((req) => req.toLowerCase().includes(eligQ));

    const matchesCategory = category === 'All' || item.category === category;
    const matchesLevel =
      level === 'All' || item.academicLevel === level || item.academicLevel === 'All Levels';
    const matchesFunding = funding === 'All' || item.fundingType === funding;

    return matchesQuery && matchesElig && matchesCategory && matchesLevel && matchesFunding;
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
    includeUnpublished?: boolean;
  }
): LearningResource[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const format = options.format ?? 'All';

  return resources.filter((item) => {
    if (!options.includeUnpublished && item.publicationStatus && item.publicationStatus !== 'published') {
      return false;
    }

    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.instructor.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.subject ?? '').toLowerCase().includes(q);

    const matchesCategory = category === 'All' || item.category === category;
    const matchesFormat = format === 'All' || item.format === format;

    return matchesQuery && matchesCategory && matchesFormat;
  });
}

export function getRecentlyAddedResources(
  resources: LearningResource[],
  limit = 6
): LearningResource[] {
  return [...resources]
    .filter((r) => !r.publicationStatus || r.publicationStatus === 'published')
    .sort((a, b) => {
      const da = a.dateUploaded || a.createdAt || '';
      const db = b.dateUploaded || b.createdAt || '';
      return db.localeCompare(da);
    })
    .slice(0, limit);
}

export function mergeLearningCatalog(
  baseCatalog: LearningResource[],
  remoteResources: LearningResource[]
): LearningResource[] {
  if (remoteResources.length === 0) return baseCatalog;
  const remoteMap = new Map(remoteResources.map((item) => [item.id, item]));
  const merged: LearningResource[] = [];

  for (const remote of remoteResources) {
    merged.push(remote);
  }
  for (const base of baseCatalog) {
    if (!remoteMap.has(base.id)) {
      merged.push(base);
    }
  }
  return merged;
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

export function resolveHighestRole(roles: readonly string[]): UserRole {
  if (roles.includes('super_admin')) return 'super_admin';
  if (roles.includes('admin')) return 'admin';
  return 'student';
}

export type StorageBucket = 'avatars' | 'scholarship-images' | 'learning-materials' | 'applications';

const STORAGE_BUCKETS: readonly StorageBucket[] = [
  'avatars',
  'scholarship-images',
  'learning-materials',
  'applications',
];

export const PRIVATE_STORAGE_BUCKETS: ReadonlySet<StorageBucket> = new Set<StorageBucket>([
  'avatars',
  'learning-materials',
  'applications',
]);

export interface StorageObjectRef {
  bucket: StorageBucket;
  path: string;
  isPrivate: boolean;
}

export function parseStorageObjectRef(value: string | null | undefined): StorageObjectRef | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('?')) {
    return null;
  }
  for (const bucket of STORAGE_BUCKETS) {
    const prefix = `${bucket}/`;
    if (trimmed.startsWith(prefix)) {
      const objectPath = trimmed.slice(prefix.length);
      if (!objectPath || objectPath.startsWith('/')) return null;
      return {
        bucket,
        path: objectPath,
        isPrivate: PRIVATE_STORAGE_BUCKETS.has(bucket),
      };
    }
  }
  return null;
}

export const STORAGE_UPLOAD_RULES: Record<
  StorageBucket,
  { maxBytes: number; allowedMimeTypes: readonly string[]; label: string }
> = {
  avatars: {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    label: 'JPG, PNG, or WebP image (max 5 MB)',
  },
  'scholarship-images': {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    label: 'JPG, PNG, or WebP image (max 5 MB)',
  },
  'learning-materials': {
    maxBytes: 50 * 1024 * 1024,
    allowedMimeTypes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'text/plain',
    ],
    label: 'PDF, image, MP4/WebM/MOV video, or text file (max 50 MB)',
  },
  applications: {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    label: 'PDF, JPG, PNG, DOC, or DOCX file (max 10 MB)',
  },
};

export function validateUploadFile(
  file: { type: string; size: number; name?: string },
  bucket: StorageBucket
): string | null {
  const rule = STORAGE_UPLOAD_RULES[bucket];
  const mime = (file.type || '').toLowerCase().trim();
  if (!mime || !rule.allowedMimeTypes.includes(mime)) {
    return `Unsupported file type. Please choose a ${rule.label}.`;
  }
  if (file.size <= 0) {
    return 'The selected file appears to be empty.';
  }
  if (file.size > rule.maxBytes) {
    return `File is too large. Maximum allowed size is ${Math.round(rule.maxBytes / (1024 * 1024))} MB.`;
  }
  return null;
}

export function sanitizeCachedDemoProfile(
  raw: unknown,
  fallback: StudentProfile
): StudentProfile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...fallback,
      role: 'student',
      accountStatus: 'active',
      isDemoUser: true,
    };
  }
  const obj = raw as Record<string, unknown>;
  const pickString = (key: string, defaultVal: string, maxLen: number): string => {
    const val = obj[key];
    if (typeof val !== 'string') return defaultVal;
    return val.trim().slice(0, maxLen);
  };
  const rawLevel = pickString('academicLevel', fallback.academicLevel, 40) as StudentLevel;
  const academicLevel = VALID_STUDENT_LEVELS.includes(rawLevel)
    ? rawLevel
    : fallback.academicLevel;
  const rawGender = pickString('gender', fallback.gender ?? '', 40);
  const gender = (GENDER_OPTIONS as readonly string[]).includes(rawGender) ? rawGender : '';
  const rawPhoto = pickString('photoUrl', fallback.photoUrl, 500);
  const photoUrl = sanitizeMediaUrl(rawPhoto) || fallback.photoUrl;

  return {
    ...fallback,
    fullName: pickString('fullName', fallback.fullName, 100) || fallback.fullName,
    email: fallback.email,
    phoneNumber: pickString('phoneNumber', fallback.phoneNumber ?? '', 30),
    gender,
    institution: pickString('institution', fallback.institution, 140) || fallback.institution,
    department: pickString('department', fallback.department, 120),
    faculty: pickString('faculty', fallback.faculty ?? '', 120),
    courseOfStudy: pickString('courseOfStudy', fallback.courseOfStudy, 120) || fallback.courseOfStudy,
    academicLevel,
    stateOfOrigin: pickString('stateOfOrigin', fallback.stateOfOrigin, 80),
    photoUrl,
    notificationsEnabled:
      typeof obj.notificationsEnabled === 'boolean'
        ? obj.notificationsEnabled
        : fallback.notificationsEnabled,
    // Always force least-privilege identity fields so localStorage tampering cannot escalate demo role
    uid: fallback.uid,
    role: 'student',
    accountStatus: 'active',
    isDemoUser: true,
  };
}

export function formatRelativeTime(isoDate: string | null | undefined, nowMs = Date.now()): string {
  if (!isoDate) return 'Recently';
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate;
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(parsed).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
