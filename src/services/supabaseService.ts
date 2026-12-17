import { FunctionsHttpError, type RealtimeChannel } from '@supabase/supabase-js';
import { requireSupabase, supabase } from '../lib/supabase';
import type {
  AccountStatus,
  AdminDashboardStats,
  Announcement,
  ApplicationStatus,
  AuthAppSettings,
  LearningProgressMap,
  LearningResource,
  PublicationStatus,
  Scholarship,
  ScholarshipApplication,
  StudentLevel,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../types/edureach';
import {
  computeCompletionStatus,
  isUuid,
  parseStorageObjectRef,
  resolveHighestRole,
  sanitizeMediaUrl,
  type StorageBucket,
  validateUploadFile,
} from '../utils/edureachLogic';
import {
  type AnyRow,
  mapAnnouncementRow,
  mapApplicationRow,
  mapLearningResourceRow,
  mapNotificationRow,
  mapProfileRow,
  mapScholarshipRow,
} from './supabaseMappers';

const SIGNED_URL_TTL_SECONDS = 3600;
const SIGNED_URL_CACHE_MS = 50 * 60 * 1000;

interface CachedSignedUrl {
  url: string;
  expiresAt: number;
}

const rawToSignedCache = new Map<string, CachedSignedUrl>();
const signedToRawCache = new Map<string, string>();

export function clearSignedUrlCaches(): void {
  rawToSignedCache.clear();
  signedToRawCache.clear();
}

/**
 * Converts a previously resolved signed URL back into its durable storage
 * object reference (e.g. "learning-materials/uuid.pdf") before saving to DB.
 */
export function unwrapStorageRef(value: string | undefined | null): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return '';
  return signedToRawCache.get(trimmed) ?? trimmed;
}

async function resolveStorageUrl(rawValue: unknown): Promise<string> {
  const raw = typeof rawValue === 'string' ? rawValue.trim() : '';
  if (!raw) return '';

  const ref = parseStorageObjectRef(raw);
  if (!ref) {
    return sanitizeMediaUrl(raw);
  }

  const client = supabase;
  if (!client) return '';

  if (!ref.isPrivate) {
    const { data } = client.storage.from(ref.bucket).getPublicUrl(ref.path);
    const pub = sanitizeMediaUrl(data.publicUrl);
    if (pub) signedToRawCache.set(pub, raw);
    return pub;
  }

  const cached = rawToSignedCache.get(raw);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const { data, error } = await client.storage
    .from(ref.bucket)
    .createSignedUrl(ref.path, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return '';
  }

  const signed = sanitizeMediaUrl(data.signedUrl);
  if (signed) {
    rawToSignedCache.set(raw, { url: signed, expiresAt: Date.now() + SIGNED_URL_CACHE_MS });
    signedToRawCache.set(signed, raw);
  }
  return signed;
}

async function resolveStorageUrls(rawValues: readonly unknown[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const unique = Array.from(
    new Set(
      rawValues
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .map((v) => v.trim())
    )
  );
  if (unique.length === 0) return result;

  const resolved = await Promise.all(unique.map(async (raw) => [raw, await resolveStorageUrl(raw)] as const));
  for (const [raw, url] of resolved) {
    result.set(raw, url);
  }
  return result;
}

function getFileExtension(file: File): string {
  const mime = (file.type || '').toLowerCase();
  const mimeMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'text/plain': 'txt',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  };
  if (mimeMap[mime]) return mimeMap[mime];
  const namePart = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? '';
  return namePart.slice(0, 8) || 'bin';
}

