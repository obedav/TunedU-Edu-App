// Firestore Database Service for TunedU Multi-Exam Platform
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import analytics from '@react-native-firebase/analytics';
import { ExamType, SubjectType, Question, ExamResult } from '../../types/exam';

// Database Schema Interfaces
export interface QuestionDocument {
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
  subtopic?: string;

  // Nigerian curriculum mapping
  curriculumCode?: string;
  syllabusReference?: string;

  // Content management
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  reviewedBy?: string;
  reviewedAt?: Date;

  // Analytics
  timesAnswered: number;
  timesCorrect: number;
  averageTimeSpent: number; // seconds
  difficultyRating: number; // 1-5 based on user performance

  // Localization
  questionTranslations?: {
    [key in 'ha' | 'ig' | 'yo']?: string;
  };
  optionTranslations?: {
    [key in 'ha' | 'ig' | 'yo']?: string[];
  };
  explanationTranslations?: {
    [key in 'ha' | 'ig' | 'yo']?: string;
  };
}

export interface ExamSessionDocument {
  id: string;
  userId: string;
  examType: ExamType;
  subjects: SubjectType[];
  questionIds: string[];

  // Session configuration
  timeLimit: number; // minutes
  totalQuestions: number;
  questionsPerSubject?: number;

  // Session state
  status: 'active' | 'paused' | 'completed' | 'abandoned';
  startedAt: Date;
  completedAt?: Date;
  pausedAt?: Date;
  totalPauseTime: number; // seconds

  // Results
  answers: {
    questionId: string;
    selectedAnswer: number;
    timeSpent: number; // seconds
    isCorrect: boolean;
    answeredAt: Date;
  }[];

  score: number;
  percentage: number;
  subjectScores: {
    [key in SubjectType]?: {
      correct: number;
      total: number;
      percentage: number;
    };
  };

  // Analytics
  deviceInfo: {
    platform: string;
    appVersion: string;
    networkType?: string;
  };
}

export interface UserProgressDocument {
  userId: string;
  examType: ExamType;

  // Overall statistics
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  totalTimeSpent: number; // minutes
  totalExamsTaken: number;
  averageScore: number;
  bestScore: number;

  // Subject-wise progress
  subjectProgress: {
    [key in SubjectType]?: {
      questionsAnswered: number;
      correctAnswers: number;
      averageScore: number;
      bestScore: number;
      timeSpent: number;
      lastPracticed: Date;
      weakTopics: string[];
      strongTopics: string[];
      improvementRate: number; // percentage
    };
  };

  // Learning analytics
  learningPath: {
    currentLevel: 'beginner' | 'intermediate' | 'advanced';
    recommendedSubjects: SubjectType[];
    recommendedTopics: string[];
    nextMilestone: string;
    estimatedReadiness: number; // percentage
  };

  // Study streaks
  currentStreak: number; // days
  longestStreak: number; // days
  lastStudyDate: Date;
  studyGoals: {
    dailyQuestions: number;
    weeklyHours: number;
    targetScore: number;
    targetExamDate?: Date;
  };

