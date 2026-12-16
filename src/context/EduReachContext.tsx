import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchStudentWorkspaceData,
  fetchSupabaseAdminOverview,
  fetchUserProfileAndRole,
  invokeAdminAction,
  invokeDeleteAccount,
  markSupabaseNotificationRead,
  toggleSupabaseSavedResource,
  toggleSupabaseSavedScholarship,
  updateSupabaseProfile,
  uploadSupabaseAvatar,
  upsertSupabaseLearningProgress,
} from '../services/supabaseService';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_LEARNING_RESOURCES,
  DEMO_NOTIFICATIONS,
  DEMO_SCHOLARSHIPS,
} from '../data/demoData';
import {
  AcademicLevel,
  AdminDashboardStats,
  Announcement,
  LearningProgressMap,
  LearningResource,
  MainTab,
  PublicationStatus,
  Scholarship,
  ScreenOverlay,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../types/edureach';
import {
  AuthStatus,
  calculateResourceProgress,
  deriveInitials,
  resolveSessionState,
  resolveStageAfterAuthChange,
  SessionStage,
  truncateForBlueprint,
} from '../utils/edureachLogic';

export type AppStage = SessionStage;

const STORAGE_KEY_SAVED = 'edureach_saved_scholarships_v3';
const STORAGE_KEY_SAVED_RESOURCES = 'edureach_saved_resources_v3';
const STORAGE_KEY_PROGRESS = 'edureach_learning_progress_v3';
const STORAGE_KEY_NOTIFS = 'edureach_notifications_v3';
const STORAGE_KEY_PROFILE = 'edureach_demo_profile_v3';
const STORAGE_KEY_DARK = 'edureach_dark_mode_v3';
const STORAGE_KEY_STAGE = 'edureach_demo_authed_v3';

const DEFAULT_AVATAR = '/src/assets/images/student_avatar_1796640548978.jpg';

const DEFAULT_DEMO_PROFILE: StudentProfile = {
  uid: 'demo-student-01',
  fullName: 'Abdulrahman Sanda Adamu',
  email: 'abdulrahmansanda23@gmail.com',
  phoneNumber: '+234 800 000 0000',
  institution: 'Partner University',
  department: 'Faculty of Computing',
  courseOfStudy: 'B.Sc. Computer Science',
  academicLevel: 'Undergraduate',
  stateOfOrigin: 'Zamfara State',
  photoUrl: DEFAULT_AVATAR,
  notificationsEnabled: true,
  role: 'student',
  isDemoUser: true,
};

interface EduReachContextValue {
  stage: AppStage;
  setStage: (stage: AppStage) => void;
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  overlay: ScreenOverlay;
  setOverlay: (overlay: ScreenOverlay) => void;
  authReady: boolean;
  authLoading: boolean;
  authStatus: AuthStatus;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isSupabaseBackend: boolean;
  isPasswordRecovery: boolean;
  authError: string | null;
  clearAuthError: () => void;
  workspaceLoading: boolean;
  workspaceError: string | null;
  clearWorkspaceError: () => void;
  refreshSession: () => Promise<void>;
  user: SupabaseUser | null;
  profile: StudentProfile;
  scholarships: Scholarship[];
  learningResources: LearningResource[];
  announcements: Announcement[];
  savedScholarshipIds: string[];
  savedResourceIds: string[];
  learningProgress: LearningProgressMap;
  notifications: StudentNotification[];
  darkMode: boolean;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  learningFormatFilter: string;
  setLearningFormatFilter: (format: string) => void;
  toggleDarkMode: () => void;
  toggleSaveScholarship: (scholarship: Scholarship) => Promise<void>;
  toggleSaveResource: (resource: LearningResource) => Promise<void>;
  toggleLessonComplete: (resource: LearningResource, lessonId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateStudentProfile: (updates: {
    fullName: string;
    phoneNumber?: string;
    institution: string;
    department: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    stateOfOrigin: string;
    notificationsEnabled?: boolean;
  }) => Promise<void>;
  uploadProfileAvatar: (file: File) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    institution: string;
    department: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    stateOfOrigin: string;
    password: string;
  }) => Promise<{ requiresEmailVerification: boolean }>;
  resendVerificationEmail: (email: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  deleteStudentAccount: () => Promise<void>;
  enterDemoMode: (role?: UserRole) => void;
  logout: () => Promise<void>;
  // Admin Dashboard state & actions
  adminStats: AdminDashboardStats;
  adminStudents: StudentProfile[];
  loadAdminDashboard: () => Promise<void>;
  adminUpsertScholarship: (input: Omit<Scholarship, 'initials'>) => Promise<void>;
  adminToggleScholarshipStatus: (id: string, status: PublicationStatus) => Promise<void>;
  adminDeleteScholarship: (id: string) => Promise<void>;
  adminUpsertResource: (resource: LearningResource) => Promise<void>;
  adminDeleteResource: (id: string) => Promise<void>;
  adminCreateAnnouncement: (input: {
    title: string;
    summary: string;
    actionTab: 'home' | 'scholarships' | 'learning';
  }) => Promise<void>;
  adminDeleteAnnouncement: (id: string) => Promise<void>;
  adminBroadcastNotification: (input: {
    title: string;
    message: string;
    category: StudentNotification['category'];
  }) => Promise<number>;
}

const EduReachContext = createContext<EduReachContextValue | undefined>(undefined);

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const EduReachProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hasDemoSession, setHasDemoSession] = useState<boolean>(() => {
    if (isAutostart) return true;
    return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(STORAGE_KEY_STAGE));
  });

  const [stage, setStage] = useState<AppStage>(() => {
    if (isAutostart) return 'main';
    if (typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY_STAGE)) {
      return 'main';
    }
    return 'splash';
  });

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [overlay, setOverlay] = useState<ScreenOverlay>({ type: 'none' });
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [learningFormatFilter, setLearningFormatFilter] = useState('All');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_KEY_DARK) === 'true';
  });

  const [profile, setProfile] = useState<StudentProfile>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<StudentProfile>(STORAGE_KEY_PROFILE, DEFAULT_DEMO_PROFILE)
      : DEFAULT_DEMO_PROFILE
  );

  const [scholarships, setScholarships] = useState<Scholarship[]>(DEMO_SCHOLARSHIPS);
  const [learningResources, setLearningResources] = useState<LearningResource[]>(
    DEMO_LEARNING_RESOURCES
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEMO_ANNOUNCEMENTS);

  const [savedScholarshipIds, setSavedScholarshipIds] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<string[]>(STORAGE_KEY_SAVED, ['sch-aa-yari-zamfara'])
      : ['sch-aa-yari-zamfara']
  );

  const [savedResourceIds, setSavedResourceIds] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<string[]>(STORAGE_KEY_SAVED_RESOURCES, ['res-intro-cs'])
      : ['res-intro-cs']
  );

  const [learningProgress, setLearningProgress] = useState<LearningProgressMap>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<LearningProgressMap>(STORAGE_KEY_PROGRESS, {
          'res-intro-cs': ['cs-1'],
        })
      : { 'res-intro-cs': ['cs-1'] }
  );

  const [notifications, setNotifications] = useState<StudentNotification[]>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<StudentNotification[]>(STORAGE_KEY_NOTIFS, DEMO_NOTIFICATIONS)
      : DEMO_NOTIFICATIONS
  );

  const [adminStudents, setAdminStudents] = useState<StudentProfile[]>([DEFAULT_DEMO_PROFILE]);
  const [adminStats, setAdminStats] = useState<AdminDashboardStats>({
    totalStudents: 1,
    totalScholarships: DEMO_SCHOLARSHIPS.length,
    publishedScholarships: DEMO_SCHOLARSHIPS.length,
    totalResources: DEMO_LEARNING_RESOURCES.length,
    publishedResources: DEMO_LEARNING_RESOURCES.length,
    totalAnnouncements: DEMO_ANNOUNCEMENTS.length,
  });

  const sessionState = resolveSessionState({
    authReady,
    hasAuthenticatedUser: Boolean(supabaseUser),
    hasDemoSession,
    isAutostart,
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    window.localStorage.setItem(STORAGE_KEY_DARK, String(darkMode));
  }, [darkMode]);

  async function hydrateFromSupabase(user: SupabaseUser) {
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const { profile: loadedProfile, role } = await fetchUserProfileAndRole(user.id);
      const resolvedProfile: StudentProfile = loadedProfile ?? {
        uid: user.id,
        fullName: String(user.user_metadata?.full_name || 'EduReach Student'),
        email: user.email ?? '',
        phoneNumber: String(user.user_metadata?.phone_number || ''),
        institution: String(user.user_metadata?.institution || 'Partner University'),
        department: String(user.user_metadata?.department || ''),
        courseOfStudy: String(user.user_metadata?.course_of_study || 'General Studies'),
        academicLevel: (user.user_metadata?.academic_level as AcademicLevel) || 'Undergraduate',
        stateOfOrigin: String(user.user_metadata?.state_of_origin || ''),
        photoUrl: String(user.user_metadata?.avatar_url || DEFAULT_AVATAR),
        notificationsEnabled: true,
        role,
        isDemoUser: false,
      };
      setProfile(resolvedProfile);

      const workspace = await fetchStudentWorkspaceData(user.id, role === 'admin');
      setScholarships(workspace.scholarships);
      setLearningResources(workspace.learningResources);
      setAnnouncements(workspace.announcements);
      setSavedScholarshipIds(workspace.savedScholarshipIds);
      setSavedResourceIds(workspace.savedResourceIds);
      setLearningProgress(workspace.learningProgress);
      setNotifications(workspace.notifications);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to sync your workspace from Supabase.'
      );
      throw err;
    } finally {
      setWorkspaceLoading(false);
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const currentUser = data.session?.user ?? null;
      if (currentUser) {
        window.localStorage.removeItem(STORAGE_KEY_STAGE);
        setHasDemoSession(false);
        setSupabaseUser(currentUser);
        try {
          await hydrateFromSupabase(currentUser);
        } catch (err) {
          if (active) {
            setAuthError(err instanceof Error ? err.message : 'Failed to restore Supabase session.');
          }
        } finally {
          if (active) {
            setAuthReady(true);
            setStage('main');
          }
        }
      } else {
        setAuthReady(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setStage('auth');
        return;
      }

      const currentUser = session?.user ?? null;
      if (currentUser) {
        window.localStorage.removeItem(STORAGE_KEY_STAGE);
        setHasDemoSession(false);
        setSupabaseUser(currentUser);
        setAuthError(null);
        try {
          await hydrateFromSupabase(currentUser);
        } catch (err) {
          if (active) {
            setAuthError(err instanceof Error ? err.message : 'Failed to load user workspace.');
          }
        } finally {
          if (active) {
            setAuthReady(true);
            setStage('main');
          }
        }
      } else {
        setSupabaseUser(null);
        const persistedDemo =
          isAutostart ||
          (typeof window !== 'undefined' && Boolean(window.localStorage.getItem(STORAGE_KEY_STAGE)));
        setHasDemoSession(persistedDemo);
        setStage((prev) =>
          resolveStageAfterAuthChange({
            currentStage: prev,
            hasAuthenticatedUser: false,
            hasDemoSession: persistedDemo,
            isAutostart,
          })
        );
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [isAutostart]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);
  const clearAuthError = () => setAuthError(null);
  const clearWorkspaceError = () => setWorkspaceError(null);

  const refreshSession = async () => {
    if (supabaseUser) {
      try {
        await hydrateFromSupabase(supabaseUser);
      } catch {
        // workspaceError is set in hydrateFromSupabase
      }
    }
  };

  const toggleSaveScholarship = async (scholarship: Scholarship) => {
    const exists = savedScholarshipIds.includes(scholarship.id);
    const next = exists
      ? savedScholarshipIds.filter((id) => id !== scholarship.id)
      : [...savedScholarshipIds, scholarship.id];
    setSavedScholarshipIds(next);
    window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));

    if (supabaseUser && isSupabaseConfigured) {
      try {
        setWorkspaceError(null);
        await toggleSupabaseSavedScholarship(supabaseUser.id, scholarship.id, exists);
      } catch (err) {
        setSavedScholarshipIds(savedScholarshipIds);
        window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(savedScholarshipIds));
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update saved scholarship.');
      }
    }
  };

  const toggleSaveResource = async (resource: LearningResource) => {
    const isSaved = savedResourceIds.includes(resource.id);
    const nextSaved = isSaved
      ? savedResourceIds.filter((id) => id !== resource.id)
      : [...savedResourceIds, resource.id];
    setSavedResourceIds(nextSaved);
    window.localStorage.setItem(STORAGE_KEY_SAVED_RESOURCES, JSON.stringify(nextSaved));

    if (supabaseUser && isSupabaseConfigured) {
      try {
        setWorkspaceError(null);
        await toggleSupabaseSavedResource(supabaseUser.id, resource.id, isSaved);
      } catch (err) {
        setSavedResourceIds(savedResourceIds);
        window.localStorage.setItem(STORAGE_KEY_SAVED_RESOURCES, JSON.stringify(savedResourceIds));
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update saved resource.');
      }
    }
  };

  const toggleLessonComplete = async (resource: LearningResource, lessonId: string) => {
    const current = learningProgress[resource.id] ?? [];
    const exists = current.includes(lessonId);
    const updatedLessons = exists
      ? current.filter((id) => id !== lessonId)
      : [...current, lessonId];
    const nextMap = { ...learningProgress, [resource.id]: updatedLessons };
    setLearningProgress(nextMap);
    window.localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(nextMap));

    if (supabaseUser && isSupabaseConfigured) {
      try {
        setWorkspaceError(null);
        const pct = calculateResourceProgress(updatedLessons, resource.lessons.length);
        await upsertSupabaseLearningProgress({
          userId: supabaseUser.id,
          resourceId: resource.id,
          completedLessonIds: updatedLessons,
          progressPercent: pct,
          isSaved: savedResourceIds.includes(resource.id),
        });
      } catch (err) {
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to sync lesson progress.');
      }
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    const next = notifications.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    setNotifications(next);
    window.localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(next));

    if (supabaseUser && isSupabaseConfigured) {
      try {
        await markSupabaseNotificationRead(supabaseUser.id, notificationId);
      } catch (err) {
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to mark notification as read.');
      }
    }
  };

  const markAllNotificationsRead = async () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    window.localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(next));

    if (supabaseUser && isSupabaseConfigured) {
      try {
        await markSupabaseNotificationRead(supabaseUser.id);
      } catch (err) {
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update notifications.');
      }
    }
  };

  const updateStudentProfile = async (updates: {
    fullName: string;
    phoneNumber?: string;
    institution: string;
    department: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    stateOfOrigin: string;
    notificationsEnabled?: boolean;
  }) => {
    const updated: StudentProfile = {
      ...profile,
      fullName: truncateForBlueprint(updates.fullName, 100),
      phoneNumber:
        updates.phoneNumber !== undefined
          ? truncateForBlueprint(updates.phoneNumber, 30)
          : profile.phoneNumber ?? '',
      institution: truncateForBlueprint(updates.institution, 140),
      department: truncateForBlueprint(updates.department, 120),
      courseOfStudy: truncateForBlueprint(updates.courseOfStudy, 120),
      academicLevel: updates.academicLevel,
      stateOfOrigin: truncateForBlueprint(updates.stateOfOrigin, 80),
      notificationsEnabled:
        updates.notificationsEnabled !== undefined
          ? updates.notificationsEnabled
          : profile.notificationsEnabled,
      updatedAt: new Date().toISOString(),
    };
    setProfile(updated);
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated));

    if (supabaseUser && isSupabaseConfigured) {
      await updateSupabaseProfile(supabaseUser.id, updated);
    }
  };

  const uploadProfileAvatar = async (file: File) => {
    if (supabaseUser && isSupabaseConfigured) {
      const publicUrl = await uploadSupabaseAvatar(supabaseUser.id, file);
      const updated = { ...profile, photoUrl: publicUrl };
      setProfile(updated);
      window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated));
      return;
    }

    // Local preview fallback using FileReader data URL when Supabase env vars are not yet set
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? DEFAULT_AVATAR));
      reader.onerror = () => reject(new Error('Could not read selected image.'));
      reader.readAsDataURL(file);
    });
    const updated = { ...profile, photoUrl: dataUrl };
    setProfile(updated);
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated));
  };

  const loginWithEmail = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase URL and anon key are not configured yet in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Demo Student Workspace below.'
      );
    }
    setAuthError(null);
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    setHasDemoSession(false);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (data.user) {
      setSupabaseUser(data.user);
      await hydrateFromSupabase(data.user);
      setAuthReady(true);
      setStage('main');
    }
  };

  const registerWithEmail = async (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    institution: string;
    department: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    stateOfOrigin: string;
    password: string;
  }): Promise<{ requiresEmailVerification: boolean }> => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase URL and anon key are not configured yet in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Demo Student Workspace below.'
      );
    }
    setAuthError(null);
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    setHasDemoSession(false);

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: truncateForBlueprint(input.fullName, 100),
          phone_number: truncateForBlueprint(input.phoneNumber ?? '', 30),
          institution: truncateForBlueprint(input.institution, 140),
          department: truncateForBlueprint(input.department, 120),
          course_of_study: truncateForBlueprint(input.courseOfStudy, 120),
          academic_level: input.academicLevel,
          state_of_origin: truncateForBlueprint(input.stateOfOrigin, 80),
        },
      },
    });
    if (error) throw error;

    if (!data.session || !data.user) {
      return { requiresEmailVerification: true };
    }

    setSupabaseUser(data.user);
    await hydrateFromSupabase(data.user);
    setAuthReady(true);
    setStage('main');
    return { requiresEmailVerification: false };
  };

  const resendVerificationEmail = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Configure Supabase URL and anon key to resend verification emails.');
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
    });
    if (error) throw error;
  };

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Configure Supabase URL and anon key to send password reset emails.');
    }
    setAuthError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Configure Supabase URL and anon key to update passwords.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    setIsPasswordRecovery(false);
    setStage('main');
  };

  const deleteStudentAccount = async () => {
    if (supabaseUser && isSupabaseConfigured) {
      await invokeDeleteAccount();
    }
    await logout();
  };

  const enterDemoMode = (role: UserRole = 'student') => {
    // Only allow previewing the admin workspace when running offline preview without Supabase
    const effectiveRole: UserRole = !isSupabaseConfigured && role === 'admin' ? 'admin' : 'student';
    setAuthError(null);
    window.localStorage.setItem(STORAGE_KEY_STAGE, effectiveRole);
    setHasDemoSession(true);
    setProfile((prev) => ({
      ...(prev.isDemoUser === false ? DEFAULT_DEMO_PROFILE : prev),
      role: effectiveRole,
      isDemoUser: true,
    }));
    setStage('main');
    setActiveTab(effectiveRole === 'admin' ? 'admin' : 'home');
    setOverlay({ type: 'none' });
  };

  const logout = async () => {
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    window.localStorage.removeItem(STORAGE_KEY_PROFILE);
    window.localStorage.removeItem(STORAGE_KEY_SAVED);
    window.localStorage.removeItem(STORAGE_KEY_SAVED_RESOURCES);
    window.localStorage.removeItem(STORAGE_KEY_PROGRESS);
    setHasDemoSession(false);
    setAuthError(null);
    setIsPasswordRecovery(false);
    if (supabase && supabaseUser) {
      await supabase.auth.signOut();
    }
    setSupabaseUser(null);
    setProfile(DEFAULT_DEMO_PROFILE);
    setScholarships(DEMO_SCHOLARSHIPS);
    setLearningResources(DEMO_LEARNING_RESOURCES);
    setAnnouncements(DEMO_ANNOUNCEMENTS);
    setSavedScholarshipIds(['sch-aa-yari-zamfara']);
    setSavedResourceIds(['res-intro-cs']);
    setLearningProgress({ 'res-intro-cs': ['cs-1'] });
    setOverlay({ type: 'none' });
    setActiveTab('home');
    setStage('auth');
  };

  // Admin Dashboard operations (server-verified Edge Function when Supabase is active)
  const loadAdminDashboard = async () => {
    if (profile.role !== 'admin') return;
    if (supabaseUser && isSupabaseConfigured) {
      const { stats, students } = await fetchSupabaseAdminOverview();
      setAdminStats(stats);
      setAdminStudents(students);
      return;
    }
    setAdminStats({
      totalStudents: adminStudents.length,
      totalScholarships: scholarships.length,
      publishedScholarships: scholarships.filter((s) => s.publicationStatus !== 'draft').length,
      totalResources: learningResources.length,
      publishedResources: learningResources.filter((r) => r.publicationStatus !== 'draft').length,
      totalAnnouncements: announcements.length,
    });
  };

  const adminUpsertScholarship = async (input: Omit<Scholarship, 'initials'>) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('upsert_scholarship', {
        scholarship: {
          ...(input.id ? { id: input.id } : {}),
          title: input.title,
          sponsor: input.provider,
          description: input.summary,
          eligibility_requirements: input.eligibility,
          eligibility_level: input.academicLevel,
          category: input.category,
          funding_type: input.fundingType,
          amount: input.amount,
          location: input.country,
          opening_date: input.openingDate ?? new Date().toISOString().slice(0, 10),
          application_deadline: input.deadline,
          application_url: input.officialUrl,
          image_url: input.imageUrl ?? '',
          publication_status: input.publicationStatus ?? 'published',
          featured: input.featured,
        },
      });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }

    const nextItem: Scholarship = {
      ...input,
      id: input.id || `sch-${Date.now()}`,
      initials: deriveInitials(input.title),
      publicationStatus: input.publicationStatus ?? 'published',
    };
    setScholarships((prev) => {
      const exists = prev.some((s) => s.id === nextItem.id);
      return exists ? prev.map((s) => (s.id === nextItem.id ? nextItem : s)) : [nextItem, ...prev];
    });
  };

  const adminToggleScholarshipStatus = async (id: string, status: PublicationStatus) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('toggle_scholarship_status', { id, publication_status: status });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    setScholarships((prev) =>
      prev.map((s) => (s.id === id ? { ...s, publicationStatus: status } : s))
    );
  };

  const adminDeleteScholarship = async (id: string) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('delete_scholarship', { id });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    setScholarships((prev) => prev.filter((s) => s.id !== id));
  };

  const adminUpsertResource = async (resource: LearningResource) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('upsert_learning_resource', {
        resource: {
          ...(resource.id ? { id: resource.id } : {}),
          title: resource.title,
          description: resource.description,
          category: resource.category,
          instructor: resource.instructor,
          thumbnail_url: resource.thumbnailUrl ?? '',
          resource_url: resource.resourceUrl ?? '',
          resource_type: resource.format,
          level_label: resource.levelLabel,
          duration: resource.duration,
          lessons: resource.lessons,
          publication_status: resource.publicationStatus ?? 'published',
        },
      });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    const nextRes: LearningResource = {
      ...resource,
      id: resource.id || `res-${Date.now()}`,
      publicationStatus: resource.publicationStatus ?? 'published',
    };
    setLearningResources((prev) => {
      const exists = prev.some((r) => r.id === nextRes.id);
      return exists ? prev.map((r) => (r.id === nextRes.id ? nextRes : r)) : [nextRes, ...prev];
    });
  };

  const adminDeleteResource = async (id: string) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('delete_learning_resource', { id });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    setLearningResources((prev) => prev.filter((r) => r.id !== id));
  };

  const adminCreateAnnouncement = async (input: {
    title: string;
    summary: string;
    actionTab: 'home' | 'scholarships' | 'learning';
  }) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('create_announcement', {
        announcement: {
          title: input.title,
          summary: input.summary,
          target_tab: input.actionTab,
        },
      });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    setAnnouncements((prev) => [
      {
        id: `ann-${Date.now()}`,
        title: input.title,
        summary: input.summary,
        publishedAt: 'Just now',
        actionTab: input.actionTab,
        publicationStatus: 'published',
      },
      ...prev,
    ]);
  };

  const adminDeleteAnnouncement = async (id: string) => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      await invokeAdminAction('delete_announcement', { id });
      await hydrateFromSupabase(supabaseUser);
      await loadAdminDashboard();
      return;
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  const adminBroadcastNotification = async (input: {
    title: string;
    message: string;
    category: StudentNotification['category'];
  }): Promise<number> => {
    if (profile.role !== 'admin') throw new Error('Administrator permission required');
    if (supabaseUser && isSupabaseConfigured) {
      const res = await invokeAdminAction<{ sentCount: number }>('broadcast_notification', input);
      await hydrateFromSupabase(supabaseUser);
      return res.sentCount ?? 0;
    }
    const newNotif: StudentNotification = {
      id: `notif-${Date.now()}`,
      title: input.title,
      message: input.message,
      category: input.category,
      read: false,
      timeLabel: 'Just now',
    };
    const next = [newNotif, ...notifications];
    setNotifications(next);
    window.localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(next));
    return 1;
  };

  return (
    <EduReachContext.Provider
      value={{
        stage,
        setStage,
        activeTab,
        setActiveTab,
        overlay,
        setOverlay,
        authReady,
        authLoading: !authReady,
        authStatus: sessionState.authStatus,
        isAuthenticated: sessionState.isAuthenticated,
        isDemoSession: sessionState.isDemoSession,
        isSupabaseBackend: isSupabaseConfigured,
        isPasswordRecovery,
        authError,
        clearAuthError,
        workspaceLoading,
        workspaceError,
        clearWorkspaceError,
        refreshSession,
        user: supabaseUser,
        profile,
        scholarships,
        learningResources,
        announcements,
        savedScholarshipIds,
        savedResourceIds,
        learningProgress,
        notifications,
        darkMode,
        globalSearchQuery,
        setGlobalSearchQuery,
        learningFormatFilter,
        setLearningFormatFilter,
        toggleDarkMode,
        toggleSaveScholarship,
        toggleSaveResource,
        toggleLessonComplete,
        markNotificationRead,
        markAllNotificationsRead,
        updateStudentProfile,
        uploadProfileAvatar,
        loginWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        resetPassword,
        updatePassword,
        deleteStudentAccount,
        enterDemoMode,
        logout,
        adminStats,
        adminStudents,
        loadAdminDashboard,
        adminUpsertScholarship,
        adminToggleScholarshipStatus,
        adminDeleteScholarship,
        adminUpsertResource,
        adminDeleteResource,
        adminCreateAnnouncement,
        adminDeleteAnnouncement,
        adminBroadcastNotification,
      }}
    >
      {children}
    </EduReachContext.Provider>
  );
};

export function useEduReach() {
  const ctx = useContext(EduReachContext);
  if (!ctx) throw new Error('useEduReach must be used within EduReachProvider');
  return ctx;
}
