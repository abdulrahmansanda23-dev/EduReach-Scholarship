import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Megaphone,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import {
  AcademicLevel,
  LearningResource,
  PublicationStatus,
  StudentNotification,
} from '../types/edureach';
import { formatDeadlineLabel } from '../utils/edureachLogic';

type AdminSection = 'overview' | 'students' | 'scholarships' | 'learning' | 'communications';

export const AdminDashboard: React.FC = () => {
  const {
    profile,
    scholarships,
    learningResources,
    announcements,
    adminStats,
    adminStudents,
    loadAdminDashboard,
    adminUpsertScholarship,
    adminToggleScholarshipStatus,
    adminDeleteScholarship,
    adminUpsertResource,
    adminDeleteResource,
    adminCreateAnnouncement,
    adminDeleteAnnouncement,
    adminBroadcastNotification,
  } = useEduReach();

  const [section, setSection] = useState<AdminSection>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Scholarship form state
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

  // New Learning Resource form state
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState('Computer Science');
  const [resFormat, setResFormat] = useState<LearningResource['format']>('Course');
  const [resInstructor, setResInstructor] = useState('');
  const [resDuration, setResDuration] = useState('2h 00m');
  const [resDescription, setResDescription] = useState('');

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

  if (profile.role !== 'admin') {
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

  const handleCreateScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (schTitle.trim().length < 3 || schSponsor.trim().length < 2 || schSummary.trim().length < 10) {
      setErrorMsg('Provide scholarship title, sponsor, and at least 10 characters in description.');
      return;
    }
    try {
      await adminUpsertScholarship({
        id: '',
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
        publicationStatus: schStatus,
        featured: false,
      });
      setSchTitle('');
      setSchSponsor('');
      setSchSummary('');
      setFeedback('Scholarship record saved and synced.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save scholarship.');
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (resTitle.trim().length < 3 || resInstructor.trim().length < 2 || resDescription.trim().length < 10) {
      setErrorMsg('Provide module title, instructor, and description.');
      return;
    }
    try {
      await adminUpsertResource({
        id: '',
        title: resTitle.trim(),
        category: resCategory,
        format: resFormat,
        levelLabel: 'Beginner',
        duration: resDuration.trim(),
        instructor: resInstructor.trim(),
        description: resDescription.trim(),
        publicationStatus: 'published',
        lessons: [
          {
            id: `l-${Date.now()}`,
            title: `${resTitle.trim()} — Lesson 1`,
            duration: '25 min',
            type: resFormat === 'Video' ? 'video' : 'reading',
            summary: 'Core concepts and guided study checklist.',
            content: resDescription.trim(),
          },
        ],
      });
      setResTitle('');
      setResInstructor('');
      setResDescription('');
      setFeedback('Learning resource published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish resource.');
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
    }
  };

  const SUBTABS: { id: AdminSection; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'students', label: 'Students' },
    { id: 'scholarships', label: 'Scholarships' },
    { id: 'learning', label: 'Learning' },
    { id: 'communications', label: 'Announcements & Alerts' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142B52] dark:text-white">
            Administrator Dashboard
          </h1>
          <p className="text-sm text-[#7B8794] dark:text-slate-400">
            Manage students, scholarships, learning resources, and platform announcements.
          </p>
        </div>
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
            <Megaphone className="w-5 h-5 text-[#3D52D5] mb-2" aria-hidden="true" />
            <p className="text-xs text-[#7B8794] dark:text-slate-400">Announcements</p>
            <p className="text-2xl font-bold text-[#142B52] dark:text-white tabular-nums mt-1">
              {adminStats.totalAnnouncements}
            </p>
          </div>
        </div>
      )}

      {section === 'students' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {adminStudents.map((st) => (
            <div key={st.uid} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#142B52] dark:text-white">
                  {st.fullName}
                </h2>
                <p className="text-xs text-[#7B8794] dark:text-slate-400">
                  {st.email} · {st.institution} · {st.department || 'General'} · {st.courseOfStudy}
                </p>
              </div>
              <span className="text-xs font-medium text-[#3D52D5] dark:text-[#8EC5FF]">
                {st.academicLevel} · {st.stateOfOrigin || 'Nigeria'}
              </span>
            </div>
          ))}
        </div>
      )}

      {section === 'scholarships' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateScholarship}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3 self-start"
          >
            <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
              <span>Add Scholarship</span>
            </h2>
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
            <select
              aria-label="Publication status"
              value={schStatus}
              onChange={(e) => setSchStatus(e.target.value as PublicationStatus)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-sm font-semibold"
            >
              Save Scholarship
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
            onSubmit={handleCreateResource}
            className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3 self-start"
          >
            <h2 className="text-base font-semibold text-[#142B52] dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#3D52D5]" aria-hidden="true" />
              <span>Add Learning Resource</span>
            </h2>
            <input
              type="text"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Module Title"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <input
              type="text"
              value={resInstructor}
              onChange={(e) => setResInstructor(e.target.value)}
              placeholder="Instructor Name"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Resource type"
                value={resFormat}
                onChange={(e) => setResFormat(e.target.value as LearningResource['format'])}
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              >
                <option value="Course">Course</option>
                <option value="Reading">Reading</option>
                <option value="Video">Video</option>
              </select>
              <input
                type="text"
                value={resDuration}
                onChange={(e) => setResDuration(e.target.value)}
                placeholder="Duration"
                className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
              />
            </div>
            <input
              type="text"
              value={resCategory}
              onChange={(e) => setResCategory(e.target.value)}
              placeholder="Category"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <textarea
              rows={3}
              value={resDescription}
              onChange={(e) => setResDescription(e.target.value)}
              placeholder="Resource Description"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F5F7FA] dark:bg-slate-800 text-sm text-[#202B3C] dark:text-white"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-sm font-semibold"
            >
              Publish Resource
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
                <button
                  type="button"
                  aria-label={`Delete ${res.title}`}
                  onClick={() => adminDeleteResource(res.id)}
                  className="min-w-[38px] min-h-[38px] rounded-lg border border-red-200 dark:border-red-900 text-red-600 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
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
              className="w-full min-h-[44px] rounded-xl bg-[#3D52D5] hover:bg-[#3144ba] text-white text-sm font-semibold"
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
              className="w-full min-h-[44px] rounded-xl bg-[#142B52] hover:bg-[#1d3b6f] text-white text-sm font-semibold"
            >
              Dispatch Notification
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
