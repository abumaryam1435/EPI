
export enum UserRole {
  SUPERVISOR = 'supervisor',
  INSTITUTION = 'institution',
  TEACHER = 'teacher', 
  IMMUNIZATION = 'immunization',
}

export interface User {
  id: number;
  name: string;
  role: UserRole;
  updatedAt?: number;
  pin?: string;
  state?: string; // New: State/Province
  population?: { [year: number]: number }; // New: Population per year
}

export interface MonthlyReport {
  id: number;
  institutionId: number;
  year: number;
  month: number; // 1-12
  entryPerson: string; // This is 'Name of Recorder'
  updatedAt: number;
  
  // Index signature to allow any string key for the dynamic form fields
  [key: string]: any;
}


export interface DeletedItem {
  id: number;
  type: 'user' | 'report' | 'student' | 'halaqa' | 'evaluation' | 'maghrib_attendance';
  timestamp: number;
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
}

export enum AbsenceReason {
  WITH_EXCUSE = 'with_excuse',
  WITHOUT_EXCUSE = 'without_excuse',
}

export enum EvaluationType {
  MEMORIZATION = 'memorization',
  REVIEW = 'review',
}

export enum PerformanceLevel {
  EXCELLENT = 'excellent',
  VERY_GOOD = 'very_good',
  GOOD = 'good',
  ACCEPTABLE = 'acceptable',
  WEAK = 'weak',
  ONE_ERROR = 'one_error',
  TWO_ERRORS = 'two_errors',
  THREE_ERRORS = 'three_errors',
  FOUR_ERRORS = 'four_errors',
  FIVE_ERRORS = 'five_errors',
  MORE_THAN_FIVE_ERRORS = 'more_than_five_errors',
}

export enum PeriodicReviewStatus {
  EXCELLENT = 'excellent',
  VERY_GOOD = 'very_good',
  GOOD = 'good',
  ACCEPTABLE = 'acceptable',
  WEAK = 'weak',
}

export interface Halaqa {
    id: number;
    name: string;
    institutionId: number;
}

export interface Student {
    id: number;
    name: string;
    halaqaId: number;
}

export interface Evaluation {
  id: number;
  studentId: number;
  halaqaId: number;
  institutionId?: number;
  weekNumber: number;
  attendance: AttendanceStatus;
  absenceReason?: AbsenceReason;
  evaluationType?: EvaluationType;
  pages?: number;
  fromAyah?: number;
  toAyah?: number;
  surahs?: string[];
  performance?: PerformanceLevel;
  periodicReview?: PeriodicReviewStatus;
  notes?: string;
  updatedAt?: number;
}

export enum MaghribAttendanceStatus {
  ABSENT = 'absent',
  EXCUSED = 'excused',
}

export interface MaghribAttendance {
  id: number;
  studentId: number;
  weekNumber: number;
  status: MaghribAttendanceStatus;
  updatedAt?: number;
}

export interface FullBackupData {
  users: User[];
  reports: MonthlyReport[];
  students: Student[];
  halaqas: Halaqa[];
  evaluations: Evaluation[];
  maghribAttendances?: MaghribAttendance[];
  deletedItems?: DeletedItem[];
  customLogo: string | null;
  supervisorPassword?: string;
  maghribPassword?: string;
  immunizationPassword?: string;
  appName?: string;
  firebaseConfig?: any; 
  configUpdatedAt?: number; 
  isDistributable?: boolean;
  isPublishedConnected?: boolean;
}
