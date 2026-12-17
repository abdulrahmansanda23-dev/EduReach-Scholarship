import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  clearSupabaseAuthStorage,
  isDemoModeAllowed,
  isSupabaseConfigured,
  requireSupabase,
  setRememberSession,
  supabase,
  supabaseConfigError,
} from '../lib/supabase';
import {
  adminBroadcastSupabaseNotification,
  adminCreateSupabaseAnnouncement,
  adminDeleteSupabaseAnnouncement,
  adminDeleteSupabaseResource,
  adminDeleteSupabaseScholarship,
  adminSetSupabaseRegistrationsOpen,
  adminSetSupabaseUserRole,
  adminToggleSupabaseScholarshipStatus,
  adminUpdateSupabaseApplicationStatus,
  adminUpdateSupabaseUserStatus,
  adminUpsertSupabaseResource,
  adminUpsertSupabaseScholarship,
  clearSignedUrlCaches,
  deleteSupabaseAccount,
  fetchAuthSettings,
  fetchSupabaseAdminOverview,
  fetchSupabaseWorkspaceData,
  markSupabaseNotificationsRead,
  submitSupabaseApplication,
  subscribeUserNotifications,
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
import { LEARNING_RESOURCE_IDS, SCHOLARSHIP_IDS } from '../data/catalogIds';
import {
  AccountStatus,
  AdminDashboardStats,
  Announcement,
  ApplicationStatus,
  AuthAppSettings,
  LearningProgressMap,
  LearningResource,
  MainTab,
  PublicationStatus,
  Scholarship,
  ScholarshipApplication,
  ScreenOverlay,
  StudentLevel,
  StudentNotification,
  StudentProfile,
  UserRole,
} from '../types/edureach';
import {
  AuthStatus,
  calculateResourceProgress,
  canAssignAdminRole,
  canToggleAccountStatus,
  isAdminRole,
  isSuperAdminRole,
  resolveSessionState,
  resolveStageAfterAuthChange,
  sanitizeCachedDemoProfile,
  SessionStage,
  validateUploadFile,
} from '../utils/edureachLogic';

export type AppStage = SessionStage;

const STORAGE_KEY_SAVED = 'edureach_saved_scholarships_v3';
const STORAGE_KEY_SAVED_RESOURCES = 'edureach_saved_resources_v3';
const STORAGE_KEY_PROGRESS = 'edureach_learning_progress_v3';
const STORAGE_KEY_NOTIFS = 'edureach_notifications_v3';
const STORAGE_KEY_APPS = 'edureach_applications_v3';
const STORAGE_KEY_PROFILE = 'edureach_demo_profile_v3';
const STORAGE_KEY_DARK = 'edureach_dark_mode_v3';
const STORAGE_KEY_STAGE = 'edureach_demo_authed_v3';

const DEFAULT_AVATAR = '/src/assets/images/student_avatar_1796640548978.jpg';

const DEFAULT_DEMO_PROFILE: StudentProfile = {
  uid: 'demo-student-01',
  fullName: 'Amina Musa',
  email: 'student@example.edu',
  phoneNumber: '+234 800 000 0000',
  gender: '',
  institution: 'Partner University',
  department: 'Computer Science',
  faculty: 'Faculty of Computing',
  courseOfStudy: 'B.Sc. Computer Science',
  academicLevel: 'Undergraduate',
  stateOfOrigin: 'Zamfara State',
  photoUrl: DEFAULT_AVATAR,
  notificationsEnabled: true,
  role: 'student',
  accountStatus: 'active',
  isDemoUser: true,
};

const EMPTY_AUTH_PROFILE: StudentProfile = {
  uid: '',
  fullName: 'EduReach Student',
  email: '',
  phoneNumber: '',
  gender: '',
  institution: '',
  department: '',
  faculty: '',
  courseOfStudy: '',
  academicLevel: 'Undergraduate',
  stateOfOrigin: '',
  photoUrl: '',
  notificationsEnabled: true,
  role: 'student',
  accountStatus: 'active',
  isDemoUser: false,
};

const EMPTY_ADMIN_STATS: AdminDashboardStats = {
  totalStudents: 0,
  totalScholarships: 0,
  publishedScholarships: 0,
  totalResources: 0,
  publishedResources: 0,
  totalAnnouncements: 0,
  totalApplications: 0,
};

const DEFAULT_DEMO_SAVED_SCHOLARSHIPS: string[] = [
  SCHOLARSHIP_IDS['sch-global-stem-2027'],
  SCHOLARSHIP_IDS['sch-chevening-leaders'],
];

const DEFAULT_DEMO_SAVED_RESOURCES: string[] = [
  LEARNING_RESOURCE_IDS['vid-cs-intro'],
];

const DEFAULT_DEMO_PROGRESS: LearningProgressMap = {
  [LEARNING_RESOURCE_IDS['res-scholarship-essay']]: ['l1', 'l2'],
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
  isDemoModeAllowed: boolean;
  supabaseConfigError: string | null;
  isPasswordRecovery: boolean;
  isPasswordUser: boolean;
  authSettings: AuthAppSettings;
  authError: string | null;
  clearAuthError: () => void;
  workspaceLoading: boolean;
  workspaceError: string | null;
  clearWorkspaceError: () => void;
  refreshSession: () => Promise<void>;
  user: User | null;
  profile: StudentProfile;
  scholarships: Scholarship[];
  learningResources: LearningResource[];
  announcements: Announcement[];
  savedScholarshipIds: string[];
  savedResourceIds: string[];
  learningProgress: LearningProgressMap;
  notifications: StudentNotification[];
  applications: ScholarshipApplication[];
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
  submitScholarshipApplication: (input: {
    scholarship: Scholarship;
    statement: string;
    documentFile?: File | null;
  }) => Promise<ScholarshipApplication>;
  updateStudentProfile: (updates: {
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
  }) => Promise<void>;
  uploadProfileAvatar: (file: File) => Promise<void>;
  loginWithEmail: (email: string, password: string, rememberSession?: boolean) => Promise<void>;
  loginWithGoogle: (rememberSession?: boolean) => Promise<void>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    gender?: string;
    institution: string;
    department: string;
    faculty?: string;
    courseOfStudy?: string;
    academicLevel: StudentLevel;
    stateOfOrigin: string;
    password: string;
  }) => Promise<{ requiresEmailVerification: boolean }>;
  resendVerificationEmail: (email?: string) => Promise<void>;
  checkEmailVerification: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteStudentAccount: () => Promise<void>;
  enterDemoMode: (role?: UserRole) => void;
  logout: () => Promise<void>;
  // Admin Dashboard state & actions
  adminStats: AdminDashboardStats;
  adminStudents: StudentProfile[];
  adminApplications: ScholarshipApplication[];
  loadAdminDashboard: () => Promise<void>;
  adminSetRegistrationsOpen: (open: boolean) => Promise<void>;
  adminToggleStudentStatus: (student: StudentProfile, status: AccountStatus) => Promise<void>;
  adminSetStudentRole: (student: StudentProfile, nextRole: 'student' | 'admin') => Promise<void>;
  adminUpsertScholarship: (
    input: Omit<Scholarship, 'initials'>,
    bannerFile?: File | null
  ) => Promise<void>;
  adminToggleScholarshipStatus: (id: string, status: PublicationStatus) => Promise<void>;
  adminDeleteScholarship: (id: string) => Promise<void>;
  adminUpsertResource: (resource: LearningResource, materialFile?: File | null) => Promise<void>;
  adminDeleteResource: (id: string) => Promise<void>;
  adminCreateAnnouncement: (input: {
    title: string;
    summary: string;
    actionTab: 'home' | 'scholarships' | 'learning';
    imageUrl?: string;
  }) => Promise<void>;
  adminDeleteAnnouncement: (id: string) => Promise<void>;
  adminBroadcastNotification: (input: {
    title: string;
    message: string;
    category: StudentNotification['category'];
  }) => Promise<number>;
  adminUpdateApplicationStatus: (
    application: ScholarshipApplication,
    status: ApplicationStatus
  ) => Promise<void>;
}

