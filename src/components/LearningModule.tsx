import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Image as ImageIcon,
  PlayCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { LearningResource } from '../types/edureach';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  filterLearningResources,
  formatDeadlineLabel,
  getRecentlyAddedResources,
  LEARNING_CATEGORIES,
  sanitizeMediaUrl,
} from '../utils/edureachLogic';

const FORMATS = ['All', 'Video', 'Picture', 'Course', 'Reading'] as const;
const CATEGORIES = [
  'All',
  ...LEARNING_CATEGORIES,
  'Scholarship Prep',
  'Academic Writing',
  'SDG & Leadership',
];

const CATEGORY_FALLBACK_ILLUSTRATION: Record<string, string> = {
  'Computer Science': '/assets/illustrations/parts-of-computer.svg',
  Mathematics: '/assets/illustrations/mathematical-shapes.jpg',
  'English Language': '/assets/illustrations/english-grammar-chart.jpg',
  'Science and Technology': '/assets/illustrations/solar-system.svg',
  'Digital Skills': '/assets/illustrations/html-css-js.svg',
};

function getFallbackImage(category: string): string {
  return CATEGORY_FALLBACK_ILLUSTRATION[category] || '/assets/illustrations/internet-communication.svg';
}

export const LearningModule: React.FC = () => {
  const {
    learningResources,
    savedResourceIds,
    toggleSaveResource,
    learningProgress,
    learningFormatFilter,
    setLearningFormatFilter,
    setOverlay,
  } = useEduReach();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [showAllVideos, setShowAllVideos] = useState(false);
  const [showAllPictures, setShowAllPictures] = useState(false);
  const [showAllRecent, setShowAllRecent] = useState(false);

  const publishedResources = useMemo(
    () =>
      learningResources.filter(
        (r) => !r.publicationStatus || r.publicationStatus === 'published'
      ),
    [learningResources]
  );

  const overall = calculateOverallProgress(publishedResources, learningProgress);

  const filtered = useMemo(() => {
    const base = filterLearningResources(publishedResources, {
      query,
      category,
      format: learningFormatFilter,
    });
    if (!savedOnly) return base;
    return base.filter((res) => savedResourceIds.includes(res.id));
  }, [publishedResources, query, category, learningFormatFilter, savedOnly, savedResourceIds]);

  const videoCount = publishedResources.filter((r) => r.format === 'Video').length;
  const pictureCount = publishedResources.filter((r) => r.format === 'Picture').length;
  const courseCount = publishedResources.filter((r) => r.format === 'Course').length;
  const readingCount = publishedResources.filter((r) => r.format === 'Reading').length;

  const videoResults = useMemo(
    () => filtered.filter((r) => r.format === 'Video'),
    [filtered]
  );
  const pictureResults = useMemo(
    () => filtered.filter((r) => r.format === 'Picture'),
    [filtered]
  );
  const courseAndReadingResults = useMemo(
    () => filtered.filter((r) => r.format === 'Course' || r.format === 'Reading'),
    [filtered]
  );

  const recentlyAdded = useMemo(
    () => getRecentlyAddedResources(publishedResources, showAllRecent ? 12 : 4),
    [publishedResources, showAllRecent]
  );

  const hasNarrowFilter =
    Boolean(query.trim()) ||
    category !== 'All' ||
    learningFormatFilter !== 'All' ||
    savedOnly;

  const visibleVideos =
    showAllVideos || hasNarrowFilter ? videoResults : videoResults.slice(0, 6);
  const visiblePictures =
    showAllPictures || hasNarrowFilter ? pictureResults : pictureResults.slice(0, 6);

  const openResource = (res: LearningResource) => {
    if (res.format === 'Picture') {
      setOverlay({ type: 'image-viewer', resourceId: res.id });
    } else {
      setOverlay({ type: 'learning-detail', resourceId: res.id });
    }
  };

  const renderFormatIcon = (resFormat: string) => {
    if (resFormat === 'Video') {
      return <PlayCircle className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />;
    }
    if (resFormat === 'Picture') {
      return <ImageIcon className="w-4 h-4 text-sky-600" aria-hidden="true" />;
    }
    if (resFormat === 'Reading') {
      return <FileText className="w-4 h-4 text-emerald-600" aria-hidden="true" />;
    }
    return <BookOpen className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Learning Library
        </h1>
        <p className="text-sm text-[#7B8794] dark:text-slate-400">
          Watch educational video lessons, study visual illustrations, and track your learning progress.
        </p>
      </div>

      {/* 4 Quick Format Cards (Courses, Videos, Pictures, Reading Materials) */}
      <section aria-label="Resource formats" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() =>
            setLearningFormatFilter(learningFormatFilter === 'Video' ? 'All' : 'Video')
          }
          className={`p-5 rounded-2xl border text-left transition-colors ${
            learningFormatFilter === 'Video'
              ? 'bg-[#3D52D5]/10 border-[#3D52D5]'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5]'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center mb-3">
            <PlayCircle className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">Video Lessons</p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5 tabular-nums">
            {videoCount} {videoCount === 1 ? 'lesson' : 'lessons'}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setLearningFormatFilter(learningFormatFilter === 'Picture' ? 'All' : 'Picture')
          }
          className={`p-5 rounded-2xl border text-left transition-colors ${
            learningFormatFilter === 'Picture'
              ? 'bg-[#3D52D5]/10 border-[#3D52D5]'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5]'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center mb-3">
            <ImageIcon className="w-5 h-5 text-sky-600" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">
            Visual Illustrations
          </p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5 tabular-nums">
            {pictureCount} {pictureCount === 1 ? 'diagram' : 'diagrams'}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setLearningFormatFilter(learningFormatFilter === 'Course' ? 'All' : 'Course')
          }
          className={`p-5 rounded-2xl border text-left transition-colors ${
            learningFormatFilter === 'Course'
              ? 'bg-[#3D52D5]/10 border-[#3D52D5]'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5]'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center mb-3">
            <BookOpen className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">Courses</p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5 tabular-nums">
            {courseCount} {courseCount === 1 ? 'module' : 'modules'}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setLearningFormatFilter(learningFormatFilter === 'Reading' ? 'All' : 'Reading')
          }
          className={`p-5 rounded-2xl border text-left transition-colors ${
            learningFormatFilter === 'Reading'
              ? 'bg-[#3D52D5]/10 border-[#3D52D5]'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5]'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center mb-3">
            <FileText className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">Materials</p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5 tabular-nums">
            {readingCount} {readingCount === 1 ? 'study guide' : 'study guides'}
          </p>
        </button>
      </section>

      {/* Overall Progress Summary */}
      <section className="bg-gradient-to-r from-[#142B52] to-[#3D52D5] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#BFD7FF] mb-1">
            Your Learning Progress
          </p>
          <h2 className="text-xl font-bold tabular-nums mb-1">
            {overall.completedLessons} of {overall.totalLessons} lessons completed
          </h2>
          <p className="text-xs text-slate-200">
            Watch videos, study diagrams, and mark lessons complete to build your readiness score.
          </p>
        </div>

        <div className="w-full sm:w-56 shrink-0">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5 tabular-nums">
            <span>Overall Completion</span>
            <span>{overall.overallPercent}%</span>
          </div>
          <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all"
              style={{ width: `${overall.overallPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Search, Subject Categories & Format Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search
              className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="learning-search" className="sr-only">
              Search learning resources
            </label>
            <input
              id="learning-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search videos, diagrams, subjects, or instructors..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            />
          </div>

          <div>
            <label htmlFor="learning-category" className="sr-only">
              Learning Category
            </label>
            <select
              id="learning-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Core 5 Subject Category Quick Filter Row */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Subject categories">
          {(['All', ...LEARNING_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#142B52] text-white'
                  : 'bg-[#F5F7FA] dark:bg-slate-800 text-[#7B8794] dark:text-slate-300 hover:text-[#142B52] dark:hover:text-white'
              }`}
            >
              {cat === 'All' ? 'All Subjects' : cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Resource formats filter">
            {FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setLearningFormatFilter(fmt)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  learningFormatFilter === fmt
                    ? 'bg-[#3D52D5] text-white'
                    : 'bg-[#F5F7FA] dark:bg-slate-800 text-[#7B8794] dark:text-slate-300 hover:text-[#142B52] dark:hover:text-white'
                }`}
              >
                {fmt === 'All'
                  ? 'All Media'
                  : fmt === 'Picture'
                  ? 'Pictures'
                  : `${fmt}s`}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              savedOnly
                ? 'bg-[#3D52D5] border-[#3D52D5] text-white'
                : 'bg-[#F5F7FA] dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-[#7B8794] dark:text-slate-300 hover:text-[#142B52] dark:hover:text-white'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${savedOnly ? 'fill-white' : ''}`} aria-hidden="true" />
            <span>Saved Only ({savedResourceIds.length})</span>
          </button>
        </div>
      </div>

      {/* Recently Added Resources */}
      {!hasNarrowFilter && recentlyAdded.length > 0 && (
        <section aria-labelledby="recently-added-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="recently-added-heading"
              className="text-lg font-semibold text-[#142B52] dark:text-white flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
              <span>Recently Added Resources</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowAllRecent((v) => !v)}
              className="text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline min-h-[36px] px-2"
            >
              {showAllRecent ? 'Show Fewer' : 'View All'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentlyAdded.map((item) => {
              const safeThumb =
                sanitizeMediaUrl(item.thumbnailUrl ?? '') || getFallbackImage(item.category);
              return (
                <button
                  key={`recent-${item.id}`}
                  type="button"
                  onClick={() => openResource(item)}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] rounded-2xl overflow-hidden text-left transition-colors flex flex-col"
                >
                  <div
                    className={`relative h-28 overflow-hidden ${
                      item.format === 'Picture'
                        ? 'bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800'
                        : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    <img
                      src={safeThumb}
                      alt={item.title}
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied) return;
                        e.currentTarget.dataset.fallbackApplied = '1';
                        const fallback = getFallbackImage(item.category);
                        if (e.currentTarget.getAttribute('src') !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                      className={`w-full h-full ${
                        item.format === 'Picture' ? 'object-contain bg-white' : 'object-cover'
                      }`}
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#142B52]/85 text-white text-[10px] font-semibold">
                      {item.format}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-1.5">
                    <div>
                      <p className="text-[11px] font-medium text-[#3D52D5] dark:text-[#8EC5FF] truncate">
                        {item.category}
                      </p>
                      <h3 className="text-xs font-semibold text-[#142B52] dark:text-white line-clamp-2 leading-snug mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-[11px] text-[#7B8794] dark:text-slate-400 tabular-nums">
                      {item.dateUploaded ? formatDeadlineLabel(item.dateUploaded) : item.duration}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty Search Result State */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <h3 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No learning materials match your filter
          </h3>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-4">
            Reset filters to browse all educational videos, visual diagrams, courses, and study guides.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setLearningFormatFilter('All');
              setSavedOnly(false);
            }}
            className="min-h-[44px] px-5 rounded-xl bg-[#3D52D5] text-white text-sm font-medium"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Video Lessons Grid */}
          {videoResults.length > 0 && (
            <section aria-labelledby="video-library-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2
                    id="video-library-heading"
                    className="text-lg font-semibold text-[#142B52] dark:text-white"
                  >
                    Educational Video Lessons
                  </h2>
                  <p className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                    Showing {visibleVideos.length} of {videoResults.length} verified videos
                  </p>
                </div>
                {videoResults.length > 6 && !hasNarrowFilter && (
                  <button
                    type="button"
                    onClick={() => setShowAllVideos((v) => !v)}
                    className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:border-[#3D52D5]"
                  >
                    {showAllVideos ? 'Show Fewer' : `View All (${videoResults.length})`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleVideos.map((vid) => {
                  const isSaved = savedResourceIds.includes(vid.id);
                  const completed = learningProgress[vid.id] ?? [];
                  const pct = calculateResourceProgress(completed, vid.lessons.length);
                  const safeThumb =
                    sanitizeMediaUrl(vid.thumbnailUrl ?? '') || getFallbackImage(vid.category);
                  const unavailable = vid.isAvailable === false;

                  return (
                    <article
                      key={vid.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openResource(vid)}
                          className="group relative w-full aspect-video bg-slate-900 overflow-hidden block text-left"
                        >
                          <img
                            src={safeThumb}
                            alt={`${vid.title} video thumbnail`}
                            loading="lazy"
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallbackApplied) return;
                              e.currentTarget.dataset.fallbackApplied = '1';
                              const fallback = getFallbackImage(vid.category);
                              if (e.currentTarget.getAttribute('src') !== fallback) {
                                e.currentTarget.src = fallback;
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent flex items-center justify-center">
                            <div className="w-11 h-11 rounded-full bg-white/95 text-[#142B52] flex items-center justify-center shadow-md group-hover:bg-[#3D52D5] group-hover:text-white transition-colors">
                              <PlayCircle className="w-6 h-6" aria-hidden="true" />
                            </div>
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-semibold tabular-nums inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {vid.duration}
                          </span>
                          {unavailable && (
                            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-semibold">
                              Unavailable
                            </span>
                          )}
                        </button>

                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <p className="text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF]">
                              {vid.category}
                              {vid.subject ? ` · ${vid.subject}` : ''}
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleSaveResource(vid)}
                              aria-label={
                                isSaved ? `Remove ${vid.title} from saved` : `Save ${vid.title}`
                              }
                              className="min-w-[32px] min-h-[32px] -mt-1 -mr-1 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Bookmark
                                className={`w-4 h-4 ${
                                  isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : 'text-[#7B8794]'
                                }`}
                              />
                            </button>
                          </div>

                          <h3 className="text-sm font-bold text-[#142B52] dark:text-white leading-snug mb-1.5">
                            {vid.title}
                          </h3>
                          <p className="text-xs text-[#7B8794] dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {vid.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="text-[11px] text-[#7B8794] dark:text-slate-400 min-w-0">
                          <p className="truncate font-medium text-[#202B3C] dark:text-slate-300">
                            {vid.instructor}
                          </p>
                          <p className="tabular-nums">
                            {pct > 0 ? `${pct}% complete` : vid.dateUploaded ? formatDeadlineLabel(vid.dateUploaded) : vid.levelLabel}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openResource(vid)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                        >
                          <span>{unavailable ? 'Details' : 'Watch Video'}</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Educational Picture Gallery */}
          {pictureResults.length > 0 && (
            <section aria-labelledby="picture-gallery-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2
                    id="picture-gallery-heading"
                    className="text-lg font-semibold text-[#142B52] dark:text-white"
                  >
                    Educational Picture Gallery
                  </h2>
                  <p className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                    Showing {visiblePictures.length} of {pictureResults.length} labeled study diagrams
                  </p>
                </div>
                {pictureResults.length > 6 && !hasNarrowFilter && (
                  <button
                    type="button"
                    onClick={() => setShowAllPictures((v) => !v)}
                    className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:border-[#3D52D5]"
                  >
                    {showAllPictures ? 'Show Fewer' : `View All (${pictureResults.length})`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visiblePictures.map((pic) => {
                  const isSaved = savedResourceIds.includes(pic.id);
                  const safeImg =
                    sanitizeMediaUrl(pic.resourceUrl ?? pic.thumbnailUrl ?? '') ||
                    getFallbackImage(pic.category);

                  return (
                    <article
                      key={pic.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openResource(pic)}
                          className="w-full aspect-[16/10] bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 overflow-hidden block"
                        >
                          <img
                            src={safeImg}
                            alt={pic.title}
                            loading="lazy"
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallbackApplied) return;
                              e.currentTarget.dataset.fallbackApplied = '1';
                              const fallback = getFallbackImage(pic.category);
                              if (e.currentTarget.getAttribute('src') !== fallback) {
                                e.currentTarget.src = fallback;
                              }
                            }}
                            className="w-full h-full object-contain bg-white hover:scale-[1.02] transition-transform duration-300"
                          />
                        </button>

                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                              {pic.category}
                              {pic.subject ? ` · ${pic.subject}` : ''}
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleSaveResource(pic)}
                              aria-label={
                                isSaved ? `Remove ${pic.title} from saved` : `Save ${pic.title}`
                              }
                              className="min-w-[32px] min-h-[32px] -mt-1 -mr-1 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Bookmark
                                className={`w-4 h-4 ${
                                  isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : 'text-[#7B8794]'
                                }`}
                              />
                            </button>
                          </div>

                          <h3 className="text-sm font-bold text-[#142B52] dark:text-white leading-snug mb-1.5">
                            {pic.title}
                          </h3>
                          <p className="text-xs text-[#7B8794] dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {pic.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#7B8794] dark:text-slate-400 tabular-nums">
                          {pic.dateUploaded
                            ? `Added ${formatDeadlineLabel(pic.dateUploaded)}`
                            : 'Study Illustration'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openResource(pic)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                        >
                          <span>View Diagram</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recommended Courses & Reading Materials */}
          {courseAndReadingResults.length > 0 && (
            <section aria-labelledby="recommended-courses-heading" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2
                  id="recommended-courses-heading"
                  className="text-lg font-semibold text-[#142B52] dark:text-white"
                >
                  Recommended Courses &amp; Reading Guides
                </h2>
                <span className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
                  {courseAndReadingResults.length}{' '}
                  {courseAndReadingResults.length === 1 ? 'module' : 'modules'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courseAndReadingResults.map((res) => {
                  const completed = learningProgress[res.id] ?? [];
                  const pct = calculateResourceProgress(completed, res.lessons.length);
                  const isSaved = savedResourceIds.includes(res.id);
                  return (
                    <article
                      key={res.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                            {renderFormatIcon(res.format)}
                            <span>
                              {res.format} · {res.levelLabel} · {res.duration}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSaveResource(res)}
                            aria-label={
                              isSaved ? `Remove ${res.title} from saved` : `Save ${res.title}`
                            }
                            className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Bookmark
                              className={`w-4 h-4 ${
                                isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : 'text-[#7B8794]'
                              }`}
                            />
                          </button>
                        </div>
                        <h3 className="text-base font-semibold text-[#142B52] dark:text-white leading-snug mb-1">
                          {res.title}
                        </h3>
                        <p className="text-xs text-[#7B8794] dark:text-slate-400 mb-3">
                          {res.instructor} · {res.lessons.length} Lessons
                        </p>
                        <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed">
                          {res.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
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

                        <button
                          type="button"
                          onClick={() => openResource(res)}
                          className="w-full min-h-[44px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <span>{pct > 0 ? 'Continue Learning' : 'Start Module'}</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