function generateObjectName(file: File): string {
  const ext = getFileExtension(file);
  const token =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${token}.${ext}`;
}

async function uploadToBucket(
  bucket: StorageBucket,
  objectPath: string,
  file: File
): Promise<{ storageRef: string; resolvedUrl: string }> {
  const validationError = validateUploadFile(file, bucket);
  if (validationError) {
    throw new Error(validationError);
  }

  const client = requireSupabase();
  const { error } = await client.storage.from(bucket).upload(objectPath, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Unable to upload file.');
  }

  const storageRef = `${bucket}/${objectPath}`;
  const resolvedUrl = await resolveStorageUrl(storageRef);
  return { storageRef, resolvedUrl };
}

async function extractFunctionError(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    try {
      const body = (await error.context.clone().json()) as { error?: unknown; message?: unknown };
      if (typeof body.error === 'string' && body.error.trim()) return body.error.trim();
      if (typeof body.message === 'string' && body.message.trim()) return body.message.trim();
    } catch {
      // Fall through to generic message
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function invokeAdminAction<T>(body: Record<string, unknown>): Promise<T> {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke<T>('admin-actions', { body });
  if (error) {
    throw new Error(await extractFunctionError(error, 'Administrator action failed.'));
  }
  if (data === null || data === undefined) {
    throw new Error('Unexpected empty response from administrator service.');
  }
  return data;
}

export async function fetchAuthSettings(): Promise<AuthAppSettings> {
  if (!supabase) return { registrationsOpen: true };
  const { data, error } = await supabase
    .from('app_settings')
    .select('registrations_open, updated_by, updated_at')
    .eq('id', 'auth')
    .maybeSingle();

  if (error || !data) {
    return { registrationsOpen: true };
  }
  return {
    registrationsOpen: data.registrations_open !== false,
    updatedBy: typeof data.updated_by === 'string' ? data.updated_by : undefined,
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : undefined,
  };
}

export async function fetchProfileAndRole(userId: string): Promise<StudentProfile> {
  const client = requireSupabase();
  const [profileRes, rolesRes] = await Promise.all([
    client
      .from('profiles')
      .select(
        'id, full_name, email, phone_number, gender, avatar_url, institution, faculty, department, course_of_study, academic_level, state_of_origin, account_status, notifications_enabled, created_at, updated_at'
      )
      .eq('id', userId)
      .maybeSingle(),
    client.from('user_roles').select('role').eq('user_id', userId),
  ]);

  if (profileRes.error) {
    throw new Error(profileRes.error.message || 'Unable to load your profile.');
  }
  if (!profileRes.data) {
    throw new Error('Your student profile could not be found. Please contact support.');
  }

  const roles = (rolesRes.data ?? []).map((r) => String(r.role));
  const highestRole: UserRole = resolveHighestRole(roles);
  const resolvedAvatar = await resolveStorageUrl(profileRes.data.avatar_url);
  return mapProfileRow(profileRes.data as AnyRow, highestRole, resolvedAvatar);
}

export interface ProfileUpdatePayload {
  fullName: string;
  phoneNumber?: string;
  gender?: string;
  institution: string;
  department: string;
  faculty?: string;
  courseOfStudy: string;
  academicLevel: StudentLevel;
  stateOfOrigin: string;
  notificationsEnabled?: boolean;
}

export async function updateSupabaseProfile(
  userId: string,
  updates: ProfileUpdatePayload
): Promise<void> {
  const client = requireSupabase();
  // Never write role, account_status, email, or avatar_url from profile form updates
  const payload: Record<string, unknown> = {
    full_name: updates.fullName.trim(),
    phone_number: (updates.phoneNumber ?? '').trim(),
    gender: (updates.gender ?? '').trim(),
    institution: updates.institution.trim(),
    faculty: (updates.faculty ?? '').trim(),
    department: updates.department.trim(),
    course_of_study: updates.courseOfStudy.trim(),
    academic_level: updates.academicLevel,
    state_of_origin: updates.stateOfOrigin.trim(),
  };
  if (typeof updates.notificationsEnabled === 'boolean') {
    payload.notifications_enabled = updates.notificationsEnabled;
  }

  const { error } = await client.from('profiles').update(payload).eq('id', userId);
  if (error) {
    throw new Error(error.message || 'Unable to save profile changes.');
  }
}

export async function uploadSupabaseAvatar(
  userId: string,
  file: File
): Promise<{ storageRef: string; resolvedUrl: string }> {
  const objectPath = `${userId}/${generateObjectName(file)}`;
  const uploaded = await uploadToBucket('avatars', objectPath, file);

  const client = requireSupabase();
  const { error } = await client
    .from('profiles')
    .update({ avatar_url: uploaded.storageRef })
    .eq('id', userId);
  if (error) {
    await client.storage.from('avatars').remove([objectPath]).catch(() => undefined);
    throw new Error(error.message || 'Unable to update profile photo.');
  }
  return uploaded;
}

export interface SupabaseWorkspaceData {
  profile: StudentProfile;
  scholarships: Scholarship[];
  learningResources: LearningResource[];
  announcements: Announcement[];
  savedScholarshipIds: string[];
  savedResourceIds: string[];
  learningProgress: LearningProgressMap;
  notifications: StudentNotification[];
  applications: ScholarshipApplication[];
}

export async function fetchSupabaseWorkspaceData(
  userId: string
): Promise<SupabaseWorkspaceData> {
  const client = requireSupabase();

  const [
    profile,
    scholarshipsRes,
    resourcesRes,
    announcementsRes,
    savedSchRes,
    savedResRes,
    progressRes,
    notifsRes,
    appsRes,
  ] = await Promise.all([
    fetchProfileAndRole(userId),
    client
      .from('scholarships')
      .select(
        'id, slug, title, sponsor, description, eligibility_requirements, requirements, eligibility_level, category, funding_type, amount, location, opening_date, application_deadline, application_url, image_url, publication_status, featured, min_gpa, eligible_majors, created_at'
      )
      .order('application_deadline', { ascending: true }),
    client
      .from('learning_resources')
      .select(
        'id, slug, title, description, category, subject, instructor, thumbnail_url, resource_url, resource_type, file_type, level_label, duration, date_uploaded, is_available, unavailable_reason, lessons, publication_status, created_by, created_at'
      )
      .order('created_at', { ascending: false }),
    client
      .from('announcements')
      .select('id, title, summary, image_url, target_tab, publication_status, published_at, created_by, created_at')
      .order('published_at', { ascending: false }),
    client.from('saved_scholarships').select('scholarship_id').eq('user_id', userId),
    client.from('saved_resources').select('resource_id').eq('user_id', userId),
    client
      .from('learning_progress')
      .select('resource_id, completed_lesson_ids')
      .eq('user_id', userId),
    client
      .from('notifications')
      .select('id, title, message, category, is_read, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    client
      .from('applications')
      .select(
        'id, user_id, scholarship_id, application_status, statement, document_url, submitted_at, updated_at, scholarships(title)'
      )
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false }),
  ]);

  if (scholarshipsRes.error) {
    throw new Error(scholarshipsRes.error.message || 'Unable to load scholarships.');
  }
  if (resourcesRes.error) {
    throw new Error(resourcesRes.error.message || 'Unable to load learning resources.');
  }
  if (announcementsRes.error) {
    throw new Error(announcementsRes.error.message || 'Unable to load announcements.');
  }

  const scholarshipRows = (scholarshipsRes.data ?? []) as AnyRow[];
  const resourceRows = (resourcesRes.data ?? []) as AnyRow[];
  const announcementRows = (announcementsRes.data ?? []) as AnyRow[];
  const applicationRows = (appsRes.data ?? []) as AnyRow[];

  const mediaMap = await resolveStorageUrls([
    ...scholarshipRows.map((r) => r.image_url),
    ...resourceRows.map((r) => r.thumbnail_url),
    ...resourceRows.map((r) => r.resource_url),
    ...announcementRows.map((r) => r.image_url),
    ...applicationRows.map((r) => r.document_url),
  ]);

  const pickUrl = (raw: unknown): string | undefined => {
    const key = typeof raw === 'string' ? raw.trim() : '';
    if (!key) return undefined;
    return mediaMap.get(key) || undefined;
  };

  const learningProgress: LearningProgressMap = {};
  for (const row of (progressRes.data ?? []) as AnyRow[]) {
    const resId = String(row.resource_id ?? '');
    if (!resId) continue;
    learningProgress[resId] = Array.isArray(row.completed_lesson_ids)
      ? row.completed_lesson_ids.filter((id): id is string => typeof id === 'string')
      : [];
  }

  return {
    profile,
    scholarships: scholarshipRows.map((row) => mapScholarshipRow(row, pickUrl(row.image_url))),
    learningResources: resourceRows.map((row) =>
      mapLearningResourceRow(row, pickUrl(row.thumbnail_url), pickUrl(row.resource_url))
    ),
    announcements: announcementRows.map((row) => mapAnnouncementRow(row, pickUrl(row.image_url))),
    savedScholarshipIds: (savedSchRes.data ?? []).map((r) => String(r.scholarship_id)),
    savedResourceIds: (savedResRes.data ?? []).map((r) => String(r.resource_id)),
    learningProgress,
    notifications: ((notifsRes.data ?? []) as AnyRow[]).map((row) => mapNotificationRow(row)),
    applications: applicationRows.map((row) => mapApplicationRow(row, pickUrl(row.document_url))),
  };
}

export async function toggleSupabaseSavedScholarship(
  userId: string,
  scholarshipId: string,
  shouldSave: boolean
): Promise<void> {
  const client = requireSupabase();
  if (shouldSave) {
    const { error } = await client
      .from('saved_scholarships')
      .upsert({ user_id: userId, scholarship_id: scholarshipId }, { onConflict: 'user_id,scholarship_id' });
    if (error) throw new Error(error.message || 'Unable to save scholarship.');
  } else {
    const { error } = await client
      .from('saved_scholarships')
      .delete()
      .eq('user_id', userId)
      .eq('scholarship_id', scholarshipId);
    if (error) throw new Error(error.message || 'Unable to remove saved scholarship.');
  }
}

export async function toggleSupabaseSavedResource(
  userId: string,
  resourceId: string,
  shouldSave: boolean
): Promise<void> {
  const client = requireSupabase();
  if (shouldSave) {
    const { error } = await client
      .from('saved_resources')
      .upsert({ user_id: userId, resource_id: resourceId }, { onConflict: 'user_id,resource_id' });
    if (error) throw new Error(error.message || 'Unable to bookmark resource.');
  } else {
    const { error } = await client
      .from('saved_resources')
      .delete()
      .eq('user_id', userId)
      .eq('resource_id', resourceId);
    if (error) throw new Error(error.message || 'Unable to remove bookmarked resource.');
  }
}

export async function upsertSupabaseLearningProgress(
  userId: string,
  resourceId: string,
  completedLessonIds: string[],
  progressPercentage: number
): Promise<void> {
  const client = requireSupabase();
  const completionStatus = computeCompletionStatus(progressPercentage);
  // Uses saved_resources exclusively for bookmarks; never writes legacy is_saved column.
  const { error } = await client.from('learning_progress').upsert(
    {
      user_id: userId,
      resource_id: resourceId,
      completed_lesson_ids: completedLessonIds,
      progress_percentage: progressPercentage,
      completion_status: completionStatus,
      last_accessed: new Date().toISOString(),
    },
    { onConflict: 'user_id,resource_id' }
  );
  if (error) throw new Error(error.message || 'Unable to save learning progress.');
}

export async function markSupabaseNotificationsRead(
  userId: string,
  notificationId?: string
): Promise<void> {
  const client = requireSupabase();
  let query = client.from('notifications').update({ is_read: true }).eq('user_id', userId);
  if (notificationId) {
    query = query.eq('id', notificationId);
  } else {
    query = query.eq('is_read', false);
  }
  const { error } = await query;
  if (error) throw new Error(error.message || 'Unable to update notification status.');
}

export async function submitSupabaseApplication(input: {
  userId: string;
  scholarship: Scholarship;
  statement: string;
  documentFile?: File | null;
}): Promise<ScholarshipApplication> {
  const client = requireSupabase();
  let documentRef = '';
  let resolvedDocUrl: string | undefined;
  let uploadedObjectPath: string | null = null;

  if (input.documentFile) {
    uploadedObjectPath = `${input.userId}/${generateObjectName(input.documentFile)}`;
    const uploaded = await uploadToBucket('applications', uploadedObjectPath, input.documentFile);
    documentRef = uploaded.storageRef;
    resolvedDocUrl = uploaded.resolvedUrl || undefined;
  }

  const { data, error } = await client
    .from('applications')
    .insert({
      user_id: input.userId,
      scholarship_id: input.scholarship.id,
      application_status: 'submitted',
      statement: input.statement.trim(),
      document_url: documentRef,
    })
    .select(
      'id, user_id, scholarship_id, application_status, statement, document_url, submitted_at, updated_at'
    )
    .single();

  if (error || !data) {
    if (uploadedObjectPath) {
      await client.storage.from('applications').remove([uploadedObjectPath]).catch(() => undefined);
    }
    if (error?.code === '23505') {
      throw new Error('You have already submitted an application for this scholarship.');
    }
    throw new Error(error?.message || 'Unable to submit scholarship application.');
  }

  return mapApplicationRow(
    { ...(data as AnyRow), scholarship_title: input.scholarship.title },
    resolvedDocUrl
  );
}

export function subscribeUserNotifications(
  userId: string,
  onInsert: (notification: StudentNotification) => void
): () => void {
  if (!supabase) return () => undefined;
  const channel: RealtimeChannel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onInsert(mapNotificationRow(payload.new as AnyRow));
        }
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}

export async function deleteSupabaseAccount(): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.functions.invoke('delete-account', {
    body: { confirm: 'DELETE' },
  });
  if (error) {
    throw new Error(await extractFunctionError(error, 'Unable to delete your account.'));
  }
}

// ---------------------------------------------------------------------------
// Admin Operations (all mutations & privileged reads go through admin-actions)
// ---------------------------------------------------------------------------

export interface AdminOverviewPayload {
  stats: AdminDashboardStats;
  students: StudentProfile[];
  applications: ScholarshipApplication[];
  registrationsOpen: boolean;
}

export async function fetchSupabaseAdminOverview(): Promise<AdminOverviewPayload> {
  const [statsResp, studentsResp, appsResp] = await Promise.all([
    invokeAdminAction<AdminDashboardStats & { registrationsOpen?: boolean }>({
      action: 'get_stats',
    }),
    invokeAdminAction<{ students: AnyRow[]; totalCount: number; page: number; pageSize: number }>({
      action: 'list_students',
      page: 1,
      pageSize: 100,
    }),
    invokeAdminAction<{ applications: AnyRow[]; totalCount: number; page: number; pageSize: number }>({
      action: 'list_applications',
      page: 1,
      pageSize: 100,
    }),
  ]);

  const studentRows = studentsResp.students ?? [];
  const appRows = appsResp.applications ?? [];

  const mediaMap = await resolveStorageUrls([
    ...studentRows.map((s) => s.avatar_url),
    ...appRows.map((a) => a.document_url),
  ]);

  const students = studentRows.map((row) => {
    const roleRaw = typeof row.role === 'string' ? [row.role] : [];
    const avatarRaw = typeof row.avatar_url === 'string' ? row.avatar_url.trim() : '';
    return mapProfileRow(row, resolveHighestRole(roleRaw), avatarRaw ? mediaMap.get(avatarRaw) ?? '' : '');
  });

  const applications = appRows.map((row) => {
    const docRaw = typeof row.document_url === 'string' ? row.document_url.trim() : '';
    return mapApplicationRow(row, docRaw ? mediaMap.get(docRaw) || undefined : undefined);
  });

  return {
    stats: {
      totalStudents: statsResp.totalStudents ?? 0,
      totalScholarships: statsResp.totalScholarships ?? 0,
      publishedScholarships: statsResp.publishedScholarships ?? 0,
      totalResources: statsResp.totalResources ?? 0,
      publishedResources: statsResp.publishedResources ?? 0,
      totalAnnouncements: statsResp.totalAnnouncements ?? 0,
      totalApplications: statsResp.totalApplications ?? 0,
    },
    students,
    applications,
    registrationsOpen: statsResp.registrationsOpen !== false,
  };
}

export async function adminSetSupabaseRegistrationsOpen(open: boolean): Promise<void> {
  await invokeAdminAction({ action: 'set_registrations_open', registrationsOpen: open });
}

export async function adminUpdateSupabaseUserStatus(
  userId: string,
  accountStatus: AccountStatus
): Promise<void> {
  await invokeAdminAction({ action: 'update_user_status', userId, accountStatus });
}

export async function adminSetSupabaseUserRole(
  userId: string,
  role: 'student' | 'admin'
): Promise<void> {
  await invokeAdminAction({ action: 'set_user_role', userId, role });
}

export async function uploadScholarshipBanner(file: File): Promise<string> {
  const objectPath = generateObjectName(file);
  const uploaded = await uploadToBucket('scholarship-images', objectPath, file);
  return uploaded.storageRef;
}

export async function uploadLearningMaterial(file: File): Promise<{
  storageRef: string;
  fileType: string;
}> {
  const objectPath = generateObjectName(file);
  const uploaded = await uploadToBucket('learning-materials', objectPath, file);
  return { storageRef: uploaded.storageRef, fileType: file.type };
}

export async function adminUpsertSupabaseScholarship(
  input: Omit<Scholarship, 'initials'>,
  bannerFile?: File | null
): Promise<void> {
  let imageRef = unwrapStorageRef(input.imageUrl);
  if (bannerFile) {
    imageRef = await uploadScholarshipBanner(bannerFile);
  }

  const scholarship: Record<string, unknown> = {
    title: input.title,
    sponsor: input.provider,
    description: input.summary,
    eligibility_requirements: input.eligibility,
    requirements: input.requirements ?? '',
    eligibility_level: input.academicLevel,
    category: input.category,
    funding_type: input.fundingType,
    amount: input.amount,
    location: input.country,
    opening_date: input.openingDate,
    application_deadline: input.deadline,
    application_url: input.officialUrl,
    image_url: imageRef,
    publication_status: input.publicationStatus ?? 'published',
    featured: input.featured,
    min_gpa: input.minGpa ?? null,
    eligible_majors: input.eligibleMajors ?? [],
  };
  if (isUuid(input.id)) {
    scholarship.id = input.id.trim();
  }
  if (input.slug) {
    scholarship.slug = input.slug;
  }

  await invokeAdminAction({ action: 'upsert_scholarship', scholarship });
}

export async function adminToggleSupabaseScholarshipStatus(
  id: string,
  status: PublicationStatus
): Promise<void> {
  await invokeAdminAction({ action: 'toggle_scholarship_status', id, publication_status: status });
}

export async function adminDeleteSupabaseScholarship(id: string): Promise<void> {
  await invokeAdminAction({ action: 'delete_scholarship', id });
}

export async function adminUpsertSupabaseResource(
  resource: LearningResource,
  materialFile?: File | null
): Promise<void> {
  let resourceRef = unwrapStorageRef(resource.resourceUrl);
  let thumbnailRef = unwrapStorageRef(resource.thumbnailUrl);
  let fileType = resource.fileType ?? '';

  if (materialFile) {
    const uploaded = await uploadLearningMaterial(materialFile);
    resourceRef = uploaded.storageRef;
    fileType = uploaded.fileType;
    if (materialFile.type.startsWith('image/') && !thumbnailRef) {
      thumbnailRef = uploaded.storageRef;
    }
  }

  const payload: Record<string, unknown> = {
    title: resource.title,
    description: resource.description,
    category: resource.category,
    subject: resource.subject ?? resource.category,
    instructor: resource.instructor,
    thumbnail_url: thumbnailRef,
    resource_url: resourceRef,
    resource_type: resource.format,
    file_type: fileType,
    level_label: resource.levelLabel,
    duration: resource.duration,
    date_uploaded: resource.dateUploaded ?? null,
    is_available: resource.isAvailable !== false,
    unavailable_reason: resource.unavailableReason ?? '',
    lessons: resource.lessons,
    publication_status: resource.publicationStatus ?? 'published',
  };
  if (isUuid(resource.id)) {
    payload.id = resource.id.trim();
  }
  if (resource.slug) {
    payload.slug = resource.slug;
  }

  await invokeAdminAction({ action: 'upsert_learning_resource', resource: payload });
}

export async function adminDeleteSupabaseResource(id: string): Promise<void> {
  await invokeAdminAction({ action: 'delete_learning_resource', id });
}

export async function adminCreateSupabaseAnnouncement(input: {
  title: string;
  summary: string;
  actionTab: 'home' | 'scholarships' | 'learning';
  imageUrl?: string;
}): Promise<void> {
  await invokeAdminAction({
    action: 'create_announcement',
    announcement: {
      title: input.title,
      summary: input.summary,
      image_url: unwrapStorageRef(input.imageUrl),
      target_tab: input.actionTab,
      publication_status: 'published',
    },
  });
}

export async function adminDeleteSupabaseAnnouncement(id: string): Promise<void> {
  await invokeAdminAction({ action: 'delete_announcement', id });
}

export async function adminBroadcastSupabaseNotification(input: {
  title: string;
  message: string;
  category: StudentNotification['category'];
}): Promise<number> {
  const resp = await invokeAdminAction<{ sentCount?: number }>({
    action: 'broadcast_notification',
    title: input.title,
    message: input.message,
    category: input.category,
  });
  return Number(resp.sentCount ?? 0);
}

export async function adminUpdateSupabaseApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  await invokeAdminAction({
    action: 'update_application_status',
    id: applicationId,
    application_status: status,
  });
}
