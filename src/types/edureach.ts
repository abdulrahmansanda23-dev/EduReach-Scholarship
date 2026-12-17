export type AcademicLevel = 'High School' | 'Undergraduate' | 'Postgraduate' | 'Doctoral';

export type StudentLevel = '100' | '200' | '300' | '400' | '500' | 'Other' | AcademicLevel;

export type UserRole = 'student' | 'admin' | 'super_admin';

export type AccountStatus = 'active' | 'suspended';

export interface AuthAppSettings {
  registrationsOpen: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export type MainTab = 'home' | 'scholarships' | 'learning' | 'profile' | 'admin';

export type PublicationStatus = 'draft' | 'published' | 'archived';

export type ApplicationStatus = 'submitted' | 'under_review' | 'accepted' | 'rejected';

export type ScreenOverlay =
  | { type: 'none' }
  | { type: 'scholarship-detail'; scholarshipId: string }
  | { type: 'saved-scholarships' }
  | { type: 'learning-detail'; resourceId: string }
  | { type: 'image-viewer'; resourceId: string }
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
  gender?: string;
  institution: string;
  department: string;
  faculty?: string;
  courseOfStudy: string;
  academicLevel: StudentLevel;
  stateOfOrigin: string;
  photoUrl: string;
  notificationsEnabled: boolean;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt?: string;
  updatedAt?: string;
  isDemoUser?: boolean;
}

export interface Scholarship {
  id: string;
  slug?: string;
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
  requirements?: string;
  officialUrl: string;
  imageUrl?: string;
  publicationStatus?: PublicationStatus;
  featured: boolean;
  minGpa?: number;
  eligibleMajors?: string[];
  createdAt?: string;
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
  slug?: string;
  title: string;
  subject?: string;
  category:
    | 'Computer Science'
    | 'Mathematics'
    | 'English Language'
    | 'Science and Technology'
    | 'Digital Skills'
    | 'Scholarship Prep'
    | 'Academic Writing'
    | 'SDG & Leadership'
    | string;
  format: 'Course' | 'Reading' | 'Video' | 'Picture';
  levelLabel: string;
  duration: string;
  instructor: string;
  description: string;
  thumbnailUrl?: string;
  resourceUrl?: string;
  fileType?: string;
  dateUploaded?: string;
  isAvailable?: boolean;
  unavailableReason?: string;
  uploadedBy?: string;
  publicationStatus?: PublicationStatus;
  lessons: LessonItem[];
  createdAt?: string;
}

export interface LearningProgressMap {
  [resourceId: string]: string[];
}

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  imageUrl?: string;
  publishedBy?: string;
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

export interface ScholarshipApplication {
  applicationId: string;
  userId: string;
  scholarshipId: string;
  scholarshipTitle?: string;
  applicantName?: string;
  applicantEmail?: string;
  applicationStatus: ApplicationStatus;
  statement?: string;
  documentUrl?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface AdminDashboardStats {
  totalStudents: number;
  totalScholarships: number;
  publishedScholarships: number;
  totalResources: number;
  publishedResources: number;
  totalAnnouncements: number;
  totalApplications?: number;
}
