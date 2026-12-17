import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Moon,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { StudentLevel } from '../types/edureach';
import {
  calculateResourceProgress,
  formatDeadlineLabel,
  formatStudentLevel,
  GENDER_OPTIONS,
  getYouTubeEmbedUrl,
  isDirectVideoUrl,
  isScholarshipExpired,
  sanitizeHttpUrl,
  sanitizeMediaUrl,
  STUDENT_LEVEL_OPTIONS,
  validateApplicationStatement,
  validateChangePasswordForm,
  validateProfileUpdate,
} from '../utils/edureachLogic';

export const ScholarshipDetailScreen: React.FC<{ scholarshipId: string }> = ({
  scholarshipId,
}) => {
  const {
    scholarships,
    savedScholarshipIds,
    applications,
    toggleSaveScholarship,
    submitScholarshipApplication,
    setOverlay,
  } = useEduReach();

  const scholarship = scholarships.find((s) => s.id === scholarshipId);
  const existingApp = applications.find((a) => a.scholarshipId === scholarshipId);
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});
  const [statement, setStatement] = useState(existingApp?.statement ?? '');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [appBusy, setAppBusy] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [appSuccess, setAppSuccess] = useState<string | null>(null);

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

        {/* In-App EduReach Application Tracking */}
        {!expired && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAppError(null);
              setAppSuccess(null);
              const validationErr = validateApplicationStatement(statement);
              if (validationErr) {
                setAppError(validationErr);
                return;
              }
              setAppBusy(true);
              try {
                await submitScholarshipApplication({
                  scholarship,
                  statement,
                  documentFile: docFile,
                });
                setDocFile(null);
                setAppSuccess(
                  existingApp
                    ? 'Your application statement has been updated.'
                    : 'Your scholarship application has been submitted to EduReach.'
                );
              } catch (err) {
                setAppError(
                  err instanceof Error ? err.message : 'Unable to submit application.'
                );
              } finally {
                setAppBusy(false);
              }
            }}
            className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#142B52] dark:text-white">
                {existingApp ? 'Your EduReach Application' : 'Apply Within EduReach'}
              </h2>
              {existingApp && (
                <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#3D52D5]/10 text-[#3D52D5] dark:text-[#8EC5FF] capitalize">
                  Status: {existingApp.applicationStatus.replace('_', ' ')}
                </span>
              )}
            </div>

            {appError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {appError}
              </p>
            )}
            {appSuccess && (
              <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
                {appSuccess}
              </p>
            )}

            <div>
              <label
                htmlFor="app-statement"
                className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5"
              >
                Personal Statement &amp; Eligibility Summary
              </label>
              <textarea
                id="app-statement"
                rows={3}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                disabled={Boolean(existingApp && existingApp.applicationStatus !== 'submitted')}
                placeholder="Describe your academic achievements, course of study, and how this scholarship supports your goals..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              />
            </div>

            <div>
              <label
                htmlFor="app-document"
                className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5"
              >
                Supporting Document (PDF, DOC/DOCX, or JPG/PNG, max 10 MB, optional)
              </label>
              <input
                id="app-document"
                type="file"
                disabled={Boolean(existingApp)}
                accept="application/pdf,image/png,image/jpeg,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-[#7B8794] disabled:opacity-60 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#3D52D5]/10 file:text-[#3D52D5]"
              />
              {existingApp?.documentUrl && sanitizeHttpUrl(existingApp.documentUrl) && (
                <a
                  href={sanitizeHttpUrl(existingApp.documentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-1.5 text-xs font-medium text-[#3D52D5] hover:underline"
                >
                  <span>View uploaded supporting document</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>

            {!existingApp ? (
              <button
                type="submit"
                disabled={appBusy}
                className="min-h-[44px] px-5 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {appBusy ? 'Submitting...' : 'Submit Application'}
              </button>
            ) : (
              <p className="text-xs text-[#7B8794] dark:text-slate-400">
                Your application has been recorded and cannot be edited while under review.
              </p>
            )}
          </form>
        )}
      </article>
    </div>
  );
};

export const SavedScholarshipsScreen: React.FC = () => {
  const {
    scholarships,
    savedScholarshipIds,
    applications,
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
          Saved Scholarships &amp; Applications
        </h1>
      </div>

      {applications.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white">
            Submitted Applications ({applications.length})
          </h2>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {applications.map((app) => (
              <div key={app.applicationId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#142B52] dark:text-white">
                    {app.scholarshipTitle || app.scholarshipId}
                  </p>
                  <p className="text-xs text-[#7B8794] dark:text-slate-400">
                    Status: <span className="font-semibold capitalize">{app.applicationStatus.replace('_', ' ')}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOverlay({ type: 'scholarship-detail', scholarshipId: app.scholarshipId })}
                  className="min-h-[38px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#142B52] dark:text-white self-start sm:self-auto"
                >
                  View Application
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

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
  const [playerLoaded, setPlayerLoaded] = useState(false);

  useEffect(() => {
    setSelectedLessonId(resource?.lessons[0]?.id ?? '');
    setPlayerLoaded(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [resourceId, resource?.id]);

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
  const safeResourceUrl = resource.resourceUrl ? sanitizeMediaUrl(resource.resourceUrl) : '';
  const safeThumbUrl = resource.thumbnailUrl ? sanitizeMediaUrl(resource.thumbnailUrl) : '';
  const embedUrl = safeResourceUrl ? getYouTubeEmbedUrl(safeResourceUrl) : null;
  const directVideo = safeResourceUrl
    ? isDirectVideoUrl(safeResourceUrl, resource.fileType)
    : false;
  const isVideoUnavailable = resource.isAvailable === false;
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

      {/* Embedded Video Playback / Picture Preview Stage */}
      {resource.format === 'Video' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
          {isVideoUnavailable ? (
            <div className="p-8 text-center bg-slate-950 text-white space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" aria-hidden="true" />
              <h2 className="text-lg font-bold">Video Currently Unavailable</h2>
              <p className="text-sm text-slate-300 max-w-lg mx-auto">
                {resource.unavailableReason ||
                  'This video lesson is currently marked unavailable by the instructor or host.'}
              </p>
            </div>
          ) : embedUrl ? (
            <div className="relative aspect-video w-full bg-slate-950">
              {!playerLoaded && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300 pointer-events-none">
                  Loading embedded video player...
                </div>
              )}
              <iframe
                src={embedUrl}
                title={resource.title}
                sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => setPlayerLoaded(true)}
                className="w-full h-full border-0 relative z-10"
              />
            </div>
          ) : directVideo && safeResourceUrl ? (
            <div className="aspect-video w-full bg-black">
              <video
                controls
                playsInline
                poster={safeThumbUrl || undefined}
                className="w-full h-full object-contain"
              >
                <source src={safeResourceUrl} type={resource.fileType || 'video/mp4'} />
                Your browser does not support HTML5 video playback.
              </video>
            </div>
          ) : (
            <div className="p-6 text-center bg-slate-100 dark:bg-slate-800">
              <p className="text-sm font-medium text-[#142B52] dark:text-white">
                Video source unavailable for inline embedding.
              </p>
            </div>
          )}
        </section>
      )}

      {resource.format === 'Picture' && (safeResourceUrl || safeThumbUrl) && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
          <div className="rounded-xl bg-[#F5F7FA] dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 overflow-hidden">
            <img
              src={safeResourceUrl || safeThumbUrl}
              alt={resource.title}
              className="w-full max-h-[420px] object-contain mx-auto"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOverlay({ type: 'image-viewer', resourceId: resource.id })}
              className="min-h-[40px] px-4 rounded-xl bg-[#142B52] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Full Illustration Viewer</span>
            </button>
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6">
        <p className="text-xs font-medium text-[#4A90E2] mb-1">
          {resource.format} · {resource.category}
          {resource.subject ? ` · ${resource.subject}` : ''} · {resource.duration}
        </p>
        <h1 className="text-2xl font-bold text-[#142B52] dark:text-white mb-1">
          {resource.title}
        </h1>
        <p className="text-xs text-[#7B8794] dark:text-slate-400 mb-4">
          Source / Instructor: {resource.instructor}
          {resource.dateUploaded ? ` · Uploaded ${formatDeadlineLabel(resource.dateUploaded)}` : ''}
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
        {safeResourceUrl && !isVideoUnavailable && (
          <div className="mt-4">
            <a
              href={safeResourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>
                {resource.format === 'Video' ? 'Open Original Video Source' : 'Open Resource Material'}
              </span>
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
  const [gender, setGender] = useState(profile.gender ?? '');
  const [institution, setInstitution] = useState(profile.institution);
  const [department, setDepartment] = useState(profile.department);
  const [faculty, setFaculty] = useState(profile.faculty ?? '');
  const [courseOfStudy, setCourseOfStudy] = useState(profile.courseOfStudy);
  const [academicLevel, setAcademicLevel] = useState<StudentLevel>(profile.academicLevel);
  const [stateOfOrigin, setStateOfOrigin] = useState(profile.stateOfOrigin);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isLegacyLevel = !(STUDENT_LEVEL_OPTIONS as readonly string[]).includes(academicLevel);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    const validation = validateProfileUpdate({
      fullName,
      phoneNumber,
      gender,
      institution,
      department,
      faculty,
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
        gender,
        institution,
        department,
        faculty,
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-faculty" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Faculty
            </label>
            <input
              id="edit-faculty"
              type="text"
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="e.g. Faculty of Computing"
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            />
            {errors.faculty && <p className="mt-1 text-xs text-red-600">{errors.faculty}</p>}
          </div>

          <div>
            <label htmlFor="edit-gender" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
              Gender (Optional)
            </label>
            <select
              id="edit-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
            >
              {GENDER_OPTIONS.map((opt) => (
                <option key={opt || 'unspecified'} value={opt}>
                  {opt || 'Not specified'}
                </option>
              ))}
            </select>
            {errors.gender && <p className="mt-1 text-xs text-red-600">{errors.gender}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="edit-level" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1.5">
            Current Level
          </label>
          <select
            id="edit-level"
            value={academicLevel}
            onChange={(e) => setAcademicLevel(e.target.value as StudentLevel)}
            className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A90E2]"
          >
            {isLegacyLevel && (
              <option value={academicLevel}>{formatStudentLevel(academicLevel)}</option>
            )}
            {STUDENT_LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {formatStudentLevel(lvl)}
              </option>
            ))}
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
    isDemoSession,
    isPasswordUser,
    updateStudentProfile,
    changePassword,
    deleteStudentAccount,
    setOverlay,
  } = useEduReach();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwBusy, setPwBusy] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const toggleNotificationsPref = async () => {
    await updateStudentProfile({
      fullName: profile.fullName,
      phoneNumber: profile.phoneNumber,
      gender: profile.gender,
      institution: profile.institution,
      department: profile.department,
      faculty: profile.faculty,
      courseOfStudy: profile.courseOfStudy,
      academicLevel: profile.academicLevel,
      stateOfOrigin: profile.stateOfOrigin,
      notificationsEnabled: !profile.notificationsEnabled,
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    const validation = validateChangePasswordForm({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    if (Object.keys(validation).length > 0) {
      setPwErrors(validation as Record<string, string>);
      return;
    }
    setPwErrors({});
    setPwBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwSuccess('Your password has been updated securely.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      if (lower.includes('invalid-credential') || lower.includes('wrong-password')) {
        setPwError('Your current password is incorrect. Please try again.');
      } else if (lower.includes('requires-recent-login')) {
        setPwError('For your security, please log out and sign back in before changing your password.');
      } else if (lower.includes('weak-password')) {
        setPwError('New password is too weak. Use at least 8 characters with letters and numbers.');
      } else {
        setPwError(msg);
      }
    } finally {
      setPwBusy(false);
    }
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

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#4A90E2] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#142B52] dark:text-white">
                Change Password
              </h2>
              <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-0.5">
                Update your EduReach login password by confirming your current password first.
              </p>
            </div>
          </div>

          {!isDemoSession && !isPasswordUser ? (
            <p className="text-xs text-[#7B8794] dark:text-slate-400 bg-[#F5F7FA] dark:bg-slate-800 rounded-xl p-3.5 leading-relaxed">
              You signed in with Google. Your password is managed directly through your Google account settings.
            </p>
          ) : (
            <form onSubmit={handleChangePassword} noValidate className="space-y-3">
              {isDemoSession && (
                <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl p-3 leading-relaxed">
                  You are viewing the demo workspace. Sign in with a registered email and password account to save a password change to Supabase.
                </p>
              )}
              {pwSuccess && (
                <div role="status" className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                  {pwSuccess}
                </div>
              )}
              {pwError && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {pwError}
                </div>
              )}
              <div>
                <label htmlFor="settings-current-pw" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="settings-current-pw"
                    type={showCurrentPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#7B8794]"
                  >
                    {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {pwErrors.currentPassword && (
                  <p className="mt-1 text-xs text-red-600">{pwErrors.currentPassword}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="settings-new-pw" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="settings-new-pw"
                      type={showNewPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8+ chars with a number"
                      className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#7B8794]"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {pwErrors.newPassword && (
                    <p className="mt-1 text-xs text-red-600">{pwErrors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="settings-confirm-pw" className="block text-xs font-medium text-[#202B3C] dark:text-slate-200 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="settings-confirm-pw"
                    type={showNewPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
                  />
                  {pwErrors.confirmNewPassword && (
                    <p className="mt-1 text-xs text-red-600">{pwErrors.confirmNewPassword}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={pwBusy}
                className="min-h-[44px] px-5 rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {pwBusy ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}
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
            When you sign in with your EduReach account, completed lessons, saved resources, applications, and bookmarked scholarships sync securely to your Supabase database.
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
          Your Gateway to Quality Education. EduReach supports United Nations Sustainable Development Goal 4 by connecting students to scholarships, structured courses, educational video lessons, and visual learning diagrams.
        </p>
      </div>
    </div>
  );
};

export const ImageViewerScreen: React.FC<{ resourceId: string }> = ({ resourceId }) => {
  const {
    learningResources,
    savedResourceIds,
    toggleSaveResource,
    learningProgress,
    toggleLessonComplete,
    setOverlay,
  } = useEduReach();

  const [zoomed, setZoomed] = useState(false);

  const resource = learningResources.find((r) => r.id === resourceId);

  useEffect(() => {
    setZoomed(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [resourceId]);

  if (!resource) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800">
        <p className="text-sm text-[#7B8794]">Educational illustration not found.</p>
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#142B52] text-white text-sm font-medium"
        >
          Back to Learning
        </button>
      </div>
    );
  }

  const safeImageUrl =
    sanitizeMediaUrl(resource.resourceUrl ?? resource.thumbnailUrl ?? '') ||
    '/assets/illustrations/parts-of-computer.svg';
  const isSaved = savedResourceIds.includes(resource.id);
  const completed = learningProgress[resource.id] ?? [];
  const studyLesson = resource.lessons[0];
  const isStudied = studyLesson ? completed.includes(studyLesson.id) : false;

  const relatedPictures = learningResources
    .filter(
      (r) =>
        r.format === 'Picture' &&
        r.id !== resource.id &&
        r.category === resource.category
    )
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="min-h-[44px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-sm font-medium text-[#142B52] dark:text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Learning</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#142B52] dark:text-white inline-flex items-center gap-1.5"
          >
            {zoomed ? (
              <>
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
                <span>Fit to Screen</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
                <span>Zoom In</span>
              </>
            )}
          </button>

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
            <span>{isSaved ? 'Saved' : 'Save Diagram'}</span>
          </button>
        </div>
      </div>

      <article className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-6 bg-[#F5F7FA] dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 overflow-auto">
          <img
            src={safeImageUrl}
            alt={resource.title}
            className={`mx-auto rounded-xl bg-white shadow-sm transition-transform duration-200 ${
              zoomed ? 'w-[1200px] max-w-none' : 'w-full max-w-4xl max-h-[540px] object-contain'
            }`}
          />
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400 inline-flex items-center gap-1.5 mb-1">
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {resource.category}
                  {resource.subject ? ` · ${resource.subject}` : ''}
                </span>
              </p>
              <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
                {resource.title}
              </h1>
              <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-1">
                Credit: {resource.instructor}
                {resource.dateUploaded ? ` · Uploaded ${formatDeadlineLabel(resource.dateUploaded)}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {studyLesson && (
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(resource, studyLesson.id)}
                  className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isStudied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#142B52] hover:bg-[#1d3b6f] text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{isStudied ? 'Studied' : 'Mark as Studied'}</span>
                </button>
              )}

              <a
                href={safeImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#142B52] dark:text-white inline-flex items-center gap-1.5"
              >
                <span>Open Full Image</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <p className="text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed">
            {resource.description}
          </p>

          {studyLesson?.content && (
            <div className="p-4 rounded-xl bg-[#F5F7FA] dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
              <p className="text-xs font-semibold text-[#142B52] dark:text-white mb-1">
                Study Guide Takeaways
              </p>
              <p className="text-xs sm:text-sm text-[#202B3C] dark:text-slate-300 leading-relaxed">
                {studyLesson.content}
              </p>
            </div>
          )}
        </div>
      </article>

      {relatedPictures.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#142B52] dark:text-white">
            More in {resource.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedPictures.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => setOverlay({ type: 'image-viewer', resourceId: rel.id })}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#3D52D5] rounded-2xl overflow-hidden text-left transition-colors"
              >
                <img
                  src={sanitizeMediaUrl(rel.resourceUrl ?? rel.thumbnailUrl ?? '')}
                  alt={rel.title}
                  className="w-full h-32 object-contain bg-white border-b border-slate-100 dark:border-slate-800"
                />
                <div className="p-3">
                  <p className="text-xs font-semibold text-[#142B52] dark:text-white truncate">
                    {rel.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};


