import React, { useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Building2,
  Camera,
  ChevronRight,
  Edit3,
  GraduationCap,
  HelpCircle,
  Info,
  Landmark,
  Layers,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  calculateOverallProgress,
  formatRoleLabel,
  formatStudentLevel,
  isAdminRole,
} from '../utils/edureachLogic';

export const ProfileModule: React.FC = () => {
  const {
    profile,
    savedScholarshipIds,
    applications,
    learningResources,
    learningProgress,
    setActiveTab,
    setOverlay,
    uploadProfileAvatar,
    logout,
  } = useEduReach();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);
  const [avatarErr, setAvatarErr] = useState<string | null>(null);

  const overall = calculateOverallProgress(learningResources, learningProgress);

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarErr(null);
    setAvatarMsg(null);
    if (!file.type.startsWith('image/')) {
      setAvatarErr('Please select an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setAvatarErr('Profile picture must be smaller than 3 MB.');
      return;
    }
    setAvatarBusy(true);
    try {
      await uploadProfileAvatar(file);
      setAvatarMsg('Profile picture updated.');
    } catch (err) {
      setAvatarErr(err instanceof Error ? err.message : 'Unable to upload profile picture.');
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          My Profile
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminRole(profile.role) && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="min-h-[44px] px-4 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </button>
          )}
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

      {/* Centered Identity Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center">
        <div className="relative mb-4">
          <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#3D52D5]/25 bg-slate-100">
            <img
              src={profile.photoUrl}
              alt={`${profile.fullName} profile picture`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarSelected}
            className="hidden"
            aria-label="Upload profile picture"
          />
          <button
            type="button"
            disabled={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Change profile picture"
            className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#3D52D5] hover:bg-[#3144ba] text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <h2 className="text-xl font-bold text-[#142B52] dark:text-white">
          {profile.fullName}
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5">
          <p className="text-xs font-medium text-[#7B8794] dark:text-slate-400">
            {formatRoleLabel(profile.role)} · {formatStudentLevel(profile.academicLevel)}
          </p>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
              profile.accountStatus === 'suspended'
                ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {profile.accountStatus === 'suspended' ? 'Suspended' : 'Active'}
          </span>
        </div>
        <p className="text-xs text-[#7B8794] dark:text-slate-400 flex items-center gap-1.5 mt-1.5">
          <Mail className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
          <span>{profile.email}</span>
        </p>
        {profile.phoneNumber && (
          <p className="text-xs text-[#7B8794] dark:text-slate-400 flex items-center gap-1.5 mt-1 tabular-nums">
            <Phone className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
            <span>{profile.phoneNumber}</span>
          </p>
        )}
        {profile.gender && (
          <p className="text-xs text-[#7B8794] dark:text-slate-400 flex items-center gap-1.5 mt-1">
            <UserIcon className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
            <span>{profile.gender}</span>
          </p>
        )}
        {avatarMsg && <p className="mt-2 text-xs text-emerald-600">{avatarMsg}</p>}
        {avatarErr && <p className="mt-2 text-xs text-red-600">{avatarErr}</p>}
      </section>

      {/* Academic Information Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
            <Landmark className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>Faculty</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.faculty || 'Not set'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1.5">
            <Layers className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>Department</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.department || 'Not set'}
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
            <span>Current Level</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {formatStudentLevel(profile.academicLevel)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1.5">
            <MapPin className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
            <span>State of Origin</span>
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            {profile.stateOfOrigin || 'Not set'}
          </p>
        </div>
      </section>

      {/* Profile Menu List */}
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
                {savedScholarshipIds.length} saved · {applications.length} applied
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
                {overall.completedLessons}{' '}
                {overall.completedLessons === 1 ? 'lesson' : 'lessons'} completed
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
