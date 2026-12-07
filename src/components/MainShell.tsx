import React from 'react';
import {
  Award,
  Bell,
  Bookmark,
  BookOpen,
  GraduationCap,
  Home,
  Settings,
  User,
} from 'lucide-react';
import { useEduReach } from '../context/EduReachContext';
import { MainTab } from '../types/edureach';
import { HomeDashboard } from './HomeDashboard';
import { ScholarshipsModule } from './ScholarshipsModule';
import { LearningModule } from './LearningModule';
import { ProfileModule } from './ProfileModule';
import {
  AboutEduReachScreen,
  EditProfileScreen,
  HelpSupportScreen,
  LearningDetailScreen,
  NotificationsScreen,
  SavedScholarshipsScreen,
  ScholarshipDetailScreen,
  SettingsScreen,
} from './DetailAndUtilityScreens';

const NAV_ITEMS: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scholarships', label: 'Scholarships', icon: Award },
  { id: 'learning', label: 'Learning', icon: BookOpen },
  { id: 'profile', label: 'Profile', icon: User },
];

export const MainShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    overlay,
    setOverlay,
    notifications,
    savedScholarshipIds,
    profile,
  } = useEduReach();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNavClick = (tab: MainTab) => {
    setOverlay({ type: 'none' });
    setActiveTab(tab);
  };

  const renderMainContent = () => {
    if (overlay.type === 'scholarship-detail') {
      return <ScholarshipDetailScreen scholarshipId={overlay.scholarshipId} />;
    }
    if (overlay.type === 'saved-scholarships') {
      return <SavedScholarshipsScreen />;
    }
    if (overlay.type === 'learning-detail') {
      return <LearningDetailScreen resourceId={overlay.resourceId} />;
    }
    if (overlay.type === 'notifications') {
      return <NotificationsScreen />;
    }
    if (overlay.type === 'edit-profile') {
      return <EditProfileScreen />;
    }
    if (overlay.type === 'settings') {
      return <SettingsScreen />;
    }
    if (overlay.type === 'help-support') {
      return <HelpSupportScreen />;
    }
    if (overlay.type === 'about-edureach') {
      return <AboutEduReachScreen />;
    }

    if (activeTab === 'scholarships') return <ScholarshipsModule />;
    if (activeTab === 'learning') return <LearningModule />;
    if (activeTab === 'profile') return <ProfileModule />;
    return <HomeDashboard />;
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1324] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#142B52] text-white p-5 justify-between z-30">
        <div>
          <div className="flex items-center gap-3 px-2 py-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-[#4A90E2]" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight whitespace-nowrap">
              EduReach
            </span>
          </div>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = overlay.type === 'none' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#4A90E2] text-white'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-8 pt-6 border-t border-white/10 space-y-1.5">
            <button
              type="button"
              onClick={() => setOverlay({ type: 'saved-scholarships' })}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm transition-colors ${
                overlay.type === 'saved-scholarships'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Saved Awards</span>
              </span>
              <span className="text-xs tabular-nums text-[#8EC5FF]">
                {savedScholarshipIds.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOverlay({ type: 'notifications' })}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm transition-colors ${
                overlay.type === 'notifications'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span className="text-xs tabular-nums text-[#8EC5FF]">{unreadCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setOverlay({ type: 'settings' })}
              className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm transition-colors ${
                overlay.type === 'settings'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 px-2">
          <p className="text-xs font-medium text-white truncate">{profile.fullName}</p>
          <p className="text-[11px] text-slate-300 truncate">{profile.academicLevel}</p>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header (<15% height combined with bottom nav) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2 min-h-[44px] text-left"
        >
          <div className="w-8 h-8 rounded-lg bg-[#142B52] flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <span className="text-base font-bold text-[#142B52] dark:text-white whitespace-nowrap">
            EduReach
          </span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setOverlay({ type: 'notifications' })}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#142B52] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 text-[10px] font-bold bg-[#4A90E2] text-white rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {renderMainContent()}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (4 destinations) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = overlay.type === 'none' && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                isActive
                  ? 'text-[#142B52] dark:text-[#4A90E2] font-semibold'
                  : 'text-[#7B8794] dark:text-slate-400 font-medium'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${isActive ? 'text-[#4A90E2]' : ''}`}
                aria-hidden="true"
              />
              <span className="text-[11px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