const EduReachContext = createContext<EduReachContextValue | undefined>(undefined);

function readDemoJsonStorage<T>(key: string, fallback: T): T {
  if (!isDemoModeAllowed || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeDemoJsonStorage(key: string, value: unknown): void {
  if (!isDemoModeAllowed || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function clearAllUserLocalStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const keys = [
      STORAGE_KEY_SAVED,
      STORAGE_KEY_SAVED_RESOURCES,
      STORAGE_KEY_PROGRESS,
      STORAGE_KEY_NOTIFS,
      STORAGE_KEY_APPS,
      STORAGE_KEY_PROFILE,
      STORAGE_KEY_STAGE,
    ];
    for (const key of keys) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

function hasPasswordIdentity(user: User | null): boolean {
  if (!user) return false;
  if (user.app_metadata?.provider === 'email') return true;
  if (
    Array.isArray(user.app_metadata?.providers) &&
    user.app_metadata.providers.includes('email')
  ) {
    return true;
  }
  return Boolean(user.identities?.some((identity) => identity.provider === 'email'));
}

export const EduReachProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Autostart and cached demo sessions are strictly disabled outside development mode.
  const isAutostart =
    isDemoModeAllowed &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hasDemoSession, setHasDemoSession] = useState<boolean>(() => {
    if (!isDemoModeAllowed) return false;
    if (isAutostart) return true;
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY_STAGE) === '1';
    } catch {
      return false;
    }
  });

  const [stage, setStage] = useState<AppStage>(() => {
    if (isDemoModeAllowed && isAutostart) return 'main';
    if (isDemoModeAllowed) {
      try {
        if (typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY_STAGE) === '1') {
          return 'main';
        }
      } catch {
        // Ignore
      }
    }
    return 'splash';
  });

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [overlay, setOverlay] = useState<ScreenOverlay>({ type: 'none' });
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authSettings, setAuthSettings] = useState<AuthAppSettings>({ registrationsOpen: true });
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [learningFormatFilter, setLearningFormatFilter] = useState('All');

  const inFlightHydrationRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const pendingEmailRef = useRef<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(STORAGE_KEY_DARK) === '1';
    } catch {
      return false;
    }
  });

  const [profile, setProfile] = useState<StudentProfile>(() =>
    hasDemoSession
      ? sanitizeCachedDemoProfile(
          readDemoJsonStorage<unknown>(STORAGE_KEY_PROFILE, null),
          DEFAULT_DEMO_PROFILE
        )
      : EMPTY_AUTH_PROFILE
  );

  const [scholarships, setScholarships] = useState<Scholarship[]>(() =>
    hasDemoSession ? DEMO_SCHOLARSHIPS : []
  );
  const [learningResources, setLearningResources] = useState<LearningResource[]>(() =>
    hasDemoSession ? DEMO_LEARNING_RESOURCES : []
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(() =>
    hasDemoSession ? DEMO_ANNOUNCEMENTS : []
  );
  const [savedScholarshipIds, setSavedScholarshipIds] = useState<string[]>(() =>
    hasDemoSession
      ? readDemoJsonStorage<string[]>(STORAGE_KEY_SAVED, DEFAULT_DEMO_SAVED_SCHOLARSHIPS)
      : []
  );
  const [savedResourceIds, setSavedResourceIds] = useState<string[]>(() =>
    hasDemoSession
      ? readDemoJsonStorage<string[]>(STORAGE_KEY_SAVED_RESOURCES, DEFAULT_DEMO_SAVED_RESOURCES)
      : []
  );
  const [learningProgress, setLearningProgress] = useState<LearningProgressMap>(() =>
    hasDemoSession
      ? readDemoJsonStorage<LearningProgressMap>(STORAGE_KEY_PROGRESS, DEFAULT_DEMO_PROGRESS)
      : {}
  );
  const [notifications, setNotifications] = useState<StudentNotification[]>(() =>
    hasDemoSession ? readDemoJsonStorage<StudentNotification[]>(STORAGE_KEY_NOTIFS, DEMO_NOTIFICATIONS) : []
  );
  const [applications, setApplications] = useState<ScholarshipApplication[]>(() =>
    hasDemoSession ? readDemoJsonStorage<ScholarshipApplication[]>(STORAGE_KEY_APPS, []) : []
  );

  const [adminStats, setAdminStats] = useState<AdminDashboardStats>(EMPTY_ADMIN_STATS);
  const [adminStudents, setAdminStudents] = useState<StudentProfile[]>([]);
  const [adminApplications, setAdminApplications] = useState<ScholarshipApplication[]>([]);

  const isPasswordUser = hasPasswordIdentity(authUser);
  const activeAuthenticatedUser = isSupabaseConfigured && !isPasswordRecovery ? authUser : null;

  const sessionState = resolveSessionState({
    authReady,
    hasAuthenticatedUser: Boolean(activeAuthenticatedUser),
    hasDemoSession: isDemoModeAllowed && hasDemoSession,
    isAutostart,
  });

  const resetInMemoryWorkspace = useCallback(() => {
    setProfile(EMPTY_AUTH_PROFILE);
    setScholarships([]);
    setLearningResources([]);
    setAnnouncements([]);
    setSavedScholarshipIds([]);
    setSavedResourceIds([]);
    setLearningProgress({});
    setNotifications([]);
    setApplications([]);
    setAdminStats(EMPTY_ADMIN_STATS);
    setAdminStudents([]);
    setAdminApplications([]);
    setActiveTab('home');
    setOverlay({ type: 'none' });
    setWorkspaceError(null);
  }, []);

  const hydrateFromSupabase = useCallback(
    async (targetUser: User): Promise<void> => {
      if (!isSupabaseConfigured || !supabase) return;
      if (inFlightHydrationRef.current?.uid === targetUser.id) {
        return inFlightHydrationRef.current.promise;
      }

      const task = (async () => {
        setWorkspaceLoading(true);
        setWorkspaceError(null);
        try {
          const [workspace, settings] = await Promise.all([
            fetchSupabaseWorkspaceData(targetUser.id),
            fetchAuthSettings(),
          ]);

          if (workspace.profile.accountStatus === 'suspended') {
            await supabase.auth.signOut().catch(() => undefined);
            clearAllUserLocalStorage();
            clearSupabaseAuthStorage();
            clearSignedUrlCaches();
            resetInMemoryWorkspace();
            setHasDemoSession(false);
            setAuthUser(null);
            setAuthError(
              'Your account has been suspended by an administrator. Please contact EduReach support.'
            );
            setStage('auth');
            return;
          }

          setAuthSettings(settings);
          setProfile(workspace.profile);
          setScholarships(workspace.scholarships);
          setLearningResources(workspace.learningResources);
          setAnnouncements(workspace.announcements);
          setSavedScholarshipIds(workspace.savedScholarshipIds);
          setSavedResourceIds(workspace.savedResourceIds);
          setLearningProgress(workspace.learningProgress);
          setNotifications(workspace.notifications);
          setApplications(workspace.applications);
          setHasDemoSession(false);
          if (!isAdminRole(workspace.profile.role)) {
            setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
          }
        } catch (err) {
          setWorkspaceError(
            err instanceof Error ? err.message : 'Unable to sync your EduReach workspace.'
          );
        } finally {
          setWorkspaceLoading(false);
          if (inFlightHydrationRef.current?.uid === targetUser.id) {
            inFlightHydrationRef.current = null;
          }
        }
      })();

      inFlightHydrationRef.current = { uid: targetUser.id, promise: task };
      return task;
    },
    [resetInMemoryWorkspace]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem(STORAGE_KEY_DARK, darkMode ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Load public registration flag when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    fetchAuthSettings()
      .then((settings) => {
        if (active) setAuthSettings(settings);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Initialize Supabase Auth session and subscribe to auth state transitions.
  // Keep callback synchronous (no awaited Supabase queries inside) to avoid client lock contention.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthUser(null);
        } else {
          setAuthUser(data.session?.user ?? null);
          if (data.session?.user) {
            setHasDemoSession(false);
          }
        }
        setAuthReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthUser(null);
        setAuthReady(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setAuthUser(session?.user ?? null);
        setHasDemoSession(false);
        setStage('auth');
        setAuthReady(true);
        return;
      }

      if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
        setAuthUser(null);
        setHasDemoSession(false);
        clearAllUserLocalStorage();
        clearSupabaseAuthStorage();
        clearSignedUrlCaches();
        resetInMemoryWorkspace();
        setStage('auth');
        setAuthReady(true);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const nextUser = session?.user ?? null;
        setAuthUser(nextUser);
        if (nextUser) {
          setHasDemoSession(false);
          setAuthError(null);
        }
        setAuthReady(true);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [resetInMemoryWorkspace]);

  // Hydrate workspace whenever an authenticated non-recovery Supabase user changes
  useEffect(() => {
    if (!isSupabaseConfigured || !activeAuthenticatedUser) return;
    void hydrateFromSupabase(activeAuthenticatedUser);
  }, [activeAuthenticatedUser, hydrateFromSupabase]);

  // Subscribe to realtime notifications for the signed-in user
  useEffect(() => {
    if (!isSupabaseConfigured || !activeAuthenticatedUser) return;
    return subscribeUserNotifications(activeAuthenticatedUser.id, (incoming) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
    });
  }, [activeAuthenticatedUser]);

  // Keep top-level routing stage synchronized with auth state
  useEffect(() => {
    if (isPasswordRecovery) {
      setStage('auth');
      return;
    }
    if (!authReady) return;
    setStage((prev) =>
      resolveStageAfterAuthChange({
        currentStage: prev,
        hasAuthenticatedUser: Boolean(activeAuthenticatedUser),
        hasDemoSession: isDemoModeAllowed && hasDemoSession,
        isAutostart,
      })
    );
  }, [authReady, activeAuthenticatedUser, hasDemoSession, isAutostart, isPasswordRecovery]);

  // Persist autostart demo flag only in development
  useEffect(() => {
    if (isDemoModeAllowed && isAutostart && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY_STAGE, '1');
      } catch {
        // Ignore
      }
    }
  }, [isAutostart]);

  const clearAuthError = () => setAuthError(null);
  const clearWorkspaceError = () => setWorkspaceError(null);
  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const refreshSession = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      setAuthUser(null);
      return;
    }
    setAuthUser(data.user);
    await hydrateFromSupabase(data.user);
  }, [hydrateFromSupabase]);

  const toggleSaveScholarship = async (scholarship: Scholarship) => {
    const exists = savedScholarshipIds.includes(scholarship.id);
    const previous = savedScholarshipIds;
    const next = exists
      ? previous.filter((id) => id !== scholarship.id)
      : [scholarship.id, ...previous];
    setSavedScholarshipIds(next);

    if (activeAuthenticatedUser) {
      try {
        await toggleSupabaseSavedScholarship(activeAuthenticatedUser.id, scholarship.id, !exists);
      } catch (err) {
        setSavedScholarshipIds(previous);
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update saved scholarships.');
      }
      return;
    }

    if (sessionState.isDemoSession) {
      writeDemoJsonStorage(STORAGE_KEY_SAVED, next);
    }
  };

  const toggleSaveResource = async (resource: LearningResource) => {
    const exists = savedResourceIds.includes(resource.id);
    const previous = savedResourceIds;
    const next = exists
      ? previous.filter((id) => id !== resource.id)
      : [resource.id, ...previous];
    setSavedResourceIds(next);

    if (activeAuthenticatedUser) {
      try {
        await toggleSupabaseSavedResource(activeAuthenticatedUser.id, resource.id, !exists);
      } catch (err) {
        setSavedResourceIds(previous);
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update saved resources.');
      }
      return;
    }

    if (sessionState.isDemoSession) {
      writeDemoJsonStorage(STORAGE_KEY_SAVED_RESOURCES, next);
    }
  };

  const toggleLessonComplete = async (resource: LearningResource, lessonId: string) => {
    const previous = learningProgress;
    const existing = previous[resource.id] ?? [];
    const nextCompleted = existing.includes(lessonId)
      ? existing.filter((id) => id !== lessonId)
      : [...existing, lessonId];
    const nextMap: LearningProgressMap = {
      ...previous,
      [resource.id]: nextCompleted,
    };
    setLearningProgress(nextMap);

    if (activeAuthenticatedUser) {
      const pct = calculateResourceProgress(nextCompleted, resource.lessons.length);
      try {
        await upsertSupabaseLearningProgress(
          activeAuthenticatedUser.id,
          resource.id,
          nextCompleted,
          pct
        );
      } catch (err) {
        setLearningProgress(previous);
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to save lesson progress.');
      }
      return;
    }

    if (sessionState.isDemoSession) {
      writeDemoJsonStorage(STORAGE_KEY_PROGRESS, nextMap);
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    const previous = notifications;
    const next = previous.map((n) => (n.id === notificationId ? { ...n, read: true } : n));
    setNotifications(next);

    if (activeAuthenticatedUser) {
      try {
        await markSupabaseNotificationsRead(activeAuthenticatedUser.id, notificationId);
      } catch (err) {
        setNotifications(previous);
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to mark notification read.');
      }
      return;
    }

    if (sessionState.isDemoSession) {
      writeDemoJsonStorage(STORAGE_KEY_NOTIFS, next);
    }
  };

  const markAllNotificationsRead = async () => {
    const previous = notifications;
    const next = previous.map((n) => ({ ...n, read: true }));
    setNotifications(next);

    if (activeAuthenticatedUser) {
      try {
        await markSupabaseNotificationsRead(activeAuthenticatedUser.id);
      } catch (err) {
        setNotifications(previous);
        setWorkspaceError(err instanceof Error ? err.message : 'Unable to update notifications.');
      }
      return;
    }

    if (sessionState.isDemoSession) {
      writeDemoJsonStorage(STORAGE_KEY_NOTIFS, next);
    }
  };

  const submitScholarshipApplication = async (input: {
    scholarship: Scholarship;
    statement: string;
    documentFile?: File | null;
  }): Promise<ScholarshipApplication> => {
    if (activeAuthenticatedUser) {
      const created = await submitSupabaseApplication({
        userId: activeAuthenticatedUser.id,
        scholarship: input.scholarship,
        statement: input.statement,
        documentFile: input.documentFile,
      });
      setApplications((prev) => [created, ...prev.filter((a) => a.applicationId !== created.applicationId)]);
      return created;
    }

    if (!sessionState.isDemoSession) {
      throw new Error('Please sign in to submit a scholarship application.');
    }

    if (applications.some((a) => a.scholarshipId === input.scholarship.id)) {
      throw new Error('You have already submitted an application for this scholarship.');
    }

    const nowIso = new Date().toISOString();
    const demoApp: ScholarshipApplication = {
      applicationId: `demo-app-${Date.now()}`,
      userId: profile.uid,
      scholarshipId: input.scholarship.id,
      scholarshipTitle: input.scholarship.title,
      applicantName: profile.fullName,
      applicantEmail: profile.email,
      applicationStatus: 'submitted',
      statement: input.statement.trim(),
      submittedAt: nowIso,
      updatedAt: nowIso,
    };
    const next = [demoApp, ...applications];
    setApplications(next);
    writeDemoJsonStorage(STORAGE_KEY_APPS, next);
    return demoApp;
  };

  const updateStudentProfile = async (updates: {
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
  }) => {
    if (activeAuthenticatedUser) {
      await updateSupabaseProfile(activeAuthenticatedUser.id, updates);
      setProfile((prev) => ({
        ...prev,
        fullName: updates.fullName.trim(),
        phoneNumber: (updates.phoneNumber ?? '').trim(),
        gender: (updates.gender ?? '').trim(),
        institution: updates.institution.trim(),
        department: updates.department.trim(),
        faculty: (updates.faculty ?? '').trim(),
        courseOfStudy: updates.courseOfStudy.trim(),
        academicLevel: updates.academicLevel,
        stateOfOrigin: updates.stateOfOrigin.trim(),
        notificationsEnabled:
          typeof updates.notificationsEnabled === 'boolean'
            ? updates.notificationsEnabled
            : prev.notificationsEnabled,
      }));
      return;
    }

    if (!sessionState.isDemoSession) {
      throw new Error('Please sign in to update your profile.');
    }

    const nextProfile: StudentProfile = {
      ...profile,
      fullName: updates.fullName.trim(),
      phoneNumber: (updates.phoneNumber ?? '').trim(),
      gender: (updates.gender ?? '').trim(),
      institution: updates.institution.trim(),
      department: updates.department.trim(),
      faculty: (updates.faculty ?? '').trim(),
      courseOfStudy: updates.courseOfStudy.trim(),
      academicLevel: updates.academicLevel,
      stateOfOrigin: updates.stateOfOrigin.trim(),
      notificationsEnabled:
        typeof updates.notificationsEnabled === 'boolean'
          ? updates.notificationsEnabled
          : profile.notificationsEnabled,
      role: 'student',
      accountStatus: 'active',
      isDemoUser: true,
    };
    setProfile(nextProfile);
    writeDemoJsonStorage(STORAGE_KEY_PROFILE, nextProfile);
  };

  const uploadProfileAvatar = async (file: File) => {
    const errMsg = validateUploadFile(file, 'avatars');
    if (errMsg) {
      throw new Error(errMsg);
    }

    if (activeAuthenticatedUser) {
      const uploaded = await uploadSupabaseAvatar(activeAuthenticatedUser.id, file);
      setProfile((prev) => ({ ...prev, photoUrl: uploaded.resolvedUrl }));
      return;
    }

    if (!sessionState.isDemoSession) {
      throw new Error('Please sign in to upload a profile photo.');
    }

    throw new Error('Profile photo uploads require a connected Supabase account.');
  };

  const loginWithEmail = async (email: string, password: string, rememberSession = true) => {
    const client = requireSupabase();
    setAuthError(null);
    setRememberSession(rememberSession);
    const trimmedEmail = email.trim().toLowerCase();
    pendingEmailRef.current = trimmedEmail;

    const { data, error } = await client.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    if (error) {
      throw new Error(error.message);
    }
    if (data.user) {
      setIsPasswordRecovery(false);
      setHasDemoSession(false);
      setAuthUser(data.user);
      await hydrateFromSupabase(data.user);
    }
  };

  const loginWithGoogle = async (rememberSession = true) => {
    const client = requireSupabase();
    setAuthError(null);
    setRememberSession(rememberSession);
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
    if (error) {
      throw new Error(error.message);
    }
  };

  const registerWithEmail = async (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    gender?: string;
    institution: string;
    department: string;
    faculty?: string;
    courseOfStudy?: string;
    academicLevel: StudentLevel;
    stateOfOrigin: string;
    password: string;
  }): Promise<{ requiresEmailVerification: boolean }> => {
    const client = requireSupabase();
    setAuthError(null);

    const settings = await fetchAuthSettings();
    setAuthSettings(settings);
    if (!settings.registrationsOpen) {
      throw new Error('REGISTRATIONS_CLOSED: New student registrations are currently closed.');
    }

    const trimmedEmail = input.email.trim().toLowerCase();
    pendingEmailRef.current = trimmedEmail;
    setRememberSession(true);

    // Role is intentionally omitted; the database trigger always assigns 'student'.
    const { data, error } = await client.auth.signUp({
      email: trimmedEmail,
      password: input.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: input.fullName.trim(),
          phone_number: (input.phoneNumber ?? '').trim(),
          gender: (input.gender ?? '').trim(),
          institution: input.institution.trim(),
          faculty: (input.faculty ?? '').trim(),
          department: input.department.trim(),
          course_of_study: (input.courseOfStudy ?? input.department).trim() || 'General Studies',
          academic_level: input.academicLevel,
          state_of_origin: input.stateOfOrigin.trim(),
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.session && data.user) {
      setIsPasswordRecovery(false);
      setHasDemoSession(false);
      setAuthUser(data.user);
      await hydrateFromSupabase(data.user);
      return { requiresEmailVerification: false };
    }

    return { requiresEmailVerification: true };
  };

  const resendVerificationEmail = async (email?: string) => {
    const client = requireSupabase();
    const target = (email ?? pendingEmailRef.current ?? authUser?.email ?? '').trim().toLowerCase();
    if (!target) {
      throw new Error('Enter your email address to resend the verification link.');
    }
    const { error } = await client.auth.resend({
      type: 'signup',
      email: target,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (error) {
      throw new Error(error.message);
    }
  };

  const checkEmailVerification = async (): Promise<boolean> => {
    const client = requireSupabase();
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user) {
      return false;
    }
    const confirmed = Boolean(data.session.user.email_confirmed_at);
    if (confirmed) {
      setAuthUser(data.session.user);
      await hydrateFromSupabase(data.session.user);
    }
    return confirmed;
  };

  const resetPassword = async (email: string) => {
    const client = requireSupabase();
    const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/`,
    });
    if (error) {
      throw new Error(error.message);
    }
  };

  const updatePassword = async (newPassword: string) => {
    const client = requireSupabase();
    const { data, error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
    setIsPasswordRecovery(false);
    if (typeof window !== 'undefined' && (window.location.hash || window.location.search)) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (data.user) {
      setAuthUser(data.user);
      await hydrateFromSupabase(data.user);
      setStage('main');
    } else {
      setStage('auth');
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!activeAuthenticatedUser?.email) {
      throw new Error('Sign in with an email and password account to change your password.');
    }
    const client = requireSupabase();
    const { error: verifyError } = await client.auth.signInWithPassword({
      email: activeAuthenticatedUser.email,
      password: currentPassword,
    });
    if (verifyError) {
      throw new Error('Current password is incorrect.');
    }
    const { error: updateError } = await client.auth.updateUser({ password: newPassword });
    if (updateError) {
      throw new Error(updateError.message);
    }
  };

  const logout = async () => {
    setAuthError(null);
    setIsPasswordRecovery(false);
    setHasDemoSession(false);
    if (supabase && authUser) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setAuthUser(null);
    clearAllUserLocalStorage();
    clearSupabaseAuthStorage();
    clearSignedUrlCaches();
    resetInMemoryWorkspace();
    setStage('auth');
  };

  const deleteStudentAccount = async () => {
    if (!activeAuthenticatedUser) {
      throw new Error('Account deletion is only available for signed-in Supabase accounts.');
    }
    await deleteSupabaseAccount();
    await supabase?.auth.signOut().catch(() => undefined);
    setIsPasswordRecovery(false);
    setHasDemoSession(false);
    setAuthUser(null);
    clearAllUserLocalStorage();
    clearSupabaseAuthStorage();
    clearSignedUrlCaches();
    resetInMemoryWorkspace();
    setStage('auth');
  };

  const enterDemoMode = (_requestedRole?: UserRole) => {
    // Strictly available only in local development; never grants admin privileges.
    if (!isDemoModeAllowed) return;
    const safeProfile = sanitizeCachedDemoProfile(
      readDemoJsonStorage<unknown>(STORAGE_KEY_PROFILE, null),
      DEFAULT_DEMO_PROFILE
    );
    setHasDemoSession(true);
    setProfile(safeProfile);
    setScholarships(DEMO_SCHOLARSHIPS);
    setLearningResources(DEMO_LEARNING_RESOURCES);
    setAnnouncements(DEMO_ANNOUNCEMENTS);
    setSavedScholarshipIds(
      readDemoJsonStorage<string[]>(STORAGE_KEY_SAVED, DEFAULT_DEMO_SAVED_SCHOLARSHIPS)
    );
    setSavedResourceIds(
      readDemoJsonStorage<string[]>(STORAGE_KEY_SAVED_RESOURCES, DEFAULT_DEMO_SAVED_RESOURCES)
    );
    setLearningProgress(
      readDemoJsonStorage<LearningProgressMap>(STORAGE_KEY_PROGRESS, DEFAULT_DEMO_PROGRESS)
    );
    setNotifications(
      readDemoJsonStorage<StudentNotification[]>(STORAGE_KEY_NOTIFS, DEMO_NOTIFICATIONS)
    );
    setApplications(readDemoJsonStorage<ScholarshipApplication[]>(STORAGE_KEY_APPS, []));
    setActiveTab('home');
    setOverlay({ type: 'none' });
    setStage('main');
    try {
      window.localStorage.setItem(STORAGE_KEY_STAGE, '1');
    } catch {
      // Ignore
    }
  };

  // -------------------------------------------------------------------------
  // Administrator actions (server-authorized via admin-actions Edge Function)
  // -------------------------------------------------------------------------

  const requireAdminSession = (): User => {
    if (!activeAuthenticatedUser || !isSupabaseConfigured || !isAdminRole(profile.role)) {
      throw new Error('Administrator permission required.');
    }
    return activeAuthenticatedUser;
  };

  const loadAdminDashboard = useCallback(async () => {
    if (!activeAuthenticatedUser || !isSupabaseConfigured || !isAdminRole(profile.role)) {
      return;
    }
    const overview = await fetchSupabaseAdminOverview();
    setAdminStats(overview.stats);
    setAdminStudents(overview.students);
    setAdminApplications(overview.applications);
    setAuthSettings((prev) => ({ ...prev, registrationsOpen: overview.registrationsOpen }));
  }, [activeAuthenticatedUser, profile.role]);

  const adminSetRegistrationsOpen = async (open: boolean) => {
    requireAdminSession();
    if (!isSuperAdminRole(profile.role)) {
      throw new Error('Only a Super Admin can change registration access.');
    }
    await adminSetSupabaseRegistrationsOpen(open);
    setAuthSettings((prev) => ({ ...prev, registrationsOpen: open }));
  };

  const adminToggleStudentStatus = async (student: StudentProfile, status: AccountStatus) => {
    requireAdminSession();
    if (!canToggleAccountStatus(profile, student)) {
      throw new Error('You do not have permission to change this account status.');
    }
    await adminUpdateSupabaseUserStatus(student.uid, status);
    await loadAdminDashboard();
  };

  const adminSetStudentRole = async (student: StudentProfile, nextRole: 'student' | 'admin') => {
    requireAdminSession();
    if (!canAssignAdminRole(profile, student)) {
      throw new Error('Only a Super Admin can change user roles.');
    }
    await adminSetSupabaseUserRole(student.uid, nextRole);
    await loadAdminDashboard();
  };

  const adminUpsertScholarship = async (
    input: Omit<Scholarship, 'initials'>,
    bannerFile?: File | null
  ) => {
    const currentUser = requireAdminSession();
    await adminUpsertSupabaseScholarship(input, bannerFile);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminToggleScholarshipStatus = async (id: string, status: PublicationStatus) => {
    const currentUser = requireAdminSession();
    await adminToggleSupabaseScholarshipStatus(id, status);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminDeleteScholarship = async (id: string) => {
    const currentUser = requireAdminSession();
    await adminDeleteSupabaseScholarship(id);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminUpsertResource = async (resource: LearningResource, materialFile?: File | null) => {
    const currentUser = requireAdminSession();
    await adminUpsertSupabaseResource(resource, materialFile);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminDeleteResource = async (id: string) => {
    const currentUser = requireAdminSession();
    await adminDeleteSupabaseResource(id);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminCreateAnnouncement = async (input: {
    title: string;
    summary: string;
    actionTab: 'home' | 'scholarships' | 'learning';
    imageUrl?: string;
  }) => {
    const currentUser = requireAdminSession();
    await adminCreateSupabaseAnnouncement(input);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminDeleteAnnouncement = async (id: string) => {
    const currentUser = requireAdminSession();
    await adminDeleteSupabaseAnnouncement(id);
    await hydrateFromSupabase(currentUser);
    await loadAdminDashboard();
  };

  const adminBroadcastNotification = async (input: {
    title: string;
    message: string;
    category: StudentNotification['category'];
  }): Promise<number> => {
    const currentUser = requireAdminSession();
    const sentCount = await adminBroadcastSupabaseNotification(input);
    await hydrateFromSupabase(currentUser);
    return sentCount;
  };

  const adminUpdateApplicationStatus = async (
    application: ScholarshipApplication,
    status: ApplicationStatus
  ) => {
    requireAdminSession();
    await adminUpdateSupabaseApplicationStatus(application.applicationId, status);
    await loadAdminDashboard();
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
        isDemoModeAllowed,
        supabaseConfigError,
        isPasswordRecovery,
        isPasswordUser,
        authSettings,
        authError,
        clearAuthError,
        workspaceLoading,
        workspaceError,
        clearWorkspaceError,
        refreshSession,
        user: activeAuthenticatedUser,
        profile,
        scholarships,
        learningResources,
        announcements,
        savedScholarshipIds,
        savedResourceIds,
        learningProgress,
        notifications,
        applications,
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
        submitScholarshipApplication,
        updateStudentProfile,
        uploadProfileAvatar,
        loginWithEmail,
        loginWithGoogle,
        registerWithEmail,
        resendVerificationEmail,
        checkEmailVerification,
        resetPassword,
        updatePassword,
        changePassword,
        deleteStudentAccount,
        enterDemoMode,
        logout,
        adminStats,
        adminStudents,
        adminApplications,
        loadAdminDashboard,
        adminSetRegistrationsOpen,
        adminToggleStudentStatus,
        adminSetStudentRole,
        adminUpsertScholarship,
        adminToggleScholarshipStatus,
        adminDeleteScholarship,
        adminUpsertResource,
        adminDeleteResource,
        adminCreateAnnouncement,
        adminDeleteAnnouncement,
        adminBroadcastNotification,
        adminUpdateApplicationStatus,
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
