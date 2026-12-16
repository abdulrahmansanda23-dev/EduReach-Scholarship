import { supabase } from '../lib/supabase';
import {
  AcademicLevel,
  AdminDashboardStats,
  Announcement,
  LearningProgressMap,
  LearningResource,
  Scholarship,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../types/edureach';
import {
  computeCompletionStatus,
  deriveInitials,
  sanitizeHttpUrl,
  truncateForBlueprint,
} from '../utils/edureachLogic';

const DEFAULT_AVATAR = '/src/assets/images/student_avatar_1796640548978.jpg';

function mapScholarshipRow(row: Record<string, unknown>): Scholarship {
  const title = String(row.title ?? 'Scholarship');
  return {
    id: String(row.id),
    initials: deriveInitials(title),
    title,
    provider: String(row.sponsor ?? 'EduReach Partner'),
    category: String(row.category ?? 'Undergraduate'),
    fundingType: String(row.funding_type ?? 'Full Tuition + Stipend'),
    amount: String(row.amount ?? 'Full Tuition'),
    openingDate: row.opening_date ? String(row.opening_date) : undefined,
    deadline: String(row.application_deadline ?? '2027-03-15'),
    academicLevel: (row.eligibility_level as AcademicLevel | 'All Levels') ?? 'Undergraduate',
    country: String(row.location ?? 'Nigeria'),
    summary: String(row.description ?? ''),
    eligibility: Array.isArray(row.eligibility_requirements)
      ? row.eligibility_requirements.map(String)
      : [],
    officialUrl: sanitizeHttpUrl(String(row.application_url ?? '')) || 'https://sdgs.un.org/goals/goal4',
    imageUrl: row.image_url ? sanitizeHttpUrl(String(row.image_url)) : undefined,
    publicationStatus: (row.publication_status as Scholarship['publicationStatus']) ?? 'published',
    featured: Boolean(row.featured),
  };
}

function mapLearningResourceRow(row: Record<string, unknown>): LearningResource {
  const rawLessons = Array.isArray(row.lessons) ? row.lessons : [];
  return {
    id: String(row.id),
    title: String(row.title ?? 'Learning Module'),
    category: String(row.category ?? 'Computer Science'),
    format: (row.resource_type as LearningResource['format']) ?? 'Course',
    levelLabel: String(row.level_label ?? 'Beginner'),
    duration: String(row.duration ?? '1h 00m'),
    instructor: String(row.instructor ?? 'EduReach Faculty'),
    description: String(row.description ?? ''),
    thumbnailUrl: row.thumbnail_url ? sanitizeHttpUrl(String(row.thumbnail_url)) : undefined,
    resourceUrl: row.resource_url ? sanitizeHttpUrl(String(row.resource_url)) : undefined,
    publicationStatus: (row.publication_status as LearningResource['publicationStatus']) ?? 'published',
    lessons: rawLessons.map((l: Record<string, unknown>, index: number) => ({
      id: String(l.id ?? `lesson-${index + 1}`),
      title: String(l.title ?? `Lesson ${index + 1}`),
      duration: String(l.duration ?? '20 min'),
      type: (l.type as 'video' | 'reading' | 'quiz') ?? 'reading',
      summary: String(l.summary ?? ''),
      content: String(l.content ?? ''),
    })),
  };
}

export async function fetchUserProfileAndRole(userId: string): Promise<{
  profile: StudentProfile | null;
  role: UserRole;
}> {
  if (!supabase) return { profile: null, role: 'student' };

  const [profileRes, roleRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle(),
  ]);

  const role: UserRole = roleRes.data?.role === 'admin' ? 'admin' : 'student';
  if (!profileRes.data) return { profile: null, role };

  const row = profileRes.data;
  return {
    role,
    profile: {
      uid: String(row.id),
      fullName: String(row.full_name ?? 'EduReach Student'),
      email: String(row.email ?? ''),
      phoneNumber: String(row.phone_number ?? ''),
      institution: String(row.institution ?? 'Partner University'),
      department: String(row.department ?? ''),
      courseOfStudy: String(row.course_of_study ?? 'General Studies'),
      academicLevel: (row.academic_level as AcademicLevel) ?? 'Undergraduate',
      stateOfOrigin: String(row.state_of_origin ?? ''),
      photoUrl: String(row.avatar_url || DEFAULT_AVATAR),
      notificationsEnabled: row.notifications_enabled !== false,
      role,
      createdAt: row.created_at ? String(row.created_at) : undefined,
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
      isDemoUser: false,
    },
  };
}

