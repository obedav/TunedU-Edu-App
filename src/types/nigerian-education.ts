import { ExamType, SubjectType } from './exam';

export type NigerianState =
  | 'Abia' | 'Adamawa' | 'Akwa Ibom' | 'Anambra' | 'Bauchi' | 'Bayelsa' | 'Benue'
  | 'Borno' | 'Cross River' | 'Delta' | 'Ebonyi' | 'Edo' | 'Ekiti' | 'Enugu'
  | 'FCT' | 'Gombe' | 'Imo' | 'Jigawa' | 'Kaduna' | 'Kano' | 'Katsina' | 'Kebbi'
  | 'Kogi' | 'Kwara' | 'Lagos' | 'Nasarawa' | 'Niger' | 'Ogun' | 'Ondo' | 'Osun'
  | 'Oyo' | 'Plateau' | 'Rivers' | 'Sokoto' | 'Taraba' | 'Yobe' | 'Zamfara';

export type LocalLanguage = 'en' | 'ha' | 'ig' | 'yo';

export type SchoolTerm = 'first' | 'second' | 'third';

export type ExamSession = 'may_june' | 'nov_dec' | 'internal' | 'external';

export interface AcademicCalendar {
  academicYear: string; // e.g., "2024/2025"
  terms: {
    first: {
      startDate: Date;
      endDate: Date;
      examPeriod: { start: Date; end: Date };
    };
    second: {
      startDate: Date;
      endDate: Date;
      examPeriod: { start: Date; end: Date };
    };
    third: {
      startDate: Date;
      endDate: Date;
      examPeriod: { start: Date; end: Date };
    };
  };
  examSchedule: {
    [K in ExamType]: {
      registrationPeriod: { start: Date; end: Date };
      examPeriod: { start: Date; end: Date };
      resultRelease: Date;
      sessions: ExamSession[];
    };
  };
  holidays: Array<{
    name: string;
    startDate: Date;
    endDate: Date;
    type: 'national' | 'religious' | 'academic';
  }>;
}

export interface RegionalCurriculum {
  state: NigerianState;
  variations: {
    mandatoryLocalLanguage?: LocalLanguage;
    additionalSubjects?: SubjectType[];
    culturalStudies?: string[];
    localHistoryTopics?: string[];
  };
  examPreferences: {
    popularUniversities: string[];
    commonCareerPaths: string[];
    regionalSpecializations: string[];
  };
}

export interface SchoolProfile {
  schoolCode: string;
  name: string;
  state: NigerianState;
  localGovernmentArea: string;
  type: 'public' | 'private' | 'federal';
  level: 'primary' | 'secondary' | 'tertiary';
  accreditation: {
    waec: boolean;
    neco: boolean;
    jamb: boolean;
  };
  languages: LocalLanguage[];
  specializations?: string[];
  establishedYear?: number;
}

export interface TeacherDashboard {
  teacherId: string;
  schoolCode: string;
  subjects: SubjectType[];
  classes: Array<{
    classId: string;
    name: string; // e.g., "SS3A", "JSS2B"
    students: number;
    examType: ExamType;
  }>;
  analytics: {
    totalStudents: number;
    activeToday: number;
    averagePerformance: number;
    subjectPerformance: Record<SubjectType, {
      averageScore: number;
      studentsCount: number;
      improvementRate: number;
    }>;
  };
  studyGroups: StudyGroup[];
}

export interface ParentDashboard {
  parentId: string;
  children: Array<{
    studentId: string;
    name: string;
    school: string;
    class: string;
    examType: ExamType;
    performance: {
      currentGrade: string;
      subjects: Record<SubjectType, {
        score: number;
        grade: string;
        rank: number;
        improvement: 'up' | 'down' | 'stable';
      }>;
    };
  }>;
  notifications: Array<{
    id: string;
    type: 'achievement' | 'concern' | 'reminder' | 'exam_update';
    message: string;
    studentId: string;
    timestamp: Date;
    read: boolean;
  }>;
}

