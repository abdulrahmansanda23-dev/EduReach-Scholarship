import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Bookmark, Calendar, ChevronRight, Globe, Search } from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  filterScholarships,
  formatDeadlineLabel,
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

export const ScholarshipsModule: React.FC = () => {
  const {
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
  const [eligibilityQuery, setEligibilityQuery] = useState('');
  const [hideExpired, setHideExpired] = useState(false);
  const [sortByDeadline, setSortByDeadline] = useState(true);

  const filtered = useMemo(() => {
    const base = filterScholarships(scholarships, {
      query: globalSearchQuery,
      category,
      academicLevel,
      fundingType,
      eligibilityQuery,
      hideExpired,
    });
    return sortByDeadline ? sortScholarshipsByDeadline(base) : base;
  }, [
    scholarships,
    globalSearchQuery,
    category,
    academicLevel,
    fundingType,
    eligibilityQuery,
    hideExpired,
    sortByDeadline,
  ]);

  const resetFilters = () => {
    setGlobalSearchQuery('');
    setEligibilityQuery('');
    setCategory('All');
    setAcademicLevel('All');
    setFundingType('All');
    setHideExpired(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
            Scholarships
          </h1>
          <p className="text-sm text-[#7B8794] dark:text-slate-400">
            Explore available scholarships and apply today.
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

      {/* Search & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="scholarship-search" className="sr-only">
              Search scholarships
            </label>
            <input
              id="scholarship-search"
              type="search"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              placeholder="Search scholarships..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            />
          </div>

          <div>
            <label htmlFor="filter-eligibility" className="sr-only">
              Filter by eligibility
            </label>
            <input
              id="filter-eligibility"
              type="search"
              value={eligibilityQuery}
              onChange={(e) => setEligibilityQuery(e.target.value)}
              placeholder="Eligibility (e.g. CGPA, Zamfara)"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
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
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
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
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
            >
              {FUNDING_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f === 'All' ? 'All Funding Types' : f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            <button
              type="button"
              onClick={() => setHideExpired((v) => !v)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                hideExpired
                  ? 'bg-[#3D52D5]/15 text-[#3D52D5] dark:text-[#8EC5FF]'
                  : 'text-[#7B8794] hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {hideExpired ? 'Active Only' : 'Include Expired'}
            </button>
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
      </div>

      <p className="text-xs font-medium text-[#7B8794] dark:text-slate-400 tabular-nums">
        Showing {filtered.length} of {scholarships.length} scholarship opportunities
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center">
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white mb-1">
            No matching scholarships found
          </h2>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mb-4">
            Try clearing one of your active filters or searching a broader keyword.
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
