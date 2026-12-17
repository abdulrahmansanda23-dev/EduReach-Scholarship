import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Megaphone,
  PlayCircle,
  Search,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  formatDeadlineLabel,
  isScholarshipExpired,
  sanitizeMediaUrl,
} from '../utils/edureachLogic';
import { EduReachCrest } from './SplashAndOnboarding';

export const HomeDashboard: React.FC = () => {
  const {
    profile,
    scholarships,
    learningResources,
    announcements,
    notifications,
    savedScholarshipIds,
    learningProgress,
    setActiveTab,
    setOverlay,
    setGlobalSearchQuery,
    setLearningFormatFilter,
    toggleSaveScholarship,
  } = useEduReach();

  const [searchInput, setSearchInput] = useState('');
  const firstName = profile.fullName.split(' ')[0] || 'Student';
  const publishedScholarships = scholarships.filter(
    (s) => !s.publicationStatus || s.publicationStatus === 'published'
  );
  const publishedResources = learningResources.filter(
    (r) => !r.publicationStatus || r.publicationStatus === 'published'
  );
  const flaggedFeatured = publishedScholarships.filter((s) => s.featured);
  const featuredScholarships = (
    flaggedFeatured.length > 0 ? flaggedFeatured : publishedScholarships
  ).slice(0, 3);
  const savedScholarshipsList = publishedScholarships
    .filter((s) => savedScholarshipIds.includes(s.id))
    .slice(0, 3);
  const recentNotifications = notifications.slice(0, 3);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const recommendedResources = publishedResources.slice(0, 3);
  const progressStats = calculateOverallProgress(publishedResources, learningProgress);

  const handleDashboardSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalSearchQuery(searchInput.trim());
    setActiveTab('scholarships');
  };

  const openLearningWithFormat = (format: string) => {
    setLearningFormatFilter(format);
    setActiveTab('learning');
  };

  return (
    <div className="space-y-8">
      {/* Greeting & Search Row matching Figma 08 · Home */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-label="Open student profile"
            className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#3D52D5]/25 bg-slate-100 shrink-0"
          >
            <img
              src={profile.photoUrl}
              alt={`${profile.fullName} avatar`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#142B52] dark:text-white tracking-tight">
              Hello, {firstName}!
            </h1>
            <p className="text-xs sm:text-sm text-[#7B8794] dark:text-slate-400 mt-0.5">
              Welcome to EduReach. Your learning journey starts here.
            </p>
          </div>
        </div>

        <form onSubmit={handleDashboardSearch} className="w-full lg:max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="home-search" className="sr-only">
              Search Scholarships, Courses
            </label>
            <input
              id="home-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Scholarships, Courses..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] px-5 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>
      </section>

      {/* Featured Banner matching Figma "Unlock Your Educational Future" */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#142B52] via-[#263E91] to-[#3D52D5] text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-white/10 items-center justify-center shrink-0">
              <EduReachCrest className="w-16 h-14" />
            </div>
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#BFD7FF] mb-1">
                SDG 4 · Quality Education Initiative
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug mb-1">
                Unlock Your Educational Future
              </h2>
              <p className="text-sm text-slate-200">
                Browse {publishedScholarships.length} scholarship opportunities and track your progress ({progressStats.overallPercent}% overall) across {publishedResources.length} modules.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Explore scholarships"
            onClick={() => setActiveTab('scholarships')}
            className="min-h-[48px] px-5 rounded-full bg-white text-[#142B52] hover:bg-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors self-start sm:self-center whitespace-nowrap shrink-0"
          >
            <span>Explore</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Feature Scholarships matching Figma */}
      <section aria-labelledby="featured-scholarships-heading">
        <div className="flex items-center justify-between mb-4">
          <h2 id="featured-scholarships-heading" className="text-lg font-semibold text-[#142B52] dark:text-white">
            Feature Scholarships
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('scholarships')}
            className="text-sm font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:underline min-h-[44px] px-2 inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>See All</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {featuredScholarships.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 text-center text-sm text-[#7B8794] dark:text-slate-400">
            No published scholarships are available yet. Check back soon or explore the Scholarships tab.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {featuredScholarships.map((item) => {
              const isSaved = savedScholarshipIds.includes(item.id);
              const expired = isScholarshipExpired(item.deadline);
              const secondaryTag =
                item.category === item.academicLevel ? item.fundingType : item.academicLevel;
              return (
                <article
                  key={item.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full bg-[#3D52D5]/10 text-[#3D52D5] dark:text-[#8EC5FF] font-bold text-sm flex items-center justify-center shrink-0">
                          {item.initials}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                            {item.category} · {secondaryTag}
                          </p>
                          <p className="text-xs text-[#7B8794] dark:text-slate-400">
                            {item.provider}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSaveScholarship(item)}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Bookmark
                          className={`w-5 h-5 ${
                            isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : 'text-[#7B8794]'
                          }`}
                        />
                      </button>
                    </div>
                    <h3 className="text-base font-semibold text-[#142B52] dark:text-white leading-snug mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#7B8794] dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                      <span className="font-semibold text-[#202B3C] dark:text-slate-200 block">
                        {item.amount}
                      </span>
                      <span className={expired ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                        {expired ? `Closed · ${formatDeadlineLabel(item.deadline)}` : `Due ${formatDeadlineLabel(item.deadline)}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOverlay({ type: 'scholarship-detail', scholarshipId: item.id })}
                      className="min-h-[40px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <span>{expired ? 'View Archive' : 'Apply Now'}</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Learning Resources Shortcut Row matching Figma ("Courses", "Videos", "Materials") */}
      <section aria-labelledby="learning-shortcuts-heading">
        <div className="flex items-center justify-between mb-3">
          <h2 id="learning-shortcuts-heading" className="text-lg font-semibold text-[#142B52] dark:text-white">
            Learning Resources
          </h2>
          <button
            type="button"
            onClick={() => openLearningWithFormat('All')}
            className="text-sm font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:underline min-h-[44px] px-2 inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>See All</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <button
            type="button"
            aria-label="Browse Courses"
            onClick={() => openLearningWithFormat('Course')}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] flex flex-col items-center text-center gap-2 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">Courses</span>
          </button>

          <button
            type="button"
            aria-label="Browse Videos"
            onClick={() => openLearningWithFormat('Video')}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] flex flex-col items-center text-center gap-2 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center">
              <PlayCircle className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">Videos</span>
          </button>

          <button
            type="button"
            aria-label="Browse Visual Pictures"
            onClick={() => openLearningWithFormat('Picture')}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] flex flex-col items-center text-center gap-2 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-sky-600" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">Pictures</span>
          </button>

          <button
            type="button"
            aria-label="Browse Reading Materials"
            onClick={() => openLearningWithFormat('Reading')}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] flex flex-col items-center text-center gap-2 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
              <FileText className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-[#142B52] dark:text-white">Materials</span>
          </button>
        </div>

        {/* Recommended Modules + Announcements, Saved Awards & Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {recommendedResources.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 text-center text-sm text-[#7B8794] dark:text-slate-400">
                No learning resources are published yet. New courses and study materials will appear here automatically.
              </div>
            ) : (
              recommendedResources.map((res) => {
                const completed = learningProgress[res.id] ?? [];
                const pct = calculateResourceProgress(completed, res.lessons.length);
                const thumb = sanitizeMediaUrl(res.thumbnailUrl ?? '');
                return (
                  <article
                    key={res.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt={res.title}
                        className="w-full sm:w-24 h-32 sm:h-20 rounded-xl object-cover bg-[#F5F7FA] dark:bg-slate-800 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF] mb-1">
                        {res.format} · {res.levelLabel} · {res.duration}
                      </p>
                      <h3 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
                        {res.title}
                      </h3>
                      <p className="text-xs text-[#7B8794] dark:text-slate-400 mb-3">
                        {res.instructor} · {res.lessons.length} lessons
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#3D52D5] rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-[#142B52] dark:text-slate-200 tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setOverlay(
                          res.format === 'Picture'
                            ? { type: 'image-viewer', resourceId: res.id }
                            : { type: 'learning-detail', resourceId: res.id }
                        )
                      }
                      className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#3D52D5] text-sm font-medium text-[#142B52] dark:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      {res.format === 'Video'
                        ? 'Watch Video'
                        : res.format === 'Picture'
                        ? 'View Diagram'
                        : 'Open Module'}
                    </button>
                  </article>
                );
              })
            )}
          </div>

          <div className="space-y-4 self-start">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
              {announcements.length === 0 ? (
                <div className="p-5 text-xs text-[#7B8794] dark:text-slate-400">
                  No recent platform announcements.
                </div>
              ) : (
                announcements.slice(0, 3).map((ann) => (
                  <div key={ann.id} className="p-5">
                    <div className="flex items-center gap-2 text-xs text-[#7B8794] dark:text-slate-400 mb-1.5">
                      <Megaphone className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
                      <span>{ann.publishedAt}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#142B52] dark:text-white mb-1">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-[#7B8794] dark:text-slate-400 leading-relaxed mb-3">
                      {ann.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab(ann.actionTab)}
                      className="text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline min-h-[36px] inline-flex items-center gap-1"
                    >
                      <span>Go to {ann.actionTab === 'scholarships' ? 'Scholarships' : 'Learning'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
                  <span>Saved Scholarships ({savedScholarshipIds.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setOverlay({ type: 'saved-scholarships' })}
                  className="text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                >
                  View All
                </button>
              </div>
              {savedScholarshipsList.length === 0 ? (
                <p className="text-xs text-[#7B8794] dark:text-slate-400">
                  Bookmark any scholarship to track deadlines here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {savedScholarshipsList.map((sch) => (
                    <li key={sch.id}>
                      <button
                        type="button"
                        onClick={() => setOverlay({ type: 'scholarship-detail', scholarshipId: sch.id })}
                        className="w-full text-left text-xs p-2 rounded-xl hover:bg-[#F5F7FA] dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[#142B52] dark:text-white truncate">
                          {sch.title}
                        </span>
                        <span className="text-[11px] text-[#7B8794] shrink-0 tabular-nums">
                          {formatDeadlineLabel(sch.deadline)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
                  <span>Notifications ({unreadNotificationsCount} unread)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setOverlay({ type: 'notifications' })}
                  className="text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                >
                  Open
                </button>
              </div>
              {recentNotifications.length === 0 ? (
                <p className="text-xs text-[#7B8794] dark:text-slate-400">
                  You are all caught up on alerts.
                </p>
              ) : (
                <ul className="space-y-2">
                  {recentNotifications.map((n) => (
                    <li
                      key={n.id}
                      className="text-xs p-2 rounded-xl bg-[#F5F7FA] dark:bg-slate-800/70"
                    >
                      <p className="font-medium text-[#142B52] dark:text-white truncate">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-[#7B8794] dark:text-slate-400 line-clamp-1">
                        {n.message}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