export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  examType: ExamType;
  subjects: SubjectType[];
  createdBy: string; // teacher or student ID
  members: Array<{
    userId: string;
    role: 'leader' | 'member' | 'teacher';
    joinedAt: Date;
    status: 'active' | 'inactive';
  }>;
  activities: Array<{
    id: string;
    type: 'quiz' | 'discussion' | 'challenge' | 'study_session';
    title: string;
    description: string;
    scheduledDate?: Date;
    participants: string[];
    results?: any;
  }>;
  settings: {
    isPublic: boolean;
    allowInvites: boolean;
    maxMembers: number;
    requireApproval: boolean;
  };
  stats: {
    totalMembers: number;
    activeMembers: number;
    completedActivities: number;
    averagePerformance: number;
  };
}

export interface PeerChallenge {
  id: string;
  title: string;
  description: string;
  examType: ExamType;
  subject: SubjectType;
  challengeType: 'speed' | 'accuracy' | 'endurance' | 'knowledge';
  createdBy: string;
  participants: Array<{
    userId: string;
    score: number;
    timeSpent: number;
    completedAt?: Date;
    rank?: number;
  }>;
  rules: {
    timeLimit?: number; // minutes
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    passingScore?: number;
  };
  prizes: {
    winner: string[];
    participation: string[];
  };
  startDate: Date;
  endDate: Date;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
}

export interface SuccessStory {
  id: string;
  studentName: string;
  school?: string;
  state: NigerianState;
  examType: ExamType;
  year: number;
  achievement: {
    score: number;
    maxScore: number;
    rank?: number;
    university?: string;
    course?: string;
  };
  story: string;
  tips: string[];
  studyPlan: {
    duration: number; // months
    dailyHours: number;
    focusSubjects: SubjectType[];
    strategies: string[];
  };
  verified: boolean;
  likes: number;
  comments: Array<{
    userId: string;
    message: string;
    timestamp: Date;
  }>;
}

export interface MotivationalContent {
  id: string;
  type: 'quote' | 'story' | 'tip' | 'reminder';
  title: string;
  content: string;
  examType?: ExamType;
  targetAudience: 'all' | 'struggling' | 'high_performers' | 'exam_season';
  language: LocalLanguage;
  author?: string;
  tags: string[];
  effectiveness: {
    views: number;
    likes: number;
    shares: number;
    helpfulVotes: number;
  };
}

export interface ExamStressSupport {
  id: string;
  type: 'breathing_exercise' | 'meditation' | 'time_management' | 'confidence_building';
  title: string;
  description: string;
  duration: number; // minutes
  instructions: string[];
  videoUrl?: string;
  audioUrl?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  benefits: string[];
  whenToUse: string[];
  language: LocalLanguage;
}

export interface MockExamSimulation {
  id: string;
  examType: ExamType;
  name: string;
  description: string;
  isOfficial: boolean; // Official JAMB/WAEC/NECO mock
  questions: Array<{
    id: string;
    subject: SubjectType;
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
    year?: number;
  }>;
  settings: {
    duration: number;
    questionsPerSubject: number;
    subjects: SubjectType[];
    randomizeQuestions: boolean;
    showImmediateFeedback: boolean;
  };
  analytics: {
    totalAttempts: number;
    averageScore: number;
    passRate: number;
    subjectDifficulty: Record<SubjectType, number>;
  };
}

export interface EducationalPartnership {
  id: string;
  name: string;
  type: 'school' | 'university' | 'government' | 'private_organization';
  state?: NigerianState;
  services: Array<{
    type: 'content' | 'training' | 'certification' | 'scholarship' | 'mentorship';
    description: string;
    eligibility: string[];
    benefits: string[];
    contactInfo: {
      email?: string;
      phone?: string;
      website?: string;
    };
  }>;
  isActive: boolean;
  startDate: Date;
  endDate?: Date;
}

export interface CulturalCalendar {
  events: Array<{
    name: string;
    date: Date;
    type: 'religious' | 'cultural' | 'national';
    description: string;
    studyImpact: 'minimal' | 'moderate' | 'significant';
    recommendations: string[];
  }>;
  studyAdaptations: Array<{
    period: string;
    adjustment: string;
    reason: string;
  }>;
}