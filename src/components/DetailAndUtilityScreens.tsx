import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCircle2,
  Circle,
  ExternalLink,
  Moon,
  Sun,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { AcademicLevel } from '../types/edureach';
import {
  calculateResourceProgress,
  formatDeadlineLabel,
  isScholarshipExpired,
  sanitizeHttpUrl,
  validateProfileUpdate,
} from '../utils/edureachLogic';

export const ScholarshipDetailScreen: React.FC<{ scholarshipId: string }> = ({
  scholarshipId,
}) => {
  const {
    scholarships,
    savedScholarshipIds,
    toggleSaveScholarship,
    setOverlay,
  } = useEduReach();

  const scholarship = scholarships.find((s) => s.id === scholarshipId);
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});

  if (!scholarship) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
        <p className="text-sm text-[#7B8794]">Scholarship not found.</p>
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#142B52] text-white text-sm font-medium"
        >
          Go Back
        </button>
      </div>
    );
  }

  const isSaved = savedScholarshipIds.includes(scholarship.id);
  const expired = isScholarshipExpired(scholarship.deadline);
  const safeOfficialUrl = sanitizeHttpUrl(scholarship.officialUrl);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={() => toggleSaveScholarship(scholarship)}
          className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
            isSaved
              ? 'bg-[#4A90E2]/10 border-[#4A90E2] text-[#142B52] dark:text-[#8EC5FF]'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#202B3C] dark:text-white'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#4A90E2] text-[#4A90E2]' : ''}`} />
          <span>{isSaved ? 'Saved' : 'Save Scholarship'}</span>
        </button>
      </div>

      <article className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#4A90E2] mb-2">
            {scholarship.category} · {scholarship.fundingType}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#142B52] dark:text-white mb-1">
            {scholarship.title}
          </h1>
          <p className="text-sm text-[#7B8794] dark:text-slate-400">
            Offered by {scholarship.provider}
          </p>
        </div>

        {expired && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
            Expired / Closed — The application deadline ({formatDeadlineLabel(scholarship.deadline)}) has passed.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Award Value</p>
            <p className="text-sm font-semibold text-[#142B52] dark:text-white tabular-nums mt-0.5">
              {scholarship.amount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Application Window</p>
            <p className={`text-sm font-semibold tabular-nums mt-0.5 ${expired ? 'text-red-600 dark:text-red-400' : 'text-[#142B52] dark:text-white'}`}>
              {scholarship.openingDate
                ? `${formatDeadlineLabel(scholarship.openingDate)} – ${formatDeadlineLabel(scholarship.deadline)}`
                : `Due ${formatDeadlineLabel(scholarship.deadline)}`}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Academic Level</p>
            <p className="text-sm font-semibold text-[#142B52] dark:text-white mt-0.5">
              {scholarship.academicLevel}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Location</p>
            <p className="text-sm font-semibold text-[#142B52] dark:text-white mt-0.5">
              {scholarship.country}
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-2">
            Overview
          </h2>
          <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed">
            {scholarship.summary}
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-3">
            Eligibility Requirements Checklist
          </h2>
          <div className="space-y-2.5">
            {scholarship.eligibility.map((criterion, idx) => {
              const checked = !!checkedCriteria[idx];
              return (
                <button
                  key={criterion}
                  type="button"
                  onClick={() =>
                    setCheckedCriteria((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="w-full min-h-[44px] p-3 rounded-xl bg-[#F5F7FA] dark:bg-slate-800/70 flex items-start gap-3 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {checked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#7B8794] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span className="text-sm text-[#202B3C] dark:text-slate-200 leading-relaxed">
                    {criterion}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {safeOfficialUrl && (
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <a
              href={safeOfficialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-6 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open Official Application Portal</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </article>
    </div>
  );
};

export const SavedScholarshipsScreen: React.FC = () => {
  const {
    scholarships,
    savedScholarshipIds,
    toggleSaveScholarship,
    setOverlay,
    setActiveTab,
  } = useEduReach();

  const savedItems = scholarships.filter((s) => savedScholarshipIds.includes(s.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Saved Scholarships
        </h1>
      </div>

      {savedItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Bookmark className="w-8 h-8 text-[#4A90E2] mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No saved scholarships yet
          </h2>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-5">
            Bookmark awards from the Scholarships tab to track their deadlines here.
          </p>
          <button
            type="button"
            onClick={() => {
              setOverlay({ type: 'none' });
              setActiveTab('scholarships');
            }}
            className="min-h-[44px] px-5 rounded-xl bg-[#142B52] text-white text-sm font-medium"
          >
            Browse Scholarships
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedItems.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-[#4A90E2] mb-1">
                  {item.category} · Due {formatDeadlineLabel(item.deadline)}
                </p>
                <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
                  {item.title}
                </h2>
                <p className="text-xs text-[#7B8794] dark:text-slate-400">
                  {item.provider} · {item.amount}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setOverlay({ type: 'scholarship-detail', scholarshipId: item.id })}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#142B52] text-white text-xs font-semibold"
                >
                  View Details
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaveScholarship(item)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#7B8794] hover:text-red-600"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const LearningDetailScreen: React.FC<{ resourceId: string }> = ({ resourceId }) => {
  const {
    learningResources,
    savedResourceIds,
    toggleSaveResource,
    learningProgress,
    toggleLessonComplete,
    setOverlay,
  } = useEduReach();

  const resource = learningResources.find((r) => r.id === resourceId);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    resource?.lessons[0]?.id ?? ''
  );

  if (!resource) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
        <p className="text-sm text-[#7B8794]">Learning module not found.</p>
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#142B52] text-white text-sm font-medium"
        >
          Go Back
        </button>
      </div>
    );
  }

  const completed = learningProgress[resource.id] ?? [];
  const pct = calculateResourceProgress(completed, resource.lessons.length);
  const isSaved = savedResourceIds.includes(resource.id);
  const safeResourceUrl = resource.resourceUrl ? sanitizeHttpUrl(resource.resourceUrl) : '';
  const activeLesson =
    resource.lessons.find((l) => l.id === selectedLessonId) ?? resource.lessons[0];
  const isLessonCompleted = activeLesson ? completed.includes(activeLesson.id) : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Learning</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#142B52] dark:text-white tabular-nums">
            {pct}% Completed ({completed.length}/{resource.lessons.length})
          </span>
          <button
            type="button"
            onClick={() => toggleSaveResource(resource)}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              isSaved
                ? 'bg-[#3D52D5]/10 border-[#3D52D5] text-[#142B52] dark:text-[#8EC5FF]'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#202B3C] dark:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Save Resource'}</span>
          </button>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6">
        <p className="text-xs font-medium text-[#4A90E2] mb-1">
          {resource.format} · {resource.category} · {resource.duration}
        </p>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white mb-1">
          {resource.title}
        </h1>
        <p className="text-xs text-[#7B8794] dark:text-slate-400 mb-4">
          Instructor: {resource.instructor}
        </p>
        <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed mb-4">
          {resource.description}
        </p>
        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#4A90E2] rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        {safeResourceUrl && (
          <div className="mt-4">
            <a
              href={safeResourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>Open Resource Material</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lesson List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <h2 className="text-sm font-semibold text-[#142B52] dark:text-white px-2 py-1">
            Module Lessons
          </h2>
          {resource.lessons.map((lesson, idx) => {
            const done = completed.includes(lesson.id);
            const active = activeLesson?.id === lesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedLessonId(lesson.id)}
                className={`w-full min-h-[54px] p-3 rounded-xl text-left flex items-start gap-3 transition-colors ${
                  active
                    ? 'bg-[#142B52] text-white'
                    : 'hover:bg-[#F5F7FA] dark:hover:bg-slate-800 text-[#202B3C] dark:text-slate-200'
                }`}
              >
                {done ? (
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      active ? 'text-[#8EC5FF]' : 'text-emerald-600'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      active ? 'text-white/70' : 'text-[#7B8794]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-snug">
                    {idx + 1}. {lesson.title}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 tabular-nums ${
                      active ? 'text-slate-200' : 'text-[#7B8794] dark:text-slate-400'
                    }`}
                  >
                    {lesson.type} · {lesson.duration}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Lesson Reader / Video Panel */}
        {activeLesson && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#4A90E2] mb-1">
                {activeLesson.type.charAt(0).toUpperCase() + activeLesson.type.slice(1)} · {activeLesson.duration}
              </p>
              <h2 className="text-xl font-bold text-[#142B52] dark:text-white mb-2">
                {activeLesson.title}
              </h2>
              <p className="text-sm font-medium text-[#7B8794] dark:text-slate-400 mb-5">
                {activeLesson.summary}
              </p>

              <div className="p-5 rounded-2xl bg-[#F5F7FA] dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700 text-sm text-[#202B3C] dark:text-slate-200 leading-relaxed">
                {activeLesson.content}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs text-[#7B8794] dark:text-slate-400">
                Status: {isLessonCompleted ? 'Completed' : 'In Progress'}
              </span>
              <button
                type="button"
                onClick={() => toggleLessonComplete(resource, activeLesson.id)}
                className={`min-h-[46px] px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  isLessonCompleted
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#142B52] hover:bg-[#1d3b6f] text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{isLessonCompleted ? 'Lesson Completed' : 'Mark Lesson Complete'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const NotificationsScreen: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, setOverlay } =
    useEduReach();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOverlay({ type: 'none' })}
            className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
            Notifications
          </h1>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#142B52] dark:text-white hover:border-[#4A90E2] self-start sm:self-auto"
        >
          Mark all as read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Bell className="w-8 h-8 text-[#4A90E2] mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No notifications yet
          </h2>
          <p className="text-sm text-[#7B8794] dark:text-slate-400">
            New scholarship alerts, application deadlines, and learning updates will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                notif.read ? 'opacity-75' : ''
              }`}
            >
              <div>
                <p className="text-xs font-medium text-[#4A90E2] mb-1">
                  {notif.category} · {notif.timeLabel} · {notif.read ? 'Read' : 'Unread'}
                </p>
                <h2 className="text-sm font-semibold text-[#142B52] dark:text-white mb-1">
                  {notif.title}
                </h2>
                <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed">
                  {notif.message}
                </p>
              </div>
              {!notif.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(notif.id)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#F5F7FA] dark:bg-slate-800 text-xs font-semibold text-[#142B52] dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 self-start sm:self-center"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const EditProfileScreen: React.FC = () => {
  const { profile, updateStudentProfile, setOverlay } = useEduReach();

  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber ?? '');
  const [institution, setInstitution] = useState(profile.institution);
  const [department, setDepartment] = useState(profile.department);
  const [courseOfStudy, setCourseOfStudy] = useState(profile.courseOfStudy);
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>(profile.academicLevel);
  const [stateOfOrigin, setStateOfOrigin] = useState(profile.stateOfOrigin);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    const validation = validateProfileUpdate({
      fullName,
      phoneNumber,
      institution,
      department,
      courseOfStudy,
      academicLevel,
      stateOfOrigin,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation as Record<string, string>);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await updateStudentProfile({
        fullName,
        phoneNumber,
        institution,
        department,
        courseOfStudy,
        academicLevel,
        stateOfOrigin,
      });
      setOverlay({ type: 'none' });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Edit Profile
        </h1>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4"
      >
        {saveError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
          >
            {saveError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-fullname" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Full Name
            </label>
            <input
              id="edit-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="edit-phone" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Phone Number
            </label>
            <input
              id="edit-phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+234 800 000 0000"
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.phoneNumber && <p className="mt-1 text-xs text-red-600">{errors.phoneNumber}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-institution" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Institution
            </label>
            <input
              id="edit-institution"
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.institution && <p className="mt-1 text-xs text-red-600">{errors.institution}</p>}
          </div>

          <div>
            <label htmlFor="edit-department" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Department
            </label>
            <input
              id="edit-department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.department && <p className="mt-1 text-xs text-red-600">{errors.department}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-course" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Course of Study
            </label>
            <input
              id="edit-course"
              type="text"
              value={courseOfStudy}
              onChange={(e) => setCourseOfStudy(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.courseOfStudy && (
              <p className="mt-1 text-xs text-red-600">{errors.courseOfStudy}</p>
            )}
          </div>

          <div>
            <label htmlFor="edit-state" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              State of Origin
            </label>
            <input
              id="edit-state"
              type="text"
              value={stateOfOrigin}
              onChange={(e) => setStateOfOrigin(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.stateOfOrigin && (
              <p className="mt-1 text-xs text-red-600">{errors.stateOfOrigin}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="edit-level" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
            Academic Level
          </label>
          <select
            id="edit-level"
            value={academicLevel}
            onChange={(e) => setAcademicLevel(e.target.value as AcademicLevel)}
            className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
          >
            <option value="High School">High School</option>
            <option value="Undergraduate">Undergraduate</option>
            <option value="Postgraduate">Postgraduate</option>
            <option value="Doctoral">Doctoral</option>
          </select>
        </div>

        <div className="pt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOverlay({ type: 'none' })}
            className="min-h-[46px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#202B3C] dark:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-6 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-sm font-semibold"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const SettingsScreen: React.FC = () => {
  const {
    darkMode,
    toggleDarkMode,
    profile,
    updateStudentProfile,
    deleteStudentAccount,
    setOverlay,
  } = useEduReach();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const toggleNotificationsPref = async () => {
    await updateStudentProfile({
      fullName: profile.fullName,
      phoneNumber: profile.phoneNumber,
      institution: profile.institution,
      department: profile.department,
      courseOfStudy: profile.courseOfStudy,
      academicLevel: profile.academicLevel,
      stateOfOrigin: profile.stateOfOrigin,
      notificationsEnabled: !profile.notificationsEnabled,
    });
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteStudentAccount();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account.');
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Settings
        </h1>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {darkMode ? (
              <Moon className="w-5 h-5 text-[#4A90E2]" aria-hidden="true" />
            ) : (
              <Sun className="w-5 h-5 text-[#4A90E2]" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold text-[#142B52] dark:text-white">
                Appearance Theme
              </p>
              <p className="text-xs text-[#7B8794] dark:text-slate-400">
                Currently using {darkMode ? 'Dark Mode' : 'Light Mode'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="min-h-[44px] px-4 rounded-xl bg-[#F5F7FA] dark:bg-slate-800 text-xs font-semibold text-[#142B52] dark:text-white"
          >
            Switch to {darkMode ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-[#4A90E2]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#142B52] dark:text-white">
                Scholarship Deadline Alerts
              </p>
              <p className="text-xs text-[#7B8794] dark:text-slate-400">
                Receive reminders prior to upcoming application deadlines
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.notificationsEnabled}
            onClick={toggleNotificationsPref}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors ${
              profile.notificationsEnabled
                ? 'bg-[#142B52] text-white'
                : 'bg-[#F5F7FA] dark:bg-slate-800 text-[#7B8794]'
            }`}
          >
            {profile.notificationsEnabled ? 'Enabled' : 'Paused'}
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm font-semibold text-[#142B52] dark:text-white mb-1">
            About EduReach
          </p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed">
            EduReach connects students with educational opportunities, verified scholarships, and guided learning modules in alignment with United Nations Sustainable Development Goal 4 (Quality Education).
          </p>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">
              Delete Account
            </p>
            <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed mt-0.5">
              Permanently remove your EduReach student account, saved scholarships, and learning progress.
            </p>
          </div>
          {deleteError && <p className="text-xs text-red-600">{deleteError}</p>}
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[42px] px-4 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              Delete My Account
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#142B52] dark:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const HelpSupportScreen: React.FC = () => {
  const { setOverlay } = useEduReach();

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Help & Support
        </h1>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5">
          <h2 className="text-sm font-semibold text-[#142B52] dark:text-white mb-1">
            How do I apply for scholarships?
          </h2>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed">
            Open any scholarship card, review the eligibility checklist, bookmark it to track its deadline, and click Open Official Application Portal to submit on the provider site.
          </p>
        </div>
        <div className="p-5">
          <h2 className="text-sm font-semibold text-[#142B52] dark:text-white mb-1">
            How is my learning progress saved?
          </h2>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed">
            When you sign in with your EduReach account, completed lessons, saved resources, and bookmarked scholarships sync securely to Supabase PostgreSQL.
          </p>
        </div>
      </div>
    </div>
  );
};

export const AboutEduReachScreen: React.FC = () => {
  const { setOverlay } = useEduReach();

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          About EduReach
        </h1>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-lg font-bold text-[#142B52] dark:text-white">
          EduReach · Learn · Access · Achieve
        </h2>
        <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed">
          Your Gateway to Quality Education. EduReach supports United Nations Sustainable Development Goal 4 by connecting students to scholarships, structured courses, and academic preparation guides.
        </p>
      </div>
    </div>
  );
};