  // Performance trends
  performanceTrend: {
    date: Date;
    score: number;
    questionsAnswered: number;
  }[];

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionDocument {
  userId: string;

  // Subscription details
  status: 'active' | 'expired' | 'cancelled' | 'trial';
  plan: 'free' | 'premium_monthly' | 'premium_yearly';
  startDate: Date;
  endDate: Date;

  // Payment information
  amount: number; // NGN
  currency: 'NGN';
  paymentMethod: 'paystack' | 'flutterwave' | 'google_play';
  transactionId?: string;

  // Usage limits
  questionsRemaining: number;
  examAccess: ExamType[];

  // Features
  adFree: boolean;
  offlineAccess: boolean;
  detailedAnalytics: boolean;
  prioritySupport: boolean;

  // Auto-renewal
  autoRenew: boolean;
  renewalDate?: Date;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface ContentMetadataDocument {
  examType: ExamType;
  subject: SubjectType;

  // Content statistics
  totalQuestions: number;
  questionsByDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  questionsByYear: {
    [year: number]: number;
  };

  // Topics structure
  topics: {
    name: string;
    subtopics: string[];
    questionCount: number;
  }[];

  // Curriculum alignment
  curriculumVersion: string;
  syllabusUrl?: string;
  lastUpdated: Date;

  // Quality metrics
  averageRating: number;
  reviewCount: number;
  accuracyScore: number; // based on user feedback
}

class FirestoreService {
  private static instance: FirestoreService;

  public static getInstance(): FirestoreService {
    if (!FirestoreService.instance) {
      FirestoreService.instance = new FirestoreService();
    }
    return FirestoreService.instance;
  }

  // Questions Management
  async getQuestions(
    examType: ExamType,
    subject: SubjectType,
    limit: number = 20,
    difficulty?: 'easy' | 'medium' | 'hard',
    topic?: string
  ): Promise<QuestionDocument[]> {
    try {
      let query = firestore()
        .collection('questions')
        .where('examType', '==', examType)
        .where('subject', '==', subject)
        .where('isActive', '==', true);

      if (difficulty) {
        query = query.where('difficulty', '==', difficulty);
      }

      if (topic) {
        query = query.where('topic', '==', topic);
      }

      const snapshot = await query.limit(limit).get();

      const questions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as QuestionDocument[];

      // Track question fetch
      await analytics().logEvent('questions_fetched', {
        exam_type: examType,
        subject,
        count: questions.length,
        difficulty: difficulty || 'all',
        topic: topic || 'all'
      });

      return questions;
    } catch (error) {
      console.error('Error fetching questions:', error);
      throw error;
    }
  }

  async getRandomQuestions(
    examType: ExamType,
    subjects: SubjectType[],
    questionsPerSubject: number
  ): Promise<QuestionDocument[]> {
    try {
      const allQuestions: QuestionDocument[] = [];

      for (const subject of subjects) {
        const questions = await this.getQuestions(examType, subject, questionsPerSubject * 2);

        // Randomly select questions
        const shuffled = questions.sort(() => 0.5 - Math.random());
        allQuestions.push(...shuffled.slice(0, questionsPerSubject));
      }

      return allQuestions;
    } catch (error) {
      console.error('Error fetching random questions:', error);
      throw error;
    }
  }

  // Exam Sessions Management
  async createExamSession(sessionData: Partial<ExamSessionDocument>): Promise<string> {
    try {
      const session: ExamSessionDocument = {
        id: '',
        status: 'active',
        startedAt: new Date(),
        totalPauseTime: 0,
        answers: [],
        score: 0,
        percentage: 0,
        subjectScores: {},
        deviceInfo: {
          platform: 'react-native',
          appVersion: '1.0.0'
        },
        ...sessionData
      } as ExamSessionDocument;

      const docRef = await firestore()
        .collection('examSessions')
        .add(session);

      // Track exam start
      await analytics().logEvent('exam_started', {
        exam_type: session.examType,
        subjects: session.subjects.join(','),
        total_questions: session.totalQuestions
      });

      return docRef.id;
    } catch (error) {
      console.error('Error creating exam session:', error);
      throw error;
    }
  }

  async updateExamSession(
    sessionId: string,
    updates: Partial<ExamSessionDocument>
  ): Promise<void> {
    try {
      await firestore()
        .collection('examSessions')
        .doc(sessionId)
        .update(updates);
    } catch (error) {
      console.error('Error updating exam session:', error);
      throw error;
    }
  }

  async completeExamSession(
    sessionId: string,
    finalAnswers: ExamSessionDocument['answers']
  ): Promise<ExamSessionDocument> {
    try {
      const sessionRef = firestore().collection('examSessions').doc(sessionId);
      const sessionDoc = await sessionRef.get();

      if (!sessionDoc.exists) {
        throw new Error('Exam session not found');
      }

      const session = sessionDoc.data() as ExamSessionDocument;

      // Calculate final scores
      const correctAnswers = finalAnswers.filter(answer => answer.isCorrect).length;
      const totalQuestions = finalAnswers.length;
      const percentage = (correctAnswers / totalQuestions) * 100;

      // Calculate subject scores
      const subjectScores: ExamSessionDocument['subjectScores'] = {};
      for (const subject of session.subjects) {
        const subjectAnswers = finalAnswers.filter(answer => {
          // Would need to join with questions to get subject
          return true; // Simplified for now
        });
        const subjectCorrect = subjectAnswers.filter(answer => answer.isCorrect).length;

        subjectScores[subject] = {
          correct: subjectCorrect,
          total: subjectAnswers.length,
          percentage: (subjectCorrect / subjectAnswers.length) * 100
        };
      }

      const completedSession: Partial<ExamSessionDocument> = {
        status: 'completed',
        completedAt: new Date(),
        answers: finalAnswers,
        score: correctAnswers,
        percentage,
        subjectScores
      };

      await sessionRef.update(completedSession);

      // Update user progress
      await this.updateUserProgress(session.userId, session.examType, {
        score: correctAnswers,
        totalQuestions,
        subjects: session.subjects,
        timeSpent: Math.floor((new Date().getTime() - session.startedAt.getTime()) / 60000) // minutes
      });

      // Track exam completion
      await analytics().logEvent('exam_completed', {
        exam_type: session.examType,
        score: correctAnswers,
        total_questions: totalQuestions,
        percentage,
        time_spent: Math.floor((new Date().getTime() - session.startedAt.getTime()) / 1000)
      });

      return { ...session, ...completedSession } as ExamSessionDocument;
    } catch (error) {
      console.error('Error completing exam session:', error);
      throw error;
    }
  }

  // User Progress Management
  async getUserProgress(userId: string, examType: ExamType): Promise<UserProgressDocument | null> {
    try {
      const doc = await firestore()
        .collection('userProgress')
        .doc(`${userId}_${examType}`)
        .get();

      if (!doc.exists) return null;

      return doc.data() as UserProgressDocument;
    } catch (error) {
      console.error('Error fetching user progress:', error);
      return null;
    }
  }

  async updateUserProgress(
    userId: string,
    examType: ExamType,
    sessionData: {
      score: number;
      totalQuestions: number;
      subjects: SubjectType[];
      timeSpent: number;
    }
  ): Promise<void> {
    try {
      const progressRef = firestore()
        .collection('userProgress')
        .doc(`${userId}_${examType}`);

      const existingDoc = await progressRef.get();
      const existing = existingDoc.exists ? existingDoc.data() as UserProgressDocument : null;

      const percentage = (sessionData.score / sessionData.totalQuestions) * 100;

      const updatedProgress: Partial<UserProgressDocument> = {
        userId,
        examType,
        totalQuestionsAnswered: (existing?.totalQuestionsAnswered || 0) + sessionData.totalQuestions,
        totalCorrectAnswers: (existing?.totalCorrectAnswers || 0) + sessionData.score,
        totalTimeSpent: (existing?.totalTimeSpent || 0) + sessionData.timeSpent,
        totalExamsTaken: (existing?.totalExamsTaken || 0) + 1,
        averageScore: existing?.averageScore
          ? ((existing.averageScore * existing.totalExamsTaken) + percentage) / (existing.totalExamsTaken + 1)
          : percentage,
        bestScore: Math.max(existing?.bestScore || 0, percentage),

        // Update study streak
        lastStudyDate: new Date(),
        currentStreak: this.calculateStreak(existing?.lastStudyDate, existing?.currentStreak || 0),
        longestStreak: Math.max(
          existing?.longestStreak || 0,
          this.calculateStreak(existing?.lastStudyDate, existing?.currentStreak || 0)
        ),

        // Add performance trend
        performanceTrend: [
          ...(existing?.performanceTrend || []).slice(-29), // Keep last 30 entries
          {
            date: new Date(),
            score: percentage,
            questionsAnswered: sessionData.totalQuestions
          }
        ],

        updatedAt: new Date()
      };

      if (!existing) {
        updatedProgress.createdAt = new Date();
        updatedProgress.subjectProgress = {};
        updatedProgress.learningPath = {
          currentLevel: 'beginner',
          recommendedSubjects: sessionData.subjects,
          recommendedTopics: [],
          nextMilestone: 'Complete 10 practice sessions',
          estimatedReadiness: 0
        };
        updatedProgress.studyGoals = {
          dailyQuestions: 20,
          weeklyHours: 10,
          targetScore: 80
        };
      }

      await progressRef.set(updatedProgress, { merge: true });
    } catch (error) {
      console.error('Error updating user progress:', error);
      throw error;
    }
  }

  // Subscription Management
  async getUserSubscription(userId: string): Promise<SubscriptionDocument | null> {
    try {
      const doc = await firestore()
        .collection('subscriptions')
        .doc(userId)
        .get();

      if (!doc.exists) return null;

      return doc.data() as SubscriptionDocument;
    } catch (error) {
      console.error('Error fetching subscription:', error);
      return null;
    }
  }

  async updateSubscription(
    userId: string,
    subscriptionData: Partial<SubscriptionDocument>
  ): Promise<void> {
    try {
      await firestore()
        .collection('subscriptions')
        .doc(userId)
        .set({
          userId,
          ...subscriptionData,
          updatedAt: new Date()
        }, { merge: true });
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
  }

  // Content Metadata
  async getContentMetadata(examType: ExamType, subject: SubjectType): Promise<ContentMetadataDocument | null> {
    try {
      const doc = await firestore()
        .collection('contentMetadata')
        .doc(`${examType}_${subject}`)
        .get();

      if (!doc.exists) return null;

      return doc.data() as ContentMetadataDocument;
    } catch (error) {
      console.error('Error fetching content metadata:', error);
      return null;
    }
  }

  // Helper methods
  private calculateStreak(lastStudyDate?: Date, currentStreak: number = 0): number {
    if (!lastStudyDate) return 1;

    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const lastStudy = new Date(lastStudyDate);

    // If studied today, keep current streak
    if (lastStudy.toDateString() === today.toDateString()) {
      return currentStreak;
    }

    // If studied yesterday, increment streak
    if (lastStudy.toDateString() === yesterday.toDateString()) {
      return currentStreak + 1;
    }

    // If missed a day, reset streak
    return 1;
  }

  // Batch operations for offline sync
  async batchWrite(operations: (() => Promise<void>)[]): Promise<void> {
    const batch = firestore().batch();

    try {
      await Promise.all(operations);
      await batch.commit();
    } catch (error) {
      console.error('Batch write failed:', error);
      throw error;
    }
  }
}

export default FirestoreService.getInstance();