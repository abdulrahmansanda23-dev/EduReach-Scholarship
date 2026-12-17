import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  Edit3,
  Megaphone,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  AcademicLevel,
  AccountStatus,
  ApplicationStatus,
  LearningResource,
  PublicationStatus,
  Scholarship,
  StudentNotification,
  StudentProfile,
} from '../types/edureach';
import {
  canAssignAdminRole,
  canToggleAccountStatus,
  extractYouTubeVideoId,
  filterAdminStudents,
  formatDeadlineLabel,
  formatRoleLabel,
  formatStudentLevel,
  isAdminRole,
  isSuperAdminRole,
  LEARNING_CATEGORIES,
} from '../utils/edureachLogic';

type AdminSection =
  | 'overview'
  | 'students'
  | 'scholarships'
  | 'learning'
  | 'applications'
  | 'communications';

export const AdminDashboard: React.FC = () => {
  const {
    profile,
    authSettings,
    scholarships,
    learningResources,
    announcements,
    adminStats,
    adminStudents,
    adminApplications,
    loadAdminDashboard,
    adminSetRegistrationsOpen,
    adminToggleStudentStatus,
    adminSetStudentRole,
    refreshSession,
    adminUpsertScholarship,
    adminToggleScholarshipStatus,
    adminDeleteScholarship,
    adminUpsertResource,
    adminDeleteResource,
    adminCreateAnnouncement,
    adminDeleteAnnouncement,
    adminBroadcastNotification,
    adminUpdateApplicationStatus,
  } = useEduReach();

  const [section, setSection] = useState<AdminSection>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Student directory filter & selection state
  const [studentQuery, setStudentQuery] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | AccountStatus>('all');
  const [studentRoleFilter, setStudentRoleFilter] = useState<'all' | 'student' | 'admin'>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Add/Edit Scholarship form state
  const [editingScholarshipId, setEditingScholarshipId] = useState<string>('');
  const [schTitle, setSchTitle] = useState('');
  const [schSponsor, setSchSponsor] = useState('');
  const [schCategory, setSchCategory] = useState('STEM');
  const [schLevel, setSchLevel] = useState<AcademicLevel | 'All Levels'>('Undergraduate');
  const [schAmount, setSchAmount] = useState('Full Tuition + Stipend');
  const [schLocation, setSchLocation] = useState('Nigeria');
  const [schDeadline, setSchDeadline] = useState('2027-06-30');
  const [schUrl, setSchUrl] = useState('https://www.unesco.org/en/education');
  const [schSummary, setSchSummary] = useState('');
  const [schElig, setSchElig] = useState('Minimum CGPA of 3.5 / 5.0\nValid tertiary admission letter');
  const [schStatus, setSchStatus] = useState<PublicationStatus>('published');
  const [schFeatured, setSchFeatured] = useState(false);
  const [schMinGpa, setSchMinGpa] = useState('');
  const [schMajors, setSchMajors] = useState('');
  const [schBannerFile, setSchBannerFile] = useState<File | null>(null);
  const [schExistingImageUrl, setSchExistingImageUrl] = useState('');

  // Add/Edit Learning Resource form state
  const [editingResourceId, setEditingResourceId] = useState<string>('');
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState('Computer Science');
  const [resCategory, setResCategory] = useState('Computer Science');
  const [resLevel, setResLevel] = useState('Beginner');
  const [resFormat, setResFormat] = useState<LearningResource['format']>('Video');
  const [resInstructor, setResInstructor] = useState('');
  const [resDuration, setResDuration] = useState('10:00');
  const [resDescription, setResDescription] = useState('');
  const [resExistingUrl, setResExistingUrl] = useState('');
  const [resThumbnailUrl, setResThumbnailUrl] = useState('');
  const [resIsAvailable, setResIsAvailable] = useState(true);
  const [resUnavailableReason, setResUnavailableReason] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);

  // Announcement & Notification form state
  const [annTitle, setAnnTitle] = useState('');
  const [annSummary, setAnnSummary] = useState('');
  const [annTab, setAnnTab] = useState<'home' | 'scholarships' | 'learning'>('scholarships');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifCat, setNotifCat] = useState<StudentNotification['category']>('scholarship');

  useEffect(() => {
    loadAdminDashboard().catch(() => {});
  }, []);

  const filteredStudents = useMemo(
    () =>
      filterAdminStudents(adminStudents, {
        query: studentQuery,
        status: studentStatusFilter,
        role: studentRoleFilter,
      }),
    [adminStudents, studentQuery, studentStatusFilter, studentRoleFilter]
  );

  const selectedStudent: StudentProfile | null = useMemo(
    () => adminStudents.find((st) => st.uid === selectedStudentId) ?? null,
    [adminStudents, selectedStudentId]
  );

  if (!isAdminRole(profile.role)) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <ShieldCheck className="w-8 h-8 text-[#3D52D5] mx-auto mb-3" aria-hidden="true" />
        <h1 className="text-lg font-bold text-[#142B52] dark:text-white mb-1">
          Administrator Authorization Required
        </h1>
        <p className="text-sm text-[#7B8794] dark:text-slate-400">
          Only verified administrators assigned in the database can access this dashboard.
        </p>
      </div>
    );
  }

  const handleToggleRegistrations = async () => {
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);
    const nextOpen = !authSettings.registrationsOpen;
    try {
      await adminSetRegistrationsOpen(nextOpen);
      setFeedback(
        nextOpen
          ? 'New student registrations are now open.'
          : 'New student registrations have been paused.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update registration setting.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStudentStatus = async (student: StudentProfile) => {
    const nextStatus: AccountStatus =
      student.accountStatus === 'suspended' ? 'active' : 'suspended';
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);
    try {
      await adminToggleStudentStatus(student, nextStatus);
      setFeedback(
        nextStatus === 'suspended'
          ? `${student.fullName}'s account has been suspended.`
          : `${student.fullName}'s account has been reactivated.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update account status.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAdminRole = async (student: StudentProfile) => {
    const nextRole: 'student' | 'admin' = student.role === 'admin' ? 'student' : 'admin';
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);
    try {
      await adminSetStudentRole(student, nextRole);
      setFeedback(
        nextRole === 'admin'
          ? `${student.fullName} has been appointed as an Administrator.`
          : `${student.fullName}'s Administrator role has been revoked.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update administrator role.');
    } finally {
      setBusy(false);
    }
  };

  const resetScholarshipForm = () => {
    setEditingScholarshipId('');
    setSchTitle('');
    setSchSponsor('');
    setSchCategory('STEM');
    setSchLevel('Undergraduate');
    setSchAmount('Full Tuition + Stipend');
    setSchLocation('Nigeria');
    setSchDeadline('2027-06-30');
    setSchUrl('https://www.unesco.org/en/education');
    setSchSummary('');
    setSchElig('Minimum CGPA of 3.5 / 5.0\nValid tertiary admission letter');
    setSchStatus('published');
    setSchFeatured(false);
    setSchMinGpa('');
    setSchMajors('');
    setSchBannerFile(null);
    setSchExistingImageUrl('');
  };

  const startEditingScholarship = (item: Scholarship) => {
    setEditingScholarshipId(item.id);
    setSchTitle(item.title);
    setSchSponsor(item.provider);
    setSchCategory(item.category);
    setSchLevel(item.academicLevel);
    setSchAmount(item.amount);
    setSchLocation(item.country);
    setSchDeadline(item.deadline);
    setSchUrl(item.officialUrl);
    setSchSummary(item.summary);
    setSchElig(item.eligibility.join('\n'));
    setSchStatus(item.publicationStatus ?? 'published');
    setSchFeatured(item.featured);
    setSchMinGpa(typeof item.minGpa === 'number' ? String(item.minGpa) : '');
    setSchMajors(item.eligibleMajors?.join(', ') ?? '');
    setSchExistingImageUrl(item.imageUrl ?? '');
    setSchBannerFile(null);
  };

  const resetResourceForm = () => {
    setEditingResourceId('');
    setResTitle('');
    setResSubject('Computer Science');
    setResCategory('Computer Science');
    setResLevel('Beginner');
    setResFormat('Video');
    setResInstructor('');
    setResDuration('10:00');
    setResDescription('');
    setResExistingUrl('');
    setResThumbnailUrl('');
    setResIsAvailable(true);
    setResUnavailableReason('');
    setResFile(null);
  };

  const startEditingResource = (res: LearningResource) => {
    setEditingResourceId(res.id);
    setResTitle(res.title);
    setResSubject(res.subject || res.category);
    setResCategory(res.category);
    setResLevel(res.levelLabel);
    setResFormat(res.format);
    setResInstructor(res.instructor);
    setResDuration(res.duration);
    setResDescription(res.description);
    setResExistingUrl(res.resourceUrl ?? '');
    setResThumbnailUrl(res.thumbnailUrl ?? '');
    setResIsAvailable(res.isAvailable !== false);
    setResUnavailableReason(res.unavailableReason ?? '');
    setResFile(null);
  };

  const handleRefreshCatalog = async () => {
    setErrorMsg(null);
    setFeedback(null);
    setBusy(true);
    try {
      await Promise.all([refreshSession(), loadAdminDashboard()]);
      setFeedback('Dashboard synced with Supabase.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to refresh dashboard data.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (schTitle.trim().length < 3 || schSponsor.trim().length < 2 || schSummary.trim().length < 10) {
      setErrorMsg('Provide scholarship title, sponsor, and at least 10 characters in description.');
      return;
    }
    setBusy(true);
    try {
      await adminUpsertScholarship(
        {
          id: editingScholarshipId,
          title: schTitle.trim(),
          provider: schSponsor.trim(),
          category: schCategory,
          fundingType: 'Full Tuition + Stipend',
          amount: schAmount.trim(),
          openingDate: new Date().toISOString().slice(0, 10),
          deadline: schDeadline,
          academicLevel: schLevel,
          country: schLocation.trim(),
          summary: schSummary.trim(),
          eligibility: schElig
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          officialUrl: schUrl.trim(),
          imageUrl: schExistingImageUrl,
          publicationStatus: schStatus,
          featured: schFeatured,
          minGpa: schMinGpa.trim() ? Number(schMinGpa) : undefined,
          eligibleMajors: schMajors
            .split(',')
            .map((m) => m.trim())
            .filter(Boolean),
        },
        schBannerFile
      );
      const wasEdit = Boolean(editingScholarshipId);
      resetScholarshipForm();
      setFeedback(wasEdit ? 'Scholarship updated.' : 'Scholarship created.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save scholarship.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (resTitle.trim().length < 3 || resInstructor.trim().length < 2 || resDescription.trim().length < 10) {
      setErrorMsg('Provide media title, instructor/source, and at least 10 characters in description.');
      return;
    }
    setBusy(true);
    try {
      const existing = editingResourceId
        ? learningResources.find((r) => r.id === editingResourceId)
        : undefined;
      const ytId = resExistingUrl ? extractYouTubeVideoId(resExistingUrl) : null;
      const derivedThumb =
        resThumbnailUrl.trim() ||
        (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');

      await adminUpsertResource(
        {
          id: editingResourceId,
          title: resTitle.trim(),
          subject: resSubject.trim() || resCategory.trim(),
          category: resCategory.trim(),
          format: resFormat,
          levelLabel: resLevel.trim() || 'Beginner',
          duration: resDuration.trim() || (resFormat === 'Picture' ? '10 min study' : '10:00'),
          instructor: resInstructor.trim(),
          description: resDescription.trim(),
          resourceUrl: resExistingUrl.trim(),
          thumbnailUrl: derivedThumb,
          dateUploaded: existing?.dateUploaded || new Date().toISOString().slice(0, 10),
          isAvailable: resIsAvailable,
          unavailableReason: resIsAvailable ? '' : resUnavailableReason.trim(),
          publicationStatus: 'published',
          lessons: existing?.lessons?.length
            ? existing.lessons
            : [
                {
                  id: `l-${Date.now()}`,
                  title: `${resTitle.trim()} — ${resFormat === 'Video' ? 'Video Lesson' : resFormat === 'Picture' ? 'Diagram Study' : 'Lesson 1'}`,
                  duration: resFormat === 'Picture' ? '10 min' : resDuration.trim() || '25 min',
                  type: resFormat === 'Video' ? 'video' : 'reading',
                  summary: 'Core concepts and guided study checklist.',
                  content: resDescription.trim(),
                },
              ],
        },
        resFile
      );
      const wasEdit = Boolean(editingResourceId);
      resetResourceForm();
      setFeedback(wasEdit ? 'Learning media updated.' : 'Learning media published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish resource.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (annTitle.trim().length < 3 || annSummary.trim().length < 5) {
      setErrorMsg('Enter announcement title and summary.');
      return;
    }
    setBusy(true);
    try {
      await adminCreateAnnouncement({
        title: annTitle.trim(),
        summary: annSummary.trim(),
        actionTab: annTab,
      });
      setAnnTitle('');
      setAnnSummary('');
      setFeedback('Announcement published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create announcement.');
    } finally {
      setBusy(false);
    }
  };

  const handleBroadcastNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (notifTitle.trim().length < 2 || notifMsg.trim().length < 2) {
      setErrorMsg('Enter notification title and message.');
      return;
    }
    setBusy(true);
    try {
      const sentCount = await adminBroadcastNotification({
        title: notifTitle.trim(),
        message: notifMsg.trim(),
        category: notifCat,
      });
      setNotifTitle('');
      setNotifMsg('');
      setFeedback(`Notification dispatched to ${sentCount} student(s).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send notification.');
    } finally {
      setBusy(false);
    }
  };

  const SUBTABS: { id: AdminSection; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'students', label: 'Students' },
    { id: 'scholarships', label: 'Scholarships' },
    { id: 'learning', label: 'Learning' },
    { id: 'applications', label: 'Applications' },
    { id: 'communications', label: 'Announcements & Alerts' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
              Administrator Dashboard
            </h1>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#3D52D5]/10 text-[#3D52D5] dark:text-[#8EC5FF]">
              {formatRoleLabel(profile.role)}
            </span>
          </div>
          <p className="text-sm text-[#7B8794] dark:text-slate-400 mt-0.5">
            Manage students, scholarships, learning resources, applications, and platform announcements.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleRefreshCatalog}
          className="min-h-[42px] px-4 rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Database className="w-4 h-4" aria-hidden="true" />
          <span>Refresh from Supabase</span>
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin management sections">
        {SUBTABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={section === tab.id}
            onClick={() => setSection(tab.id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold transition-colors ${
              section === tab.id
                ? 'bg-[#3D52D5] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#142B52] dark:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}

      {section === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
            <Users className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Registered Students</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.totalStudents}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
            <Award className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Published Scholarships</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.publishedScholarships} / {adminStats.totalScholarships}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
            <BookOpen className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Learning Modules</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.publishedResources} / {adminStats.totalResources}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
            <ClipboardList className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Applications</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.totalApplications ?? adminApplications.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
            <Megaphone className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Announcements</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.totalAnnouncements}
            </p>
          </div>
        </div>
      )}

      {section === 'students' && (
        <div className="space-y-4">
          {/* Registration Gate Control */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#142B52] dark:text-white">
                  New Student Registrations
                </h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                    authSettings.registrationsOpen
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {authSettings.registrationsOpen ? 'Open' : 'Paused'}
                </span>
              </div>
              <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-1">
                {authSettings.registrationsOpen
                  ? 'Students can currently create new accounts via email or Google sign-in.'
                  : 'New registrations are paused. Existing accounts can still sign in.'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy || !isSuperAdminRole(profile.role)}
              title={
                isSuperAdminRole(profile.role)
                  ? undefined
                  : 'Only a Super Admin can toggle student registrations.'
              }
              onClick={handleToggleRegistrations}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold shrink-0 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                authSettings.registrationsOpen
                  ? 'border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                  : 'bg-[#3D52D5] hover:bg-[#3144ba] text-white'
              }`}
            >
              {authSettings.registrationsOpen ? 'Pause Registrations' : 'Open Registrations'}
            </button>
          </div>

          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7B8794] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search student accounts"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name, email, institution, faculty, department, or state..."
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3D52D5]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by account status"
                value={studentStatusFilter}
                onChange={(e) => setStudentStatusFilter(e.target.value as 'all' | AccountStatus)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-xs font-medium text-[#142B52] dark:text-white"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
              <select
                aria-label="Filter by role"
                value={studentRoleFilter}
                onChange={(e) => setStudentRoleFilter(e.target.value as 'all' | 'student' | 'admin')}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-xs font-medium text-[#142B52] dark:text-white"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="admin">Administrators</option>
              </select>
              <span className="text-xs text-[#7B8794] dark:text-slate-400 tabular-nums px-1">
                {filteredStudents.length} of {adminStudents.length}
              </span>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${selectedStudent ? 'lg:grid-cols-3' : ''} gap-5 items-start`}>
            <div className={`${selectedStudent ? 'lg:col-span-2' : ''} bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800`}>
              {filteredStudents.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#7B8794]">
                  {adminStudents.length === 0
                    ? 'No registered students yet.'
                    : 'No accounts match your search and filter criteria.'}
                </div>
              ) : (
                filteredStudents.map((st) => {
                  const isSuspended = st.accountStatus === 'suspended';
                  const isSelected = selectedStudent?.uid === st.uid;
                  return (
                    <div
                      key={st.uid}
                      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-[#3D52D5]/5 dark:bg-[#3D52D5]/10' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#142B52] dark:text-white truncate">
                            {st.fullName}
                          </h3>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              isAdminRole(st.role)
                                ? 'bg-[#3D52D5]/10 text-[#3D52D5] dark:text-[#8EC5FF]'
                                : 'bg-slate-100 text-[#202B3C] dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {formatRoleLabel(st.role)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              isSuspended
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            }`}
                          >
                            {isSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </div>
                        <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-1 truncate">
                          {st.email} · {st.institution} · {st.department || 'General'} · {formatStudentLevel(st.academicLevel)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedStudentId(isSelected ? null : st.uid)}
                          className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#3D52D5] text-xs font-semibold text-[#142B52] dark:text-white"
                        >
                          {isSelected ? 'Hide Details' : 'View Details'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {selectedStudent && (
              <aside className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#142B52] dark:text-white">
                      {selectedStudent.fullName}
                    </h3>
                    <p className="text-xs text-[#7B8794] dark:text-slate-400 break-all">
                      {selectedStudent.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close student details"
                    onClick={() => setSelectedStudentId(null)}
                    className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-[#7B8794]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <dl className="grid grid-cols-1 gap-2.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Role</dt>
                    <dd className="font-semibold text-[#142B52] dark:text-white text-right">
                      {formatRoleLabel(selectedStudent.role)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Account Status</dt>
                    <dd className="font-semibold text-[#142B52] dark:text-white text-right capitalize">
                      {selectedStudent.accountStatus || 'active'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Phone</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right tabular-nums">
                      {selectedStudent.phoneNumber || 'Not provided'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Gender</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {selectedStudent.gender || 'Not specified'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">State of Origin</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {selectedStudent.stateOfOrigin || 'Not set'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Institution</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {selectedStudent.institution || 'Not set'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Faculty</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {selectedStudent.faculty || 'Not set'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Department</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {selectedStudent.department || 'Not set'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">Current Level</dt>
                    <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                      {formatStudentLevel(selectedStudent.academicLevel)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#7B8794] dark:text-slate-400">User ID</dt>
                    <dd className="font-mono text-[11px] text-[#7B8794] dark:text-slate-400 text-right break-all">
                      {selectedStudent.uid}
                    </dd>
                  </div>
                  {selectedStudent.createdAt && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#7B8794] dark:text-slate-400">Registered</dt>
                      <dd className="font-medium text-[#202B3C] dark:text-slate-200 text-right">
                        {new Date(selectedStudent.createdAt).toLocaleDateString()}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {canToggleAccountStatus(profile, selectedStudent) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleStudentStatus(selectedStudent)}
                      className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors ${
                        selectedStudent.accountStatus === 'suspended'
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                      }`}
                    >
                      {selectedStudent.accountStatus === 'suspended' ? (
                        <>
                          <UserCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Reactivate Account</span>
                        </>
                      ) : (
                        <>
                          <UserX className="w-4 h-4" aria-hidden="true" />
                          <span>Suspend Account</span>
                        </>
                      )}
                    </button>
                  )}

                  {canAssignAdminRole(profile, selectedStudent) ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleAdminRole(selectedStudent)}
                      className="w-full min-h-[42px] px-4 rounded-xl border border-[#3D52D5]/40 text-[#3D52D5] dark:text-[#8EC5FF] hover:bg-[#3D52D5]/10 text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
                    >
                      {selectedStudent.role === 'admin' ? (
                        <>
                          <ShieldOff className="w-4 h-4" aria-hidden="true" />
                          <span>Revoke Admin Role</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Assign Admin Role</span>
                        </>
                      )}
                    </button>
                  ) : (
                    !isSuperAdminRole(profile.role) &&
                    selectedStudent.uid !== profile.uid && (
                      <p className="text-[11px] text-[#7B8794] dark:text-slate-400 leading-relaxed">
                        Only the Super Admin can assign or revoke administrator roles.
                      </p>
                    )
                  )}

                  {selectedStudent.uid === profile.uid && (
                    <p className="text-[11px] text-[#7B8794] dark:text-slate-400 leading-relaxed">
                      This is your current account. Manage it from Profile and Settings.
                    </p>
                  )}
                </div>
              </aside>
            )}
          </div>
        </div>
      )}

      {section === 'scholarships' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveScholarship}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
                <span>{editingScholarshipId ? 'Edit Scholarship' : 'Add Scholarship'}</span>
              </h2>
              {editingScholarshipId && (
                <button
                  type="button"
                  onClick={resetScholarshipForm}
                  className="text-xs font-medium text-[#7B8794] hover:text-[#142B52]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              type="text"
              value={schTitle}
              onChange={(e) => setSchTitle(e.target.value)}
              placeholder="Scholarship Title"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="text"
              value={schSponsor}
              onChange={(e) => setSchSponsor(e.target.value)}
              placeholder="Sponsor / Organization"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Category"
                value={schCategory}
                onChange={(e) => setSchCategory(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                <option value="Undergraduate">Undergraduate</option>
                <option value="STEM">STEM</option>
                <option value="Leadership">Leadership</option>
                <option value="Research">Research</option>
              </select>
              <select
                aria-label="Eligibility Level"
                value={schLevel}
                onChange={(e) => setSchLevel(e.target.value as AcademicLevel | 'All Levels')}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                <option value="Undergraduate">Undergraduate</option>
                <option value="High School">High School</option>
                <option value="Postgraduate">Postgraduate</option>
                <option value="Doctoral">Doctoral</option>
                <option value="All Levels">All Levels</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={schLocation}
                onChange={(e) => setSchLocation(e.target.value)}
                placeholder="Location"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
              <input
                type="date"
                aria-label="Application deadline"
                value={schDeadline}
                onChange={(e) => setSchDeadline(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
            </div>
            <input
              type="text"
              value={schAmount}
              onChange={(e) => setSchAmount(e.target.value)}
              placeholder="Award Value"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="url"
              value={schUrl}
              onChange={(e) => setSchUrl(e.target.value)}
              placeholder="Official Application URL"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <textarea
              rows={3}
              value={schSummary}
              onChange={(e) => setSchSummary(e.target.value)}
              placeholder="Description"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <textarea
              rows={2}
              value={schElig}
              onChange={(e) => setSchElig(e.target.value)}
              placeholder="Eligibility requirements (one per line)"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={schMinGpa}
                onChange={(e) => setSchMinGpa(e.target.value)}
                placeholder="Min GPA (e.g. 3.5)"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
              <input
                type="text"
                value={schMajors}
                onChange={(e) => setSchMajors(e.target.value)}
                placeholder="Majors (comma-separated)"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7B8794] mb-1">
                Scholarship Banner Image (optional)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setSchBannerFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-[#7B8794] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#3D52D5]/10 file:text-[#3D52D5]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 items-center">
              <select
                aria-label="Publication status"
                value={schStatus}
                onChange={(e) => setSchStatus(e.target.value as PublicationStatus)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
              <label className="inline-flex items-center gap-2 text-xs text-[#202B3C] dark:text-slate-200 px-2">
                <input
                  type="checkbox"
                  checked={schFeatured}
                  onChange={(e) => setSchFeatured(e.target.checked)}
                />
                <span>Featured</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {busy ? 'Saving...' : editingScholarshipId ? 'Update Scholarship' : 'Save Scholarship'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {scholarships.map((item) => {
              const isPublished = (item.publicationStatus ?? 'published') === 'published';
              return (
                <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                      {item.category} · {isPublished ? 'Published' : 'Draft'} · Due {formatDeadlineLabel(item.deadline)}
                    </p>
                    <h3 className="text-sm font-semibold text-[#142B52] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#7B8794] dark:text-slate-400">{item.provider}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditingScholarship(item)}
                      aria-label={`Edit ${item.title}`}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#142B52] dark:text-white inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        adminToggleScholarshipStatus(item.id, isPublished ? 'draft' : 'published')
                      }
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#142B52] dark:text-white"
                    >
                      {isPublished ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.title}`}
                      onClick={() => adminDeleteScholarship(item.id)}
                      className="min-w-[38px] min-h-[38px] rounded-lg border border-red-200 dark:border-red-900 text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'learning' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveResource}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
                <span>{editingResourceId ? 'Edit Learning Resource' : 'Add Learning Resource'}</span>
              </h2>
              {editingResourceId && (
                <button
                  type="button"
                  onClick={resetResourceForm}
                  className="text-xs font-medium text-[#7B8794] hover:text-[#142B52]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              type="text"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Video, Illustration, or Course Title"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="text"
              value={resInstructor}
              onChange={(e) => setResInstructor(e.target.value)}
              placeholder="Instructor / Source (e.g. Khan Academy)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Resource type"
                value={resFormat}
                onChange={(e) => setResFormat(e.target.value as LearningResource['format'])}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                <option value="Video">Video</option>
                <option value="Picture">Picture / Diagram</option>
                <option value="Course">Course</option>
                <option value="Reading">Reading</option>
              </select>
              <input
                type="text"
                value={resDuration}
                onChange={(e) => setResDuration(e.target.value)}
                placeholder="Duration (e.g. 12:30)"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Resource category"
                value={resCategory}
                onChange={(e) => setResCategory(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                {LEARNING_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="Scholarship Prep">Scholarship Prep</option>
                <option value="Academic Writing">Academic Writing</option>
                <option value="SDG & Leadership">SDG &amp; Leadership</option>
              </select>
              <input
                type="text"
                value={resLevel}
                onChange={(e) => setResLevel(e.target.value)}
                placeholder="Level (e.g. Beginner)"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
            </div>
            <input
              type="text"
              value={resSubject}
              onChange={(e) => setResSubject(e.target.value)}
              placeholder="Subject (e.g. Algebra, Python, Biology)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="url"
              value={resExistingUrl}
              onChange={(e) => setResExistingUrl(e.target.value)}
              placeholder="Video / Image / PDF URL (optional if uploading)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="url"
              value={resThumbnailUrl}
              onChange={(e) => setResThumbnailUrl(e.target.value)}
              placeholder="Thumbnail Image URL (auto-filled for YouTube)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <textarea
              rows={3}
              value={resDescription}
              onChange={(e) => setResDescription(e.target.value)}
              placeholder="Educational Description / Explanation"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#202B3C] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={resIsAvailable}
                  onChange={(e) => setResIsAvailable(e.target.checked)}
                />
                <span>Video / media is active and available</span>
              </label>
              {!resIsAvailable && (
                <input
                  type="text"
                  value={resUnavailableReason}
                  onChange={(e) => setResUnavailableReason(e.target.value)}
                  placeholder="Optional unavailable reason..."
                  className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-xs text-[#202B3C] dark:text-white"
                />
              )}
            </div>
            <div>
              <label className="block text-xs text-[#7B8794] mb-1">
                Upload Media to Supabase Storage (Video, Picture, PDF — max 50 MB)
              </label>
              <input
                type="file"
                accept="application/pdf,video/mp4,video/webm,video/quicktime,image/png,image/jpeg,image/webp,text/plain"
                onChange={(e) => setResFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-[#7B8794] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#3D52D5]/10 file:text-[#3D52D5]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white text-sm font-semibold"
            >
              {busy ? 'Saving...' : editingResourceId ? 'Update Resource' : 'Publish Resource'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {learningResources.map((res) => (
              <div key={res.id} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                    {res.format} · {res.category} · {res.duration}
                  </p>
                  <h3 className="text-sm font-semibold text-[#142B52] dark:text-white">
                    {res.title}
                  </h3>
                  <p className="text-xs text-[#7B8794] dark:text-slate-400">
                    {res.instructor} · {res.lessons.length} lessons
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${res.title}`}
                    onClick={() => startEditingResource(res)}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#142B52] dark:text-white inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${res.title}`}
                    onClick={() => adminDeleteResource(res.id)}
                    className="min-w-[38px] min-h-[38px] rounded-lg border border-red-200 dark:border-red-900 text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'applications' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {adminApplications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#7B8794]">
              No scholarship applications have been submitted inside EduReach yet.
            </div>
          ) : (
            adminApplications.map((app) => (
              <div key={app.applicationId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                    {app.scholarshipTitle || app.scholarshipId}
                  </p>
                  <h3 className="text-sm font-semibold text-[#142B52] dark:text-white">
                    {app.applicantName || app.userId} ({app.applicantEmail || 'Student'})
                  </h3>
                  {app.statement && (
                    <p className="text-xs text-[#7B8794] dark:text-slate-400 mt-1 line-clamp-2">
                      {app.statement}
                    </p>
                  )}
                </div>
                <select
                  aria-label={`Application status for ${app.applicantName || app.userId}`}
                  value={app.applicationStatus}
                  onChange={(e) =>
                    adminUpdateApplicationStatus(app, e.target.value as ApplicationStatus)
                  }
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-xs font-semibold text-[#142B52] dark:text-white shrink-0"
                >
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'communications' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateAnnouncement}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
              <span>Publish Announcement</span>
            </h2>
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement Title"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <textarea
              rows={3}
              value={annSummary}
              onChange={(e) => setAnnSummary(e.target.value)}
              placeholder="Announcement Summary"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <select
              aria-label="Target section"
              value={annTab}
              onChange={(e) => setAnnTab(e.target.value as 'home' | 'scholarships' | 'learning')}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            >
              <option value="scholarships">Link to Scholarships</option>
              <option value="learning">Link to Learning</option>
              <option value="home">Link to Home</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] disabled:opacity-60 text-white text-sm font-semibold"
            >
              Publish Announcement
            </button>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#142B52] dark:text-white truncate">
                    {a.title}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete announcement ${a.title}`}
                    onClick={() => adminDeleteAnnouncement(a.id)}
                    className="text-red-600 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={handleBroadcastNotification}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3 self-start"
          >
            <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
              <span>Send Student Notification</span>
            </h2>
            <input
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="Notification Title"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <select
              aria-label="Notification category"
              value={notifCat}
              onChange={(e) => setNotifCat(e.target.value as StudentNotification['category'])}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            >
              <option value="scholarship">Scholarship Update</option>
              <option value="deadline">Deadline Reminder</option>
              <option value="learning">New Learning Resource</option>
              <option value="announcement">Announcement</option>
            </select>
            <textarea
              rows={3}
              value={notifMsg}
              onChange={(e) => setNotifMsg(e.target.value)}
              placeholder="Notification Message"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] disabled:opacity-60 text-white text-sm font-semibold"
            >
              Dispatch Notification
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
