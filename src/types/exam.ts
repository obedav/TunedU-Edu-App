export type ExamType = 'JAMB' | 'WAEC' | 'NECO';

export type SubjectType =
  | 'Mathematics'
  | 'English Language'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'Economics'
  | 'Government'
  | 'Literature in English'
  | 'Geography'
  | 'History'
  | 'Agricultural Science'
  | 'Commerce'
  | 'Accounting'
  | 'Further Mathematics'
  | 'Computer Studies'
  | 'Civic Education'
  | 'Technical Drawing'
  | 'Food and Nutrition'
  | 'Health Education'
  | 'Visual Arts'
  | 'Music'
  | 'French'
  | 'Arabic'
  | 'Hausa'
  | 'Igbo'
  | 'Yoruba';

export interface Question {
  id: string;
  examType: ExamType;
  subject: SubjectType;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  year?: number;
  difficulty: 'easy' | 'medium' | 'hard';
  topic?: string;
}

export interface ExamSession {
  id: string;
  examType: ExamType;
  subjects: SubjectType[];
  questions: Question[];
  duration: number; // in minutes
  totalQuestions: number;
  questionsPerSubject?: number;
}

export interface UserAnswer {
  questionId: string;
  selectedAnswer: number;
  timeSpent: number; // in seconds
  isCorrect: boolean;
}

export interface ExamResult {
  id: string;
  sessionId: string;
  userId: string;
  examType: ExamType;
  subjects: SubjectType[];
  answers: UserAnswer[];
  score: number;
  percentage: number;
  timeSpent: number;
  completedAt: Date;
  subjectScores: Record<SubjectType, {
    correct: number;
    total: number;
    percentage: number;
  }>;
}

export interface ExamConfig {
  [key in ExamType]: {
    totalQuestions: number;
    duration: number; // in minutes
    subjects: SubjectType[];
    passingScore: number;
    questionsPerSubject?: number;
  };
}