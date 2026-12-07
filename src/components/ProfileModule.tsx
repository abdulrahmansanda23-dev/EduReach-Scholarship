import React from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Building2,
  ChevronRight,
  Edit3,
  GraduationCap,
  HelpCircle,
  Info,
  LogOut,
  Mail,
  Settings,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { calculateOverallProgress } from '../utils/edureachLogic';

export const ProfileModule: React.FC = () => {
  const {
    profile,
    savedScholarshipIds,
    learningResources,
    learningProgress,
    setActiveTab,
    setOverlay,
    logout,
  } = useEduReach();

  const overall = calculateOverallProgress(learningResources, learningProgress);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          My Profile
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOverlay({ type: 'edit-profile' })}
            className="min-h-[44px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            aria-label="Open Settings"
            onClick={() => setOverlay({ type: 'settings' })}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#142B52] dark:text-white hover:border-[#3D52D5]"
          >
            <Settings className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Centered Identity Card matching Figma Screen 11 */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#3D52D5]/25 bg-slate-100 mb-4">
          <img
            src={profile.photoUrl}
            alt={`${profile.fullName} profile picture`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <h2 className="text-xl font-bold text-[#142B52] dark:text-white">
          {profile.fullName}
        </h2>
        <p className="text-xs font-medium text-[#7B8794] dark:text-slate-400 mt-1">
          Student · {profile.academicLevel}
        </p>
        <p className="text-xs text-[#7B8794] dark:text-slate-400 flex items-center gap-1.5 mt-1.5">
          <Mail className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
          <span>{profile.email}</span>
        </p>
      </section>

      {/* Academic Information Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1.5">
            <Building2 className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>Institution</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.institution || 'Not set'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1.5">
            <BookOpen className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>Course of Study</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.courseOfStudy || 'Not set'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1.5">
            <GraduationCap className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>Academic Level</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.academicLevel}
          </p>
        </div>
      </section>

      {/* Figma Profile Menu List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'saved-scholarships' })}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <Bookmark className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-[#142B52] dark:text-white">
                My Applications
              </span>
              <span className="block text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                {savedScholarshipIds.length} saved scholarships
              </span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOverlay({ type: 'none' });
            setActiveTab('learning');
          }}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-[#142B52] dark:text-white">
                My Resources
              </span>
              <span className="block text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                {overall.completedLessons} lessons completed
              </span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOverlay({ type: 'notifications' })}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">
              Notification
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOverlay({ type: 'settings' })}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <Settings className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">
              Settings
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOverlay({ type: 'help-support' })}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">
              Help & Support
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOverlay({ type: 'about-edureach' })}
          className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-3">
            <Info className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">
              About EduReach
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#7B8794]" aria-hidden="true" />
        </button>

        <div className="p-5">
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[46px] px-4 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </section>
    </div>
  );
};
