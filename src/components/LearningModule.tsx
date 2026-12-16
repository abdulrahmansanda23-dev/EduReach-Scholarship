import React, { useMemo, useState } from 'react';
import { Award, Bookmark, BookOpen, ChevronRight, FileText, PlayCircle, Search } from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  calculateOverallProgress,
  calculateResourceProgress,
  filterLearningResources,
} from '../utils/edureachLogic';

const FORMATS = ['All', 'Course', 'Reading', 'Video'];
const CATEGORIES = [
  'All',
  'Computer Science',
  'Scholarship Prep',
  'Academic Writing',
  'SDG & Leadership',
  'Mathematics',
];

export const LearningModule: React.FC = () => {
  const {
    learningResources,
    savedResourceIds,
    toggleSaveResource,
    learningProgress,
    learningFormatFilter,
    setLearningFormatFilter,
    setActiveTab,
    setOverlay,
  } = useEduReach();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);

  const overall = calculateOverallProgress(learningResources, learningProgress);

  const filtered = useMemo(() => {
    const base = filterLearningResources(learningResources, {
      query,
      category,
      format: learningFormatFilter,
    });
    if (!savedOnly) return base;
    return base.filter((res) => savedResourceIds.includes(res.id));
  }, [learningResources, query, category, learningFormatFilter, savedOnly, savedResourceIds]);

  const renderFormatIcon = (resFormat: string) => {
    if (resFormat === 'Video') return <PlayCircle className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />;
    if (resFormat === 'Reading') return <FileText className="w-4 h-4 text-emerald-600" aria-hidden="true" />;
    return <BookOpen className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
          Learning Resources
        </h1>
        <p className="text-sm text-[#7B8794] dark:text-slate-400">
          Access study materials, courses and more.
        </p>
      </div>

      {/* 2x2 Category Grid matching Figma Screen 10 (Courses, Videos, Materials, Scholarships) */}
      <section aria-label="Resource categories" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setLearningFormatFilter(learningFormatFilter === 'Course' ? 'All' : 'Course')}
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
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5">Structured modules</p>
        </button>

        <button
          type="button"
          onClick={() => setLearningFormatFilter(learningFormatFilter === 'Video' ? 'All' : 'Video')}
          className={`p-5 rounded-2xl border text-left transition-colors ${
            learningFormatFilter === 'Video'
              ? 'bg-[#3D52D5]/10 border-[#3D52D5]'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5]'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center mb-3">
            <PlayCircle className="w-5 h-5 text-[#3D52D5]" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">Videos</p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5">Recorded workshops</p>
        </button>

        <button
          type="button"
          onClick={() => setLearningFormatFilter(learningFormatFilter === 'Reading' ? 'All' : 'Reading')}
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
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5">Reading guides</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scholarships')}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] text-left transition-colors"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center mb-3">
            <Award className="w-5 h-5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#142B52] dark:text-white">Scholarships</p>
          <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5">Funding awards</p>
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
            Mark lessons complete inside any module to update your academic readiness score.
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

      {/* Search & Filters */}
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
              placeholder="Search courses, instructors, or topics..."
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Resource formats">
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
                {fmt === 'All' ? 'All Formats' : fmt}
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

      {/* Recommended for You / Filtered List */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[#142B52] dark:text-white">
          Recommended for You
        </h2>
        <span className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums">
          {filtered.length} resources
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <h3 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No learning materials match your filter
          </h3>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-4">
            Reset the filters to view all courses, reading materials, and video sessions.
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((res) => {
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
                      aria-label={isSaved ? `Remove ${res.title} from saved` : `Save ${res.title}`}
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
                    onClick={() => setOverlay({ type: 'learning-detail', resourceId: res.id })}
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
      )}
    </div>
  );
};