export async function fetchStudentWorkspaceData(userId: string, isAdmin: boolean): Promise<{
  scholarships: Scholarship[];
  learningResources: LearningResource[];
  announcements: Announcement[];
  savedScholarshipIds: string[];
  savedResourceIds: string[];
  learningProgress: LearningProgressMap;
  notifications: StudentNotification[];
}> {
  if (!supabase) {
    throw new Error('Supabase client not configured');
  }

  const schQuery = isAdmin
    ? supabase.from('scholarships').select('*').order('application_deadline', { ascending: true })
    : supabase
        .from('scholarships')
        .select('*')
        .eq('publication_status', 'published')
        .order('application_deadline', { ascending: true });

  const resQuery = isAdmin
    ? supabase.from('learning_resources').select('*').order('created_at', { ascending: false })
    : supabase
        .from('learning_resources')
        .select('*')
        .eq('publication_status', 'published')
        .order('created_at', { ascending: false });

  const annQuery = isAdmin
    ? supabase.from('announcements').select('*').order('published_at', { ascending: false })
    : supabase
        .from('announcements')
        .select('*')
        .eq('publication_status', 'published')
        .order('published_at', { ascending: false });

  const [schRes, lrRes, annRes, savedRes, savedLrRes, progRes, notifRes] = await Promise.all([
    schQuery,
    resQuery,
    annQuery,
    supabase.from('saved_scholarships').select('scholarship_id').eq('user_id', userId),
    supabase.from('saved_resources').select('resource_id').eq('user_id', userId),
    supabase.from('learning_progress').select('*').eq('user_id', userId),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const firstErr =
    schRes.error || lrRes.error || annRes.error || savedRes.error || progRes.error || notifRes.error;
  if (firstErr) {
    throw new Error(firstErr.message);
  }

  const progressMap: LearningProgressMap = {};
  const savedResourceSet = new Set<string>(
    (savedLrRes.data ?? []).map((item) => String(item.resource_id))
  );
  for (const row of progRes.data ?? []) {
    const resId = String(row.resource_id);
    if (Array.isArray(row.completed_lesson_ids)) {
      progressMap[resId] = row.completed_lesson_ids.map(String);
    }
    if (row.is_saved) {
      savedResourceSet.add(resId);
    }
  }

  return {
    scholarships: (schRes.data ?? []).map((r) => mapScholarshipRow(r as Record<string, unknown>)),
    learningResources: (lrRes.data ?? []).map((r) =>
      mapLearningResourceRow(r as Record<string, unknown>)
    ),
    announcements: (annRes.data ?? []).map((a) => ({
      id: String(a.id),
      title: String(a.title),
      summary: String(a.summary),
      publishedAt: a.published_at ? new Date(String(a.published_at)).toLocaleDateString() : 'Recent',
      actionTab: (a.target_tab as Announcement['actionTab']) ?? 'scholarships',
      publicationStatus: (a.publication_status as 'draft' | 'published') ?? 'published',
    })),
    savedScholarshipIds: (savedRes.data ?? []).map((s) => String(s.scholarship_id)),
    savedResourceIds: Array.from(savedResourceSet),
    learningProgress: progressMap,
    notifications: (notifRes.data ?? []).map((n) => ({
      id: String(n.id),
      title: String(n.title),
      message: String(n.message),
      category: (n.category as StudentNotification['category']) ?? 'announcement',
      read: Boolean(n.is_read),
      timeLabel: n.created_at ? new Date(String(n.created_at)).toLocaleDateString() : 'Recent',
    })),
  };
}

export async function updateSupabaseProfile(
  userId: string,
  updates: {
    fullName: string;
    phoneNumber?: string;
    institution: string;
    department: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    stateOfOrigin: string;
    notificationsEnabled?: boolean;
    photoUrl?: string;
  }
): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = {
    full_name: truncateForBlueprint(updates.fullName, 100),
    phone_number: truncateForBlueprint(updates.phoneNumber ?? '', 30),
    institution: truncateForBlueprint(updates.institution, 140),
    department: truncateForBlueprint(updates.department, 120),
    course_of_study: truncateForBlueprint(updates.courseOfStudy, 120),
    academic_level: updates.academicLevel,
    state_of_origin: truncateForBlueprint(updates.stateOfOrigin, 80),
  };
  if (updates.notificationsEnabled !== undefined) {
    payload.notifications_enabled = updates.notificationsEnabled;
  }
  if (updates.photoUrl) {
    payload.avatar_url = truncateForBlueprint(updates.photoUrl, 500);
  }
  const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
  if (error) throw error;
}

export async function uploadSupabaseAvatar(userId: string, file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase client not configured');
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
  const filePath = `${userId}/avatar-${Date.now()}.${safeExt}`;

  const { error: uploadErr } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true, contentType: file.type || 'image/jpeg' });
  if (uploadErr) throw uploadErr;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const publicUrl = data.publicUrl;
  await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', userId);
  return publicUrl;
}

