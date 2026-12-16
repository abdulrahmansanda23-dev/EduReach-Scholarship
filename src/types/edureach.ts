export type AcademicLevel = 'High School' | 'Undergraduate' | 'Postgraduate' | 'Doctoral';

export type UserRole = 'student' | 'admin';

export type MainTab = 'home' | 'scholarships' | 'learning' | 'profile' | 'admin';

export type PublicationStatus = 'draft' | 'published' | 'archived';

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
  department: string;
  courseOfStudy: string;
  academicLevel: AcademicLevel;
  stateOfOrigin: string;
  photoUrl: string;
  notificationsEnabled: boolean;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
  isDemoUser?: boolean;
}

export interface Scholarship {
  id: string;
  initials: string;
  title: string;
  provider: string;
  category: 'STEM' | 'Leadership' | 'Research' | 'Undergraduate' | 'Global Exchange' | string;
  fundingType: 'Full Tuition + Stipend' | 'Tuition Waiver' | 'Research Grant' | 'Partial Funding' | string;
  amount: string;
  openingDate?: string;
  deadline: string;
  academicLevel: AcademicLevel | 'All Levels';
  country: string;
  summary: string;
  eligibility: string[];
  officialUrl: string;
  imageUrl?: string;
  publicationStatus?: PublicationStatus;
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
  category:
    | 'Scholarship Prep'
    | 'Computer Science'
    | 'Academic Writing'
    | 'SDG & Leadership'
    | 'Mathematics'
    | string;
  format: 'Course' | 'Reading' | 'Video';
  levelLabel: string;
  duration: string;
  instructor: string;
  description: string;
  thumbnailUrl?: string;
  resourceUrl?: string;
  publicationStatus?: PublicationStatus;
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
  actionTab: 'home' | 'scholarships' | 'learning';
  publicationStatus?: 'draft' | 'published';
}

export interface StudentNotification {
  id: string;
  title: string;
  message: string;
  category: 'scholarship' | 'deadline' | 'learning' | 'announcement' | 'account';
  read: boolean;
  timeLabel: string;
}

export interface AdminDashboardStats {
  totalStudents: number;
  totalScholarships: number;
  publishedScholarships: number;
  totalResources: number;
  publishedResources: number;
  totalAnnouncements: number;
}
