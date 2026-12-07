import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  createUserWithEmailAndPassword,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  testFirestoreConnection,
  updateProfile,
} from '../firebase';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_LEARNING_RESOURCES,
  DEMO_NOTIFICATIONS,
  DEMO_SCHOLARSHIPS,
} from '../data/demoData';
import {
  AcademicLevel,
  Announcement,
  LearningProgressMap,
  LearningResource,
  MainTab,
  Scholarship,
  ScreenOverlay,
  StudentNotification,
  StudentProfile,
} from '../types/edureach';
import {
  AuthStatus,
  calculateResourceProgress,
  resolveSessionState,
  resolveStageAfterAuthChange,
  SessionStage,
  truncateForBlueprint,
} from '../utils/edureachLogic';

export type AppStage = SessionStage;

const STORAGE_KEY_SAVED = 'edureach_saved_scholarships_v2';
const STORAGE_KEY_PROGRESS = 'edureach_learning_progress_v2';
const STORAGE_KEY_NOTIFS = 'edureach_notifications_v2';
const STORAGE_KEY_PROFILE = 'edureach_demo_profile_v2';
const STORAGE_KEY_DARK = 'edureach_dark_mode_v2';
const STORAGE_KEY_STAGE = 'edureach_demo_authed_v2';

const DEFAULT_AVATAR = '/src/assets/images/student_avatar_1796640548978.jpg';