export async function toggleSupabaseSavedScholarship(
  userId: string,
  scholarshipId: string,
  currentlySaved: boolean
): Promise<void> {
  if (!supabase) return;
  if (currentlySaved) {
    const { error } = await supabase
      .from('saved_scholarships')
      .delete()
      .eq('user_id', userId)
      .eq('scholarship_id', scholarshipId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('saved_scholarships')
      .insert({ user_id: userId, scholarship_id: scholarshipId });
    if (error) throw error;
  }
}

export async function toggleSupabaseSavedResource(
  userId: string,
  resourceId: string,
  currentlySaved: boolean
): Promise<void> {
  if (!supabase) return;
  if (currentlySaved) {
    const { error } = await supabase
      .from('saved_resources')
      .delete()
      .eq('user_id', userId)
      .eq('resource_id', resourceId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('saved_resources')
      .insert({ user_id: userId, resource_id: resourceId });
    if (error) throw error;
  }
}

export async function upsertSupabaseLearningProgress(params: {
  userId: string;
  resourceId: string;
  completedLessonIds: string[];
  progressPercent: number;
  isSaved: boolean;
}): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('learning_progress').upsert(
    {
      user_id: params.userId,
      resource_id: params.resourceId,
      completed_lesson_ids: params.completedLessonIds,
      progress_percentage: params.progressPercent,
      completion_status: computeCompletionStatus(params.progressPercent),
      is_saved: params.isSaved,
      last_accessed: new Date().toISOString(),
    },
    { onConflict: 'user_id,resource_id' }
  );
  if (error) throw error;
}

export async function markSupabaseNotificationRead(
  userId: string,
  notificationId?: string
): Promise<void> {
  if (!supabase) return;
  const q = notificationId
    ? supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', userId)
    : supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
  const { error } = await q;
  if (error) throw error;
}

export async function invokeDeleteAccount(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
}

export async function invokeAdminAction<T = unknown>(
  action: string,
  body: Record<string, unknown> = {}
): Promise<T> {
  if (!supabase) throw new Error('Supabase client not configured');
  const { data, error } = await supabase.functions.invoke('admin-actions', {
    body: { action, ...body },
  });
  if (error) throw error;
  return data as T;
}

export async function fetchSupabaseAdminOverview(): Promise<{
  stats: AdminDashboardStats;
  students: StudentProfile[];
}> {
  const [stats, studentsRes] = await Promise.all([
    invokeAdminAction<AdminDashboardStats>('get_stats'),
    invokeAdminAction<{ students: Record<string, unknown>[] }>('list_students'),
  ]);
  const students: StudentProfile[] = (studentsRes.students ?? []).map((row) => ({
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    email: String(row.email ?? ''),
    phoneNumber: String(row.phone_number ?? ''),
    institution: String(row.institution ?? ''),
    department: String(row.department ?? ''),
    courseOfStudy: String(row.course_of_study ?? ''),
    academicLevel: (row.academic_level as AcademicLevel) ?? 'Undergraduate',
    stateOfOrigin: String(row.state_of_origin ?? ''),
    photoUrl: DEFAULT_AVATAR,
    notificationsEnabled: true,
    role: 'student',
    createdAt: row.created_at ? String(row.created_at) : undefined,
  }));
  return { stats, students };
}
