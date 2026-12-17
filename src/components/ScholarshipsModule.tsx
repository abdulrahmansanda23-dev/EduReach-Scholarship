import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  BookOpen,
  Calendar,
  ChevronRight,
  Globe,
  GraduationCap,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  DeadlineWindow,
  extractScholarshipMinGpa,
  filterScholarships,
  formatDeadlineLabel,
  getScholarshipMajors,
  isScholarshipExpired,
  sortScholarshipsByDeadline,
} from '../utils/edureachLogic';

const CATEGORIES = ['All', 'Undergraduate', 'STEM', 'Leadership', 'Research'];
const LEVELS = ['All', 'High School', 'Undergraduate', 'Postgraduate', 'Doctoral'];
const FUNDING_TYPES = [
  'All',
  'Full Tuition + Stipend',
  'Tuition Waiver',
  'Research Grant',
  'Partial Funding',
];
const MAJORS = [
  'All Majors',
  'Computer Science',
  'Engineering',
  'Medicine',
  'Education',
  'Mathematics',
  'Leadership & Policy',
  'Public Health',
  'Renewable Energy',
];

export const ScholarshipsModule: React.FC = () => {
  const {
    profile,
    scholarships,
    savedScholarshipIds,
    globalSearchQuery,
    setGlobalSearchQuery,
    toggleSaveScholarship,
    setOverlay,
  } = useEduReach();

  const [category, setCategory] = useState('All');
  const [academicLevel, setAcademicLevel] = useState('All');
  const [fundingType, setFundingType] = useState('All');
  const [gpaInput, setGpaInput] = useState('');
  const [major, setMajor] = useState('All Majors');
  const [deadlineWindow, setDeadlineWindow] = useState<DeadlineWindow>('all');
  const [deadlineBefore, setDeadlineBefore] = useState('');
  const [eligibilityQuery, setEligibilityQuery] = useState('');
  const [sortByDeadline, setSortByDeadline] = useState(true);

  const parsedGpa = useMemo(() => {
    const trimmed = gpaInput.trim();
    if (!trimmed) return null;
    const val = Number(trimmed);
    if (Number.isNaN(val) || val < 0 || val > 5) return null;
    return val;
  }, [gpaInput]);

  const filtered = useMemo(() => {
    const base = filterScholarships(scholarships, {
      query: globalSearchQuery,
      category,
      academicLevel,
      fundingType,
      eligibilityQuery,
      studentGpa: parsedGpa,
      major,
      deadlineWindow,
      deadlineBefore,
      hideExpired: deadlineWindow === 'upcoming',
    });
    return sortByDeadline ? sortScholarshipsByDeadline(base) : base;
  }, [
    scholarships,
    globalSearchQuery,
    category,
    academicLevel,
    fundingType,
    eligibilityQuery,
    parsedGpa,
    major,
    deadlineWindow,
    deadlineBefore,
    sortByDeadline,
  ]);

  const hasActiveFilters = Boolean(
    globalSearchQuery.trim() ||
      eligibilityQuery.trim() ||
      gpaInput.trim() ||
      major !== 'All Majors' ||
      deadlineWindow !== 'all' ||
      category !== 'All' ||
      academicLevel !== 'All' ||
      fundingType !== 'All'
  );

  const resetFilters = () => {
    setGlobalSearchQuery('');
    setEligibilityQuery('');
    setGpaInput('');
    setMajor('All Majors');
    setDeadlineWindow('all');
    setDeadlineBefore('');
    setCategory('All');
    setAcademicLevel('All');
    setFundingType('All');
  };

  const matchMyProfileMajor = () => {
    const raw = `${profile.courseOfStudy} ${profile.department}`.toLowerCase();
    const matched = MAJORS.find(
      (m) => m !== 'All Majors' && raw.includes(m.toLowerCase())
    );
    if (matched) {
      setMajor(matched);
    } else if (profile.department) {
      setEligibilityQuery(profile.department);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
            Scholarships
          </h1>
          <p className="text-sm text-[#7B8794] dark:text-slate-400">
            Discover verified scholarships filtered by GPA, major, academic level, and deadline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverlay({ type: 'saved-scholarships' })}
          className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#3D52D5] text-sm font-semibold text-[#142B52] dark:text-white inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Bookmark className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
          <span className="tabular-nums">Saved ({savedScholarshipIds.length})</span>
        </button>
      </div>

      {/* Discovery Search & Filter Controls */}
      <section
        aria-label="Scholarship discovery filters"
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
      >
        {/* Row 1: Primary Keyword Search + Dedicated GPA, Major, and Deadline Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="scholarship-search"
              className="block text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1"
            >
              Keyword Search
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="scholarship-search"
                type="search"
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder="Title, provider, location..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-gpa"
              className="block text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1"
            >
              My GPA (0.0 – 5.0)
            </label>
            <div className="relative">
              <GraduationCap
                className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="filter-gpa"
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={gpaInput}
                onChange={(e) => setGpaInput(e.target.value)}
                placeholder="e.g. 3.5 (shows eligible)"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="filter-major"
                className="block text-xs font-medium text-[#7B8794] dark:text-slate-400"
              >
                Major / Field of Study
              </label>
              {(profile.courseOfStudy || profile.department) && (
                <button
                  type="button"
                  onClick={matchMyProfileMajor}
                  className="text-[11px] font-semibold text-[#3D52D5] dark:text-[#8EC5FF] hover:underline"
                >
                  Match my major
                </button>
              )}
            </div>
            <div className="relative">
              <BookOpen
                className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="filter-major"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              >
                {MAJORS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-deadline"
              className="block text-xs font-medium text-[#7B8794] dark:text-slate-400 mb-1"
            >
              Deadline Window
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="filter-deadline"
                value={deadlineWindow}
                onChange={(e) => setDeadlineWindow(e.target.value as DeadlineWindow)}
                className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              >
                <option value="all">All Deadlines</option>
                <option value="upcoming">Active / Upcoming Only</option>
                <option value="30d">Closing Within 30 Days</option>
                <option value="90d">Closing Within 90 Days</option>
                <option value="180d">Closing Within 6 Months</option>
                <option value="custom">Due On or Before Date...</option>
                <option value="expired">Closed / Archived</option>
              </select>
            </div>
          </div>
        </div>

        {/* Row 2: Secondary Filters (Eligibility keyword, Level, Funding Type, Optional Custom Date) */}
        <div
          className={`grid grid-cols-1 gap-3 ${
            deadlineWindow === 'custom' ? 'md:grid-cols-4' : 'md:grid-cols-3'
          }`}
        >
          {deadlineWindow === 'custom' && (
            <div>
              <label htmlFor="filter-deadline-date" className="sr-only">
                Deadline before date
              </label>
              <input
                id="filter-deadline-date"
                type="date"
                value={deadlineBefore}
                onChange={(e) => setDeadlineBefore(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              />
            </div>
          )}

          <div>
            <label htmlFor="filter-eligibility" className="sr-only">
              Filter by eligibility
            </label>
            <input
              id="filter-eligibility"
              type="search"
              value={eligibilityQuery}
              onChange={(e) => setEligibilityQuery(e.target.value)}
              placeholder="Location or eligibility (e.g. Zamfara)"
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            />
          </div>

          <div>
            <label htmlFor="filter-level" className="sr-only">
              Academic Level
            </label>
            <select
              id="filter-level"
              value={academicLevel}
              onChange={(e) => setAcademicLevel(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Academic Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-funding" className="sr-only">
              Funding Type
            </label>
            <select
              id="filter-funding"
              value={fundingType}
              onChange={(e) => setFundingType(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            >
              {FUNDING_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f === 'All' ? 'All Funding Types' : f}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3: Category Buttons + Sort & Clear Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Scholarship categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#3D52D5] text-white'
                    : 'bg-[#F5F7FA] dark:bg-slate-800 text-[#7B8794] dark:text-slate-300 hover:text-[#142B52] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#7B8794] hover:text-[#142B52] dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSortByDeadline((v) => !v)}
              className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF] hover:bg-[#3D52D5]/10 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sortByDeadline ? 'Sorted: Nearest Deadline' : 'Default Order'}</span>
            </button>
          </div>
        </div>
      </section>

      <p className="text-xs font-medium text-[#7B8794] dark:text-slate-400 tabular-nums">
        Showing {filtered.length} of {scholarships.length} scholarship opportunities
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No matching scholarships found
          </h2>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-4">
            Try adjusting your GPA, major, or deadline filters to broaden your results.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[44px] px-5 rounded-xl bg-[#3D52D5] text-white text-sm font-medium hover:bg-[#3144ba] transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isSaved = savedScholarshipIds.includes(item.id);
            const expired = isScholarshipExpired(item.deadline);
            const minGpa = extractScholarshipMinGpa(item);
            const majorsList = getScholarshipMajors(item);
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
                          {item.category} · {item.fundingType}
                        </p>
                        <p className="text-xs text-[#7B8794] dark:text-slate-400">
                          {item.provider}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSaveScholarship(item)}
                      aria-label={isSaved ? `Unsave ${item.title}` : `Save ${item.title}`}
                      className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Bookmark
                        className={`w-5 h-5 ${
                          isSaved ? 'fill-[#3D52D5] text-[#3D52D5]' : 'text-[#7B8794]'
                        }`}
                      />
                    </button>
                  </div>

                  <h2 className="text-base font-semibold text-[#142B52] dark:text-white leading-snug mb-2">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed mb-4">
                    {item.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#7B8794] dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
                      <span>{item.country}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <GraduationCap className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
                      <span>{minGpa !== null ? `Min GPA ${minGpa.toFixed(1)}` : 'Open GPA'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#3D52D5]" aria-hidden="true" />
                      <span>{majorsList.slice(0, 2).join(', ')}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 tabular-nums ${
                        expired ? 'text-red-600 dark:text-red-400 font-medium' : ''
                      }`}
                    >
                      <Calendar
                        className={`w-3.5 h-3.5 ${expired ? 'text-red-500' : 'text-[#3D52D5]'}`}
                        aria-hidden="true"
                      />
                      <span>
                        {expired
                          ? `Closed · ${formatDeadlineLabel(item.deadline)}`
                          : `Deadline: ${formatDeadlineLabel(item.deadline)}`}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="text-xs tabular-nums">
                    <span className="text-[#7B8794] dark:text-slate-400 block">Award</span>
                    <span className="font-semibold text-[#142B52] dark:text-white">
                      {item.amount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverlay({ type: 'scholarship-detail', scholarshipId: item.id })}
                    className="min-h-[44px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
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
    </div>
  );
};
