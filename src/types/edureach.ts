export type AcademicLevel = 'High School' | 'Undergraduate' | 'Postgraduate' | 'Doctoral';

export type MainTab = 'home' | 'scholarships' | 'learning' | 'profile';

export type ScreenOverlay =
  | { type: 'none' }
  | { type: 'scholarship-detail'; scholarshipId: string }
  | { type: 'saved-scholarships' }
  | { type: 'learning-detail'; resourceId: string }
  | { type: 'notifications' }
  | { type: 'settings' }
  | { type: 'edit-profile' }
  | { type: 'help-support' }
  | { type: 'about-edureach' };

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  institution: string;
  courseOfStudy: string;
  academicLevel: AcademicLevel;
  photoUrl: string;
  notificationsEnabled: boolean;
  isDemoUser?: boolean;
}

export interface Scholarship {
  id: string;
  initials: string;
  title: string;
  provider: string;
  category: 'STEM' | 'Leadership' | 'Research' | 'Undergraduate' | 'Global Exchange';
  fundingType: 'Full Tuition + Stipend' | 'Tuition Waiver' | 'Research Grant' | 'Partial Funding';
  amount: string;
  deadline: string;
  academicLevel: AcademicLevel | 'All Levels';
  country: string;
  summary: string;
  eligibility: string[];
  officialUrl: string;
  featured: boolean;
}

export interface LessonItem {
  id: string;
  title: string;
  duration: string;
  type: 'video' | 'reading' | 'quiz';
  summary: string;
  content: string;
}

export interface LearningResource {
  id: string;
  title: string;
  category: 'Scholarship Prep' | 'Computer Science' | 'Academic Writing' | 'SDG & Leadership' | 'Mathematics';
  format: 'Course' | 'Reading' | 'Video';
  levelLabel: string;
  duration: string;
  instructor: string;
  description: string;
  lessons: LessonItem[];
}

export interface LearningProgressMap {
  [resourceId: string]: string[];
}

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  actionTab: MainTab;
}

export interface StudentNotification {
  id: string;
  title: string;
  message: string;
  category: 'scholarship' | 'learning' | 'announcement';
  read: boolean;
  timeLabel: string;
}
