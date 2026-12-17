import type {
  AcademicLevel,
  AccountStatus,
  Announcement,
  ApplicationStatus,
  LearningResource,
  LessonItem,
  PublicationStatus,
  Scholarship,
  ScholarshipApplication,
  StudentLevel,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../types/edureach';
import {
  deriveInitials,
  formatRelativeTime,
  sanitizeHttpUrl,
  sanitizeMediaUrl,
  VALID_STUDENT_LEVELS,
} from '../utils/edureachLogic';

export type AnyRow = Record<string, unknown>;

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function strArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toPublicationStatus(value: unknown): PublicationStatus {
  if (value === 'draft' || value === 'published' || value === 'archived') return value;
  return 'published';
}

function toAccountStatus(value: unknown): AccountStatus {
  return value === 'suspended' ? 'suspended' : 'active';
}

function toStudentLevel(value: unknown): StudentLevel {
  const raw = str(value).trim() as StudentLevel;
  return VALID_STUDENT_LEVELS.includes(raw) ? raw : 'Undergraduate';
}

function toAcademicLevel(value: unknown): AcademicLevel | 'All Levels' {
  const raw = str(value).trim();
  if (
    raw === 'High School' ||
    raw === 'Undergraduate' ||
    raw === 'Postgraduate' ||
    raw === 'Doctoral' ||
    raw === 'All Levels'
  ) {
    return raw;
  }
  return 'Undergraduate';
}

function toResourceFormat(value: unknown): LearningResource['format'] {
  const raw = str(value).trim();
  if (raw === 'Course' || raw === 'Reading' || raw === 'Video' || raw === 'Picture') {
    return raw;
  }
  return 'Course';
}

function toApplicationStatus(value: unknown): ApplicationStatus {
  const raw = str(value).trim();
  if (raw === 'submitted' || raw === 'under_review' || raw === 'accepted' || raw === 'rejected') {
    return raw;
  }
  return 'submitted';
}

function toNotificationCategory(value: unknown): StudentNotification['category'] {
  const raw = str(value).trim();
  if (
    raw === 'scholarship' ||
    raw === 'deadline' ||
    raw === 'learning' ||
    raw === 'announcement' ||
    raw === 'account'
  ) {
    return raw;
  }
  return 'announcement';
}

function toActionTab(value: unknown): Announcement['actionTab'] {
  const raw = str(value).trim();
  if (raw === 'home' || raw === 'scholarships' || raw === 'learning') return raw;
  return 'scholarships';
}

function toLessons(value: unknown): LessonItem[] {
  if (!Array.isArray(value)) return [];
  const items: LessonItem[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const raw = value[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const obj = raw as AnyRow;
    const typeRaw = str(obj.type).trim();
    const type: LessonItem['type'] =
      typeRaw === 'video' || typeRaw === 'reading' || typeRaw === 'quiz' ? typeRaw : 'reading';
    items.push({
      id: str(obj.id).trim() || `lesson-${i + 1}`,
      title: str(obj.title).trim() || `Lesson ${i + 1}`,
      duration: str(obj.duration).trim() || '10 min',
      type,
      summary: str(obj.summary),
      content: str(obj.content),
    });
  }
  return items;
}

export function mapProfileRow(
  row: AnyRow,
  role: UserRole,
  resolvedAvatarUrl?: string
): StudentProfile {
  const fallbackAvatar = sanitizeMediaUrl(str(row.avatar_url));
  return {
    uid: str(row.id),
    fullName: str(row.full_name, 'EduReach Student'),
    email: str(row.email),
    phoneNumber: str(row.phone_number),
    gender: str(row.gender),
    institution: str(row.institution),
    department: str(row.department),
    faculty: str(row.faculty),
    courseOfStudy: str(row.course_of_study),
    academicLevel: toStudentLevel(row.academic_level),
    stateOfOrigin: str(row.state_of_origin),
    photoUrl: resolvedAvatarUrl !== undefined ? resolvedAvatarUrl : fallbackAvatar,
    notificationsEnabled: row.notifications_enabled !== false,
    role,
    accountStatus: toAccountStatus(row.account_status),
    createdAt: str(row.created_at) || undefined,
    updatedAt: str(row.updated_at) || undefined,
    isDemoUser: false,
  };
}

export function mapScholarshipRow(row: AnyRow, resolvedImageUrl?: string): Scholarship {
  const title = str(row.title);
  const rawMinGpa = row.min_gpa;
  const parsedMinGpa =
    rawMinGpa !== null && rawMinGpa !== undefined && rawMinGpa !== ''
      ? Number(rawMinGpa)
      : undefined;

  return {
    id: str(row.id),
    slug: str(row.slug) || undefined,
    initials: deriveInitials(title),
    title,
    provider: str(row.sponsor),
    category: str(row.category, 'Undergraduate'),
    fundingType: str(row.funding_type, 'Full Tuition + Stipend'),
    amount: str(row.amount, 'Full Tuition'),
    openingDate: str(row.opening_date) || undefined,
    deadline: str(row.application_deadline),
    academicLevel: toAcademicLevel(row.eligibility_level),
    country: str(row.location, 'Nigeria'),
    summary: str(row.description),
    eligibility: strArray(row.eligibility_requirements),
    requirements: str(row.requirements) || undefined,
    officialUrl: sanitizeHttpUrl(str(row.application_url)),
    imageUrl:
      resolvedImageUrl !== undefined
        ? resolvedImageUrl
        : sanitizeMediaUrl(str(row.image_url)) || undefined,
    publicationStatus: toPublicationStatus(row.publication_status),
    featured: Boolean(row.featured),
    minGpa: parsedMinGpa !== undefined && !Number.isNaN(parsedMinGpa) ? parsedMinGpa : undefined,
    eligibleMajors: strArray(row.eligible_majors),
    createdAt: str(row.created_at) || undefined,
  };
}

export function mapLearningResourceRow(
  row: AnyRow,
  resolvedThumbnailUrl?: string,
  resolvedResourceUrl?: string
): LearningResource {
  return {
    id: str(row.id),
    slug: str(row.slug) || undefined,
    title: str(row.title),
    subject: str(row.subject) || undefined,
    category: str(row.category, 'Computer Science'),
    format: toResourceFormat(row.resource_type),
    levelLabel: str(row.level_label, 'Beginner'),
    duration: str(row.duration, '1h 00m'),
    instructor: str(row.instructor),
    description: str(row.description),
    thumbnailUrl:
      resolvedThumbnailUrl !== undefined
        ? resolvedThumbnailUrl
        : sanitizeMediaUrl(str(row.thumbnail_url)) || undefined,
    resourceUrl:
      resolvedResourceUrl !== undefined
        ? resolvedResourceUrl
        : sanitizeMediaUrl(str(row.resource_url)) || undefined,
    fileType: str(row.file_type) || undefined,
    dateUploaded: str(row.date_uploaded) || undefined,
    isAvailable: row.is_available !== false,
    unavailableReason: str(row.unavailable_reason) || undefined,
    uploadedBy: str(row.created_by) || undefined,
    publicationStatus: toPublicationStatus(row.publication_status),
    lessons: toLessons(row.lessons),
    createdAt: str(row.created_at) || undefined,
  };
}

export function mapAnnouncementRow(row: AnyRow, resolvedImageUrl?: string): Announcement {
  const pubStatus = str(row.publication_status) === 'draft' ? 'draft' : 'published';
  return {
    id: str(row.id),
    title: str(row.title),
    summary: str(row.summary),
    imageUrl:
      resolvedImageUrl !== undefined
        ? resolvedImageUrl
        : sanitizeMediaUrl(str(row.image_url)) || undefined,
    publishedBy: str(row.created_by) || undefined,
    publishedAt: formatRelativeTime(str(row.published_at || row.created_at)),
    actionTab: toActionTab(row.target_tab),
    publicationStatus: pubStatus,
  };
}

export function mapNotificationRow(row: AnyRow, nowMs?: number): StudentNotification {
  return {
    id: str(row.id),
    title: str(row.title),
    message: str(row.message),
    category: toNotificationCategory(row.category),
    read: Boolean(row.is_read),
    timeLabel: formatRelativeTime(str(row.created_at), nowMs),
  };
}

export function mapApplicationRow(
  row: AnyRow,
  resolvedDocumentUrl?: string
): ScholarshipApplication {
  const nestedScholarship =
    row.scholarships && typeof row.scholarships === 'object'
      ? (row.scholarships as AnyRow)
      : undefined;
  return {
    applicationId: str(row.id),
    userId: str(row.user_id),
    scholarshipId: str(row.scholarship_id),
    scholarshipTitle: str(row.scholarship_title || nestedScholarship?.title) || undefined,
    applicantName: str(row.applicant_name) || undefined,
    applicantEmail: str(row.applicant_email) || undefined,
    applicationStatus: toApplicationStatus(row.application_status),
    statement: str(row.statement) || undefined,
    documentUrl:
      resolvedDocumentUrl !== undefined
        ? resolvedDocumentUrl
        : sanitizeHttpUrl(str(row.document_url)) || undefined,
    submittedAt: str(row.submitted_at),
    updatedAt: str(row.updated_at),
  };
}
