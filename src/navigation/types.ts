import { ExamType } from '../types/exam';

export type AuthStackParamList = {
  Onboarding: undefined;
  ExamSelection: undefined;
  Login: { redirectTo?: keyof MainStackParamList };
  Register: { selectedExam?: ExamType };
  GuestMode: { selectedExam: ExamType };
};

export type MainStackParamList = {
  Dashboard: undefined;
  ExamHome: { examType: ExamType };
  SubjectList: { examType: ExamType };
  TopicSelection: {
    examType: ExamType;
    subjectId: string;
    subjectName: string;
  };
  Quiz: {
    examType: ExamType;
    subjectId: string;
    topicId?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    sessionType: 'practice' | 'mock_exam' | 'topic_test' | 'timed_practice';
  };
  Result: {
    sessionId: string;
    examType: ExamType;
    score: number;
    totalQuestions: number;
  };
  Progress: { examType?: ExamType };
  Subscription: { feature?: string };
  Profile: undefined;
};

export type RootStackParamList = AuthStackParamList & MainStackParamList;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}