const DEFAULT_DEMO_PROFILE: StudentProfile = {
  uid: 'demo-student-01',
  fullName: 'Abdulrahman Sanda Adamu',
  email: 'abdulrahmansanda23@gmail.com',
  phoneNumber: '+234 800 000 0000',
  institution: 'Partner University',
  courseOfStudy: 'B.Sc. Computer Science',
  academicLevel: 'Undergraduate',
  photoUrl: DEFAULT_AVATAR,
  notificationsEnabled: true,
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
  authError: string | null;
  clearAuthError: () => void;
  refreshSession: () => Promise<void>;
  user: User | null;
  firebaseUser: User | null;
  profile: StudentProfile;
  scholarships: Scholarship[];
  learningResources: LearningResource[];
  announcements: Announcement[];
  savedScholarshipIds: string[];
  learningProgress: LearningProgressMap;
  notifications: StudentNotification[];
  darkMode: boolean;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  learningFormatFilter: string;
  setLearningFormatFilter: (format: string) => void;
  toggleDarkMode: () => void;
  toggleSaveScholarship: (scholarship: Scholarship) => Promise<void>;
  toggleLessonComplete: (resource: LearningResource, lessonId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateStudentProfile: (updates: {
    fullName: string;
    institution: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    notificationsEnabled?: boolean;
  }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    password: string;
  }) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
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
    return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY_STAGE) === '1';
  });

  const [stage, setStage] = useState<AppStage>(() => {
    if (isAutostart) return 'main';
    if (typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY_STAGE) === '1') {
      return 'main';
    }
    return 'splash';
  });

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [overlay, setOverlay] = useState<ScreenOverlay>({ type: 'none' });
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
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

  const [savedScholarshipIds, setSavedScholarshipIds] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? readJsonStorage<string[]>(STORAGE_KEY_SAVED, ['sch-aa-yari-zamfara'])
      : ['sch-aa-yari-zamfara']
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

  const sessionState = resolveSessionState({
    authReady,
    hasFirebaseUser: Boolean(firebaseUser),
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

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      if (currentUser) {
        window.localStorage.removeItem(STORAGE_KEY_STAGE);
        setHasDemoSession(false);
        setFirebaseUser(currentUser);
        setAuthError(null);
        try {
          await hydrateFromFirestore(currentUser);
        } catch (error) {
          if (active) {
            setAuthError(error instanceof Error ? error.message : 'Failed to load user session.');
          }
        } finally {
          if (active) {
            setAuthReady(true);
            setStage('main');
          }
        }
      } else {
        setFirebaseUser(null);
        const persistedDemo =
          isAutostart ||
          (typeof window !== 'undefined' &&
            window.localStorage.getItem(STORAGE_KEY_STAGE) === '1');
        setHasDemoSession(persistedDemo);
        setStage((prevStage) =>
          resolveStageAfterAuthChange({
            currentStage: prevStage,
            hasFirebaseUser: false,
            hasDemoSession: persistedDemo,
            isAutostart,
          })
        );
        setAuthReady(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isAutostart]);

  async function hydrateFromFirestore(user: User) {
    const uid = user.uid;
    const profilePath = `users/${uid}`;
    try {
      const profileRef = doc(db, 'users', uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const data = snap.data();
        setProfile({
          uid,
          fullName: String(data.fullName || user.displayName || 'EduReach Student'),
          email: String(data.email || user.email || ''),
          institution: String(data.institution || ''),
          courseOfStudy: String(data.courseOfStudy || ''),
          academicLevel: (data.academicLevel as AcademicLevel) || 'Undergraduate',
          photoUrl: String(data.photoUrl || user.photoURL || DEFAULT_AVATAR),
          notificationsEnabled: data.notificationsEnabled !== false,
          isDemoUser: false,
        });
      } else {
        const initialProfile: StudentProfile = {
          uid,
          fullName: truncateForBlueprint(user.displayName || 'EduReach Student', 100),
          email: truncateForBlueprint(user.email || 'student@edureach.edu', 160),
          institution: 'Partner University',
          courseOfStudy: 'Undergraduate Studies',
          academicLevel: 'Undergraduate',
          photoUrl: truncateForBlueprint(user.photoURL || DEFAULT_AVATAR, 500),
          notificationsEnabled: true,
          isDemoUser: false,
        };
        await setDoc(profileRef, {
          uid: initialProfile.uid,
          fullName: initialProfile.fullName,
          email: initialProfile.email,
          institution: initialProfile.institution,
          courseOfStudy: initialProfile.courseOfStudy,
          academicLevel: initialProfile.academicLevel,
          photoUrl: initialProfile.photoUrl,
          notificationsEnabled: initialProfile.notificationsEnabled,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(initialProfile);
      }

      const savedPath = `users/${uid}/savedScholarships`;
      const savedQ = query(
        collection(db, savedPath),
        where('userId', '==', uid),
        limit(50)
      );
      const savedSnap = await getDocs(savedQ);
      setSavedScholarshipIds(savedSnap.docs.map((d) => d.id));

      const progressPath = `users/${uid}/learningProgress`;
      const progressQ = query(
        collection(db, progressPath),
        where('userId', '==', uid),
        limit(50)
      );
      const progressSnap = await getDocs(progressQ);
      const loadedProgress: LearningProgressMap = {};
      progressSnap.docs.forEach((d) => {
        const data = d.data();
        if (Array.isArray(data.completedLessonIds)) {
          loadedProgress[d.id] = data.completedLessonIds.map(String);
        }
      });
      setLearningProgress(loadedProgress);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }
  }

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const toggleSaveScholarship = async (scholarship: Scholarship) => {
    const exists = savedScholarshipIds.includes(scholarship.id);
    const next = exists
      ? savedScholarshipIds.filter((id) => id !== scholarship.id)
      : [...savedScholarshipIds, scholarship.id];
    setSavedScholarshipIds(next);
    window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const docPath = `users/${uid}/savedScholarships/${scholarship.id}`;
      try {
        const ref = doc(db, 'users', uid, 'savedScholarships', scholarship.id);
        if (exists) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, {
            scholarshipId: scholarship.id,
            userId: uid,
            title: truncateForBlueprint(scholarship.title, 160),
            provider: truncateForBlueprint(scholarship.provider, 140),
            savedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, exists ? OperationType.DELETE : OperationType.CREATE, docPath);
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

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const docPath = `users/${uid}/learningProgress/${resource.id}`;
      try {
        const ref = doc(db, 'users', uid, 'learningProgress', resource.id);
        const existingSnap = await getDoc(ref);
        const pct = calculateResourceProgress(updatedLessons, resource.lessons.length);
        if (existingSnap.exists()) {
          await updateDoc(ref, {
            completedLessonIds: updatedLessons.slice(0, 30),
            progressPercent: pct,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            resourceId: resource.id,
            userId: uid,
            completedLessonIds: updatedLessons.slice(0, 30),
            progressPercent: pct,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    const next = notifications.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    setNotifications(next);
    window.localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(next));
  };

  const markAllNotificationsRead = async () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    window.localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(next));
  };

  const updateStudentProfile = async (updates: {
    fullName: string;
    institution: string;
    courseOfStudy: string;
    academicLevel: AcademicLevel;
    notificationsEnabled?: boolean;
  }) => {
    const updated: StudentProfile = {
      ...profile,
      fullName: truncateForBlueprint(updates.fullName, 100),
      institution: truncateForBlueprint(updates.institution, 140),
      courseOfStudy: truncateForBlueprint(updates.courseOfStudy, 120),
      academicLevel: updates.academicLevel,
      notificationsEnabled:
        updates.notificationsEnabled !== undefined
          ? updates.notificationsEnabled
          : profile.notificationsEnabled,
    };
    setProfile(updated);
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated));

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const docPath = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          fullName: updated.fullName,
          institution: updated.institution,
          courseOfStudy: updated.courseOfStudy,
          academicLevel: updated.academicLevel,
          notificationsEnabled: updated.notificationsEnabled,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    }
  };

  const clearAuthError = () => setAuthError(null);

  const refreshSession = async () => {
    const current = auth.currentUser;
    if (current) {
      await hydrateFromFirestore(current);
    }
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    setHasDemoSession(false);
    const result = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(result.user);
    await hydrateFromFirestore(result.user);
    setAuthReady(true);
    setStage('main');
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    setHasDemoSession(false);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setFirebaseUser(cred.user);
    await hydrateFromFirestore(cred.user);
    setAuthReady(true);
    setStage('main');
  };

  const registerWithEmail = async (input: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    password: string;
  }) => {
    setAuthError(null);
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    setHasDemoSession(false);
    const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
    await updateProfile(cred.user, {
      displayName: truncateForBlueprint(input.fullName, 100),
    });
    const uid = cred.user.uid;
    const newProfile: StudentProfile = {
      uid,
      fullName: truncateForBlueprint(input.fullName, 100),
      email: truncateForBlueprint(input.email, 160),
      phoneNumber: input.phoneNumber?.trim(),
      institution: 'Partner University',
      courseOfStudy: 'General Studies',
      academicLevel: 'Undergraduate',
      photoUrl: DEFAULT_AVATAR,
      notificationsEnabled: true,
      isDemoUser: false,
    };
    await setDoc(doc(db, 'users', uid), {
      uid,
      fullName: newProfile.fullName,
      email: newProfile.email,
      institution: newProfile.institution,
      courseOfStudy: newProfile.courseOfStudy,
      academicLevel: newProfile.academicLevel,
      photoUrl: newProfile.photoUrl,
      notificationsEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setFirebaseUser(cred.user);
    setProfile(newProfile);
    setSavedScholarshipIds([]);
    setLearningProgress({});
    setAuthReady(true);
    setStage('main');
  };

  const resetPassword = async (email: string) => {
    setAuthError(null);
    await sendPasswordResetEmail(auth, email.trim());
  };

  const enterDemoMode = () => {
    setAuthError(null);
    window.localStorage.setItem(STORAGE_KEY_STAGE, '1');
    setHasDemoSession(true);
    setProfile((prev) => ({
      ...(prev.isDemoUser === false ? DEFAULT_DEMO_PROFILE : prev),
      isDemoUser: true,
    }));
    setStage('main');
    setActiveTab('home');
    setOverlay({ type: 'none' });
  };

  const logout = async () => {
    window.localStorage.removeItem(STORAGE_KEY_STAGE);
    window.localStorage.removeItem(STORAGE_KEY_PROFILE);
    window.localStorage.removeItem(STORAGE_KEY_SAVED);
    window.localStorage.removeItem(STORAGE_KEY_PROGRESS);
    setHasDemoSession(false);
    setAuthError(null);
    if (auth.currentUser || firebaseUser) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setProfile(DEFAULT_DEMO_PROFILE);
    setSavedScholarshipIds(['sch-aa-yari-zamfara']);
    setLearningProgress({ 'res-intro-cs': ['cs-1'] });
    setOverlay({ type: 'none' });
    setActiveTab('home');
    setStage('auth');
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
        authError,
        clearAuthError,
        refreshSession,
        user: firebaseUser,
        firebaseUser,
        profile,
        scholarships: DEMO_SCHOLARSHIPS,
        learningResources: DEMO_LEARNING_RESOURCES,
        announcements: DEMO_ANNOUNCEMENTS,
        savedScholarshipIds,
        learningProgress,
        notifications,
        darkMode,
        globalSearchQuery,
        setGlobalSearchQuery,
        learningFormatFilter,
        setLearningFormatFilter,
        toggleDarkMode,
        toggleSaveScholarship,
        toggleLessonComplete,
        markNotificationRead,
        markAllNotificationsRead,
        updateStudentProfile,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        enterDemoMode,
        logout,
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
