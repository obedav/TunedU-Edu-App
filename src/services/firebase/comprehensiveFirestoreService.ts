// Comprehensive Firestore Service for TunedU Multi-Exam Platform
// Implements complete schema for JAMB, WAEC, and NECO with cross-exam analytics

import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';
import {
  ExamType,
  SubscriptionStatus,
  QuestionDifficulty,
  ExamFormat,
  SubscriptionPlan,
  QuizSessionStatus,
  UserDocument,
  ExamDocument,
  SubjectDocument,
  QuestionDocument,
  UserProgressDocument,
  QuizSessionDocument,
  SubscriptionDocument,
  ExamResultDocument,
  StudyPlanDocument,
  LeaderboardDocument,
  ExamComparisonDocument
} from '../../types/database';

class ComprehensiveFirestoreService {
  private static instance: ComprehensiveFirestoreService;
  private firestore = firestore();

  public static getInstance(): ComprehensiveFirestoreService {
    if (!ComprehensiveFirestoreService.instance) {
      ComprehensiveFirestoreService.instance = new ComprehensiveFirestoreService();
    }
    return ComprehensiveFirestoreService.instance;
  }

  // =============================
  // USERS COLLECTION METHODS
  // =============================

  async createUser(userData: Partial<UserDocument>): Promise<string> {
    try {
      const userDoc: UserDocument = {
        id: '',
        email: userData.email || '',
        name: userData.name || '',
        phone_number: userData.phone_number,
        profile_image: userData.profile_image,

        subscription_status: 'free',
        subscription_plan: undefined,
        subscription_expires_at: undefined,

        state: userData.state,
        city: userData.city,
        school: userData.school,
        target_university: userData.target_university,

        exam_preferences: {
          preferred_exams: userData.exam_preferences?.preferred_exams || [],
          target_scores: userData.exam_preferences?.target_scores || {},
          study_schedule: {
            daily_questions: 20,
            preferred_subjects: [],
            study_hours_per_day: 2
          }
        },

        progress_summary: {
          total_questions_attempted: 0,
          total_correct_answers: 0,
          overall_accuracy: 0,
          study_streak: 0,
          longest_streak: 0,
          total_study_hours: 0,
          exams_taken: { JAMB: 0, WAEC: 0, NECO: 0 },
          favorite_subjects: [],
          weak_subjects: []
        },

        settings: {
          preferred_language: 'en',
          notifications_enabled: true,
          offline_sync_enabled: true,
          theme: 'auto'
        },

        analytics: {
          registration_source: 'direct',
          device_type: 'mobile',
          first_exam_taken: undefined,
          conversion_date: undefined,
          last_active: new Date(),
          total_sessions: 0
        },

        created_at: new Date(),
        updated_at: new Date(),
        ...userData
      };

      const docRef = await this.firestore.collection('users').add(userDoc);

      // Update the document with its ID
      await docRef.update({ id: docRef.id });

      await analytics().logEvent('user_created', {
        user_id: docRef.id,
        registration_method: 'email'
      });

      return docRef.id;
    } catch (error) {
      console.error('Error creating user:', error);
      await crashlytics().recordError(error as Error);
      throw error;
    }
  }

  async getUserById(userId: string): Promise<UserDocument | null> {
    try {
      const doc = await this.firestore.collection('users').doc(userId).get();
      return doc.exists ? (doc.data() as UserDocument) : null;
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  async updateUserProgress(userId: string, progressUpdate: Partial<UserDocument['progress_summary']>): Promise<void> {
    try {
      await this.firestore.collection('users').doc(userId).update({
        'progress_summary': progressUpdate,
        'analytics.last_active': new Date(),
        updated_at: new Date()
      });
    } catch (error) {
      console.error('Error updating user progress:', error);
      throw error;
    }
  }

  // =============================
  // EXAMS COLLECTION METHODS
  // =============================

  async createExam(examData: Partial<ExamDocument>): Promise<string> {
    try {
      const examDoc: ExamDocument = {
        id: '',
        name: examData.name || '',
        type: examData.type!,
        description: examData.description || '',
        subjects: examData.subjects || [],
        format_rules: examData.format_rules!,
        scoring_system: examData.scoring_system!,
        nigerian_config: examData.nigerian_config!,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        created_by: examData.created_by || 'system',
        ...examData
      };

      const docRef = await this.firestore.collection('exams').add(examDoc);
      await docRef.update({ id: docRef.id });

      return docRef.id;
    } catch (error) {
      console.error('Error creating exam:', error);
      throw error;
    }
  }

  async getExamsByType(examType: ExamType): Promise<ExamDocument[]> {
    try {
      const snapshot = await this.firestore
        .collection('exams')
        .where('type', '==', examType)
        .where('is_active', '==', true)
        .get();

      return snapshot.docs.map(doc => doc.data() as ExamDocument);
    } catch (error) {
      console.error('Error getting exams by type:', error);
      throw error;
    }
  }

  // =============================
  // SUBJECTS COLLECTION METHODS
  // =============================

  async createSubject(subjectData: Partial<SubjectDocument>): Promise<string> {
    try {
      const subjectDoc: SubjectDocument = {
        id: '',
        exam_id: subjectData.exam_id!,
        name: subjectData.name!,
        code: subjectData.code!,
        description: subjectData.description,
        topic_count: subjectData.topic_count || 0,
        topics: subjectData.topics || [],
        difficulty_levels: subjectData.difficulty_levels!,
        curriculum_alignment: subjectData.curriculum_alignment!,
        analytics: {
          total_questions: 0,
          average_difficulty: 0,
          popular_topics: [],
          success_rate: 0,
          average_time_per_question: 0
        },
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
        ...subjectData
      };

      const docRef = await this.firestore.collection('subjects').add(subjectDoc);
      await docRef.update({ id: docRef.id });

      return docRef.id;
    } catch (error) {
      console.error('Error creating subject:', error);
      throw error;
    }
  }

  async getSubjectsByExam(examId: string): Promise<SubjectDocument[]> {
    try {
      const snapshot = await this.firestore
        .collection('subjects')
        .where('exam_id', '==', examId)
        .where('is_active', '==', true)
        .get();

      return snapshot.docs.map(doc => doc.data() as SubjectDocument);
    } catch (error) {
      console.error('Error getting subjects by exam:', error);
      throw error;
    }
  }

  // =============================
  // QUESTIONS COLLECTION METHODS
  // =============================

  async createQuestion(questionData: Partial<QuestionDocument>): Promise<string> {
    try {
      const questionDoc: QuestionDocument = {
        id: '',
        exam_type: questionData.exam_type!,
        subject_id: questionData.subject_id!,
        question_text: questionData.question_text!,
        question_type: questionData.question_type || 'multiple_choice',
        options: questionData.options || [],
        correct_answer: questionData.correct_answer!,
        explanation: questionData.explanation || '',
        difficulty: questionData.difficulty!,
        topic: questionData.topic!,
        subtopic: questionData.subtopic,
        year: questionData.year,
        question_number: questionData.question_number,
        curriculum_reference: questionData.curriculum_reference!,
        translations: questionData.translations || {},
        performance_analytics: {
          times_answered: 0,
          times_correct: 0,
          accuracy_rate: 0,
          average_time_spent: 0,
          difficulty_rating: 0,
          discrimination_index: 0
        },
        content_metadata: {
          created_by: questionData.content_metadata?.created_by || 'system',
          review_status: 'pending',
          quality_score: 0,
          feedback_count: 0,
          error_reports: 0
        },
        is_active: true,
        is_premium: questionData.is_premium || false,
        created_at: new Date(),
        updated_at: new Date(),
        last_modified_by: questionData.content_metadata?.created_by || 'system',
        ...questionData
      };

      const docRef = await this.firestore.collection('questions').add(questionDoc);
      await docRef.update({ id: docRef.id });

      return docRef.id;
    } catch (error) {
      console.error('Error creating question:', error);
      throw error;
    }
  }

  async getQuestionsBySubject(
    examType: ExamType,
    subjectId: string,
    options: {
      limit?: number;
      difficulty?: QuestionDifficulty;
      topic?: string;
      includeInactive?: boolean;
    } = {}
  ): Promise<QuestionDocument[]> {
    try {
      let query = this.firestore
        .collection('questions')
        .where('exam_type', '==', examType)
        .where('subject_id', '==', subjectId);

      if (!options.includeInactive) {
        query = query.where('is_active', '==', true);
      }

      if (options.difficulty) {
        query = query.where('difficulty', '==', options.difficulty);
      }

      if (options.topic) {
        query = query.where('topic', '==', options.topic);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      const snapshot = await query.get();
      return snapshot.docs.map(doc => doc.data() as QuestionDocument);
    } catch (error) {
      console.error('Error getting questions by subject:', error);
      throw error;
    }
  }

  async getRandomQuestions(
    examType: ExamType,
    subjectIds: string[],
    questionsPerSubject: number
  ): Promise<QuestionDocument[]> {
    try {
      const allQuestions: QuestionDocument[] = [];

      for (const subjectId of subjectIds) {
        const questions = await this.getQuestionsBySubject(examType, subjectId, {
          limit: questionsPerSubject * 2 // Get more to allow randomization
        });

        // Randomly select questions
        const shuffled = questions.sort(() => 0.5 - Math.random());
        allQuestions.push(...shuffled.slice(0, questionsPerSubject));
      }

      return allQuestions;
    } catch (error) {
      console.error('Error getting random questions:', error);
      throw error;
    }
  }

  // =============================
  // USER PROGRESS METHODS
  // =============================

  async createOrUpdateUserProgress(
    userId: string,
    examType: ExamType,
    subjectId: string,
    progressData: Partial<UserProgressDocument>
  ): Promise<void> {
    try {
      const progressId = `${userId}_${examType}_${subjectId}`;
      const progressRef = this.firestore.collection('userProgress').doc(progressId);

      const existingDoc = await progressRef.get();

      if (existingDoc.exists) {
        // Update existing progress
        const existing = existingDoc.data() as UserProgressDocument;
        const updated: Partial<UserProgressDocument> = {
          ...progressData,
          questions_attempted: (existing.questions_attempted || 0) + (progressData.questions_attempted || 0),
          questions_correct: (existing.questions_correct || 0) + (progressData.questions_correct || 0),
          last_activity: new Date(),
          updated_at: new Date()
        };

        // Recalculate scores
        if (updated.questions_attempted && updated.questions_correct) {
          const currentAccuracy = (updated.questions_correct / updated.questions_attempted) * 100;
          updated.scores = {
            ...existing.scores,
            current_score: currentAccuracy,
            best_score: Math.max(existing.scores?.best_score || 0, currentAccuracy),
            average_score: currentAccuracy // Simplified - could be more sophisticated
          };
        }

        await progressRef.update(updated);
      } else {
        // Create new progress document
        const newProgress: UserProgressDocument = {
          id: progressId,
          user_id: userId,
          exam_type: examType,
          subject_id: subjectId,
          questions_attempted: progressData.questions_attempted || 0,
          questions_correct: progressData.questions_correct || 0,
          questions_wrong: progressData.questions_wrong || 0,
          questions_skipped: progressData.questions_skipped || 0,
          scores: {
            current_score: 0,
            best_score: 0,
            average_score: 0,
            score_history: []
          },
          time_analytics: {
            total_study_time: 0,
            average_time_per_question: 0,
            fastest_correct_time: 0,
            study_sessions: 0,
            last_study_session: new Date()
          },
          weak_areas: [],
          strong_areas: [],
          difficulty_performance: {
            easy: { attempted: 0, correct: 0, accuracy: 0 },
            medium: { attempted: 0, correct: 0, accuracy: 0 },
            hard: { attempted: 0, correct: 0, accuracy: 0 }
          },
          learning_path: {
            current_level: 'beginner',
            recommended_topics: [],
            next_milestone: 'Complete 10 questions',
            estimated_mastery_date: new Date(),
            confidence_score: 0
          },
          last_activity: new Date(),
          streak_count: 0,
          study_pattern: {
            preferred_time: 'evening',
            average_session_length: 0,
            questions_per_session: 0
          },
          created_at: new Date(),
          updated_at: new Date(),
          ...progressData
        };

        await progressRef.set(newProgress);
      }
    } catch (error) {
      console.error('Error creating/updating user progress:', error);
      throw error;
    }
  }

  async getUserProgress(
    userId: string,
    examType?: ExamType,
    subjectId?: string
  ): Promise<UserProgressDocument[]> {
    try {
      let query = this.firestore
        .collection('userProgress')
        .where('user_id', '==', userId);

      if (examType) {
        query = query.where('exam_type', '==', examType);
      }

      if (subjectId) {
        query = query.where('subject_id', '==', subjectId);
      }

      const snapshot = await query.get();
      return snapshot.docs.map(doc => doc.data() as UserProgressDocument);
    } catch (error) {
      console.error('Error getting user progress:', error);
      throw error;
    }
  }

  // =============================
  // QUIZ SESSIONS METHODS
  // =============================

  async createQuizSession(sessionData: Partial<QuizSessionDocument>): Promise<string> {
    try {
      const sessionDoc: QuizSessionDocument = {
        id: '',
        user_id: sessionData.user_id!,
        exam_type: sessionData.exam_type!,
        subject_id: sessionData.subject_id,
        session_type: sessionData.session_type || 'practice',
        questions: sessionData.questions || [],
        answers: [],
        results: {
          total_questions: sessionData.questions?.length || 0,
          attempted_questions: 0,
          correct_answers: 0,
          wrong_answers: 0,
          skipped_questions: 0,
          score: 0,
          percentage: 0
        },
        time_taken: 0,
        time_limit: sessionData.time_limit || 3600, // 1 hour default
        start_time: new Date(),
        pause_duration: 0,
        performance_analytics: {
          accuracy_by_difficulty: { easy: 0, medium: 0, hard: 0 },
          accuracy_by_topic: {},
          time_per_question: 0,
          improvement_over_previous: 0
        },
        status: 'active',
        device_info: {
          platform: 'react-native',
          app_version: '1.0.0',
          connection_type: 'unknown'
        },
        created_at: new Date(),
        updated_at: new Date(),
        ...sessionData
      };

      const docRef = await this.firestore.collection('quizSessions').add(sessionDoc);
      await docRef.update({ id: docRef.id });

      await analytics().logEvent('quiz_session_started', {
        session_id: docRef.id,
        exam_type: sessionDoc.exam_type,
        session_type: sessionDoc.session_type,
        question_count: sessionDoc.questions.length
      });

      return docRef.id;
    } catch (error) {
      console.error('Error creating quiz session:', error);
      throw error;
    }
  }

  async updateQuizSession(
    sessionId: string,
    updates: Partial<QuizSessionDocument>
  ): Promise<void> {
    try {
      await this.firestore
        .collection('quizSessions')
        .doc(sessionId)
        .update({
          ...updates,
          updated_at: new Date()
        });
    } catch (error) {
      console.error('Error updating quiz session:', error);
      throw error;
    }
  }

  async completeQuizSession(sessionId: string): Promise<QuizSessionDocument> {
    try {
      const sessionRef = this.firestore.collection('quizSessions').doc(sessionId);
      const sessionDoc = await sessionRef.get();

      if (!sessionDoc.exists) {
        throw new Error('Quiz session not found');
      }

      const session = sessionDoc.data() as QuizSessionDocument;

      // Calculate results
      const correctAnswers = session.answers.filter(answer => answer.is_correct).length;
      const totalQuestions = session.questions.length;
      const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

      const completedSession: Partial<QuizSessionDocument> = {
        status: 'completed',
        end_time: new Date(),
        time_taken: new Date().getTime() - session.start_time.getTime(),
        results: {
          total_questions: totalQuestions,
          attempted_questions: session.answers.length,
          correct_answers: correctAnswers,
          wrong_answers: session.answers.filter(answer => !answer.is_correct && answer.user_answer !== null).length,
          skipped_questions: session.answers.filter(answer => answer.user_answer === null).length,
          score: correctAnswers,
          percentage
        },
        completed_at: new Date()
      };

      await sessionRef.update(completedSession);

      // Update user progress
      if (session.subject_id) {
        await this.createOrUpdateUserProgress(
          session.user_id,
          session.exam_type,
          session.subject_id,
          {
            questions_attempted: session.answers.length,
            questions_correct: correctAnswers
          }
        );
      }

      await analytics().logEvent('quiz_session_completed', {
        session_id: sessionId,
        exam_type: session.exam_type,
        score: correctAnswers,
        percentage,
        time_taken: completedSession.time_taken
      });

      return { ...session, ...completedSession } as QuizSessionDocument;
    } catch (error) {
      console.error('Error completing quiz session:', error);
      throw error;
    }
  }

  async getUserQuizSessions(
    userId: string,
    examType?: ExamType,
    limit: number = 20
  ): Promise<QuizSessionDocument[]> {
    try {
      let query = this.firestore
        .collection('quizSessions')
        .where('user_id', '==', userId)
        .orderBy('created_at', 'desc')
        .limit(limit);

      if (examType) {
        query = query.where('exam_type', '==', examType);
      }

      const snapshot = await query.get();
      return snapshot.docs.map(doc => doc.data() as QuizSessionDocument);
    } catch (error) {
      console.error('Error getting user quiz sessions:', error);
      throw error;
    }
  }

  // =============================
  // SUBSCRIPTIONS METHODS
  // =============================

  async createSubscription(subscriptionData: Partial<SubscriptionDocument>): Promise<void> {
    try {
      const subscriptionDoc: SubscriptionDocument = {
        user_id: subscriptionData.user_id!,
        plan_type: subscriptionData.plan_type!,
        plan_name: subscriptionData.plan_name || '',
        plan_description: subscriptionData.plan_description || '',
        exam_access: subscriptionData.exam_access!,
        billing: subscriptionData.billing!,
        start_date: subscriptionData.start_date || new Date(),
        end_date: subscriptionData.end_date!,
        status: 'active',
        auto_renewal: subscriptionData.auto_renewal ?? true,
        usage_stats: {
          questions_used: { JAMB: 0, WAEC: 0, NECO: 0 },
          exams_taken: 0,
          last_activity: new Date(),
          daily_usage: []
        },
        created_at: new Date(),
        updated_at: new Date(),
        ...subscriptionData
      };

      await this.firestore
        .collection('subscriptions')
        .doc(subscriptionData.user_id!)
        .set(subscriptionDoc);

      // Update user subscription status
      await this.firestore
        .collection('users')
        .doc(subscriptionData.user_id!)
        .update({
          subscription_status: 'premium',
          subscription_plan: subscriptionDoc.plan_type,
          subscription_expires_at: subscriptionDoc.end_date,
          updated_at: new Date()
        });

      await analytics().logEvent('subscription_created', {
        user_id: subscriptionData.user_id,
        plan_type: subscriptionDoc.plan_type,
        amount: subscriptionDoc.billing.amount
      });
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  async getUserSubscription(userId: string): Promise<SubscriptionDocument | null> {
    try {
      const doc = await this.firestore.collection('subscriptions').doc(userId).get();
      return doc.exists ? (doc.data() as SubscriptionDocument) : null;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      throw error;
    }
  }

  // =============================
  // CROSS-EXAM ANALYTICS METHODS
  // =============================

  async generateExamComparison(userId: string): Promise<ExamComparisonDocument> {
    try {
      const userProgress = await this.getUserProgress(userId);

      // Group progress by exam type
      const examPerformance: Record<ExamType, any> = {
        JAMB: { average_score: 0, best_score: 0, attempts: 0, time_spent: 0, strong_subjects: [], weak_subjects: [] },
        WAEC: { average_score: 0, best_score: 0, attempts: 0, time_spent: 0, strong_subjects: [], weak_subjects: [] },
        NECO: { average_score: 0, best_score: 0, attempts: 0, time_spent: 0, strong_subjects: [], weak_subjects: [] }
      };

      // Calculate performance metrics
      userProgress.forEach(progress => {
        const examType = progress.exam_type;
        examPerformance[examType].average_score += progress.scores.average_score;
        examPerformance[examType].best_score = Math.max(
          examPerformance[examType].best_score,
          progress.scores.best_score
        );
        examPerformance[examType].attempts += 1;
        examPerformance[examType].time_spent += progress.time_analytics.total_study_time;
      });

      // Average the scores
      Object.keys(examPerformance).forEach(examType => {
        const performance = examPerformance[examType as ExamType];
        if (performance.attempts > 0) {
          performance.average_score = performance.average_score / performance.attempts;
        }
      });

      // Generate insights
      const scores = Object.entries(examPerformance).map(([exam, perf]) => ({
        exam: exam as ExamType,
        score: perf.average_score
      }));

      const strongest_exam = scores.reduce((max, current) =>
        current.score > max.score ? current : max
      ).exam;

      const comparison: ExamComparisonDocument = {
        id: `${userId}_comparison`,
        user_id: userId,
        exam_performance: examPerformance,
        insights: {
          strongest_exam,
          most_improved_exam: strongest_exam, // Simplified
          recommended_focus: strongest_exam,
          transferable_skills: ['Mathematics', 'English Language'],
          unique_challenges: {
            JAMB: ['Time management', 'Multiple subjects'],
            WAEC: ['Detailed explanations required'],
            NECO: ['Similar to WAEC but different format']
          }
        },
        readiness: {
          JAMB: {
            readiness_score: Math.min(examPerformance.JAMB.average_score, 100),
            estimated_performance: examPerformance.JAMB.average_score,
            confidence_level: examPerformance.JAMB.average_score > 70 ? 'high' :
                            examPerformance.JAMB.average_score > 50 ? 'medium' : 'low',
            recommended_study_time: examPerformance.JAMB.average_score < 50 ? 12 : 8
          },
          WAEC: {
            readiness_score: Math.min(examPerformance.WAEC.average_score, 100),
            estimated_performance: examPerformance.WAEC.average_score,
            confidence_level: examPerformance.WAEC.average_score > 70 ? 'high' :
                            examPerformance.WAEC.average_score > 50 ? 'medium' : 'low',
            recommended_study_time: examPerformance.WAEC.average_score < 50 ? 16 : 12
          },
          NECO: {
            readiness_score: Math.min(examPerformance.NECO.average_score, 100),
            estimated_performance: examPerformance.NECO.average_score,
            confidence_level: examPerformance.NECO.average_score > 70 ? 'high' :
                            examPerformance.NECO.average_score > 50 ? 'medium' : 'low',
            recommended_study_time: examPerformance.NECO.average_score < 50 ? 16 : 12
          }
        },
        last_updated: new Date()
      };

      // Save the comparison
      await this.firestore
        .collection('examComparisons')
        .doc(comparison.id)
        .set(comparison);

      return comparison;
    } catch (error) {
      console.error('Error generating exam comparison:', error);
      throw error;
    }
  }

  // =============================
  // BATCH OPERATIONS
  // =============================

  async batchCreateQuestions(questions: Partial<QuestionDocument>[]): Promise<string[]> {
    try {
      const batch = this.firestore.batch();
      const questionIds: string[] = [];

      questions.forEach(questionData => {
        const docRef = this.firestore.collection('questions').doc();
        questionIds.push(docRef.id);

        const questionDoc: QuestionDocument = {
          id: docRef.id,
          exam_type: questionData.exam_type!,
          subject_id: questionData.subject_id!,
          question_text: questionData.question_text!,
          question_type: questionData.question_type || 'multiple_choice',
          options: questionData.options || [],
          correct_answer: questionData.correct_answer!,
          explanation: questionData.explanation || '',
          difficulty: questionData.difficulty!,
          topic: questionData.topic!,
          subtopic: questionData.subtopic,
          year: questionData.year,
          question_number: questionData.question_number,
          curriculum_reference: questionData.curriculum_reference!,
          translations: questionData.translations || {},
          performance_analytics: {
            times_answered: 0,
            times_correct: 0,
            accuracy_rate: 0,
            average_time_spent: 0,
            difficulty_rating: 0,
            discrimination_index: 0
          },
          content_metadata: {
            created_by: questionData.content_metadata?.created_by || 'system',
            review_status: 'pending',
            quality_score: 0,
            feedback_count: 0,
            error_reports: 0
          },
          is_active: true,
          is_premium: questionData.is_premium || false,
          created_at: new Date(),
          updated_at: new Date(),
          last_modified_by: questionData.content_metadata?.created_by || 'system'
        };

        batch.set(docRef, questionDoc);
      });

      await batch.commit();

      await analytics().logEvent('questions_batch_created', {
        count: questions.length,
        exam_types: [...new Set(questions.map(q => q.exam_type))]
      });

      return questionIds;
    } catch (error) {
      console.error('Error batch creating questions:', error);
      throw error;
    }
  }

  // =============================
  // UTILITY METHODS
  // =============================

  async getCollectionStats(): Promise<Record<string, number>> {
    try {
      const collections = ['users', 'exams', 'subjects', 'questions', 'userProgress', 'quizSessions', 'subscriptions'];
      const stats: Record<string, number> = {};

      await Promise.all(
        collections.map(async (collection) => {
          const snapshot = await this.firestore.collection(collection).get();
          stats[collection] = snapshot.size;
        })
      );

      return stats;
    } catch (error) {
      console.error('Error getting collection stats:', error);
      throw error;
    }
  }

  async searchQuestions(
    searchTerm: string,
    examType?: ExamType,
    subjectId?: string,
    limit: number = 20
  ): Promise<QuestionDocument[]> {
    try {
      // Note: This is a simplified search. For production, consider using Algolia or similar
      let query = this.firestore
        .collection('questions')
        .where('is_active', '==', true)
        .limit(limit);

      if (examType) {
        query = query.where('exam_type', '==', examType);
      }

      if (subjectId) {
        query = query.where('subject_id', '==', subjectId);
      }

      const snapshot = await query.get();
      const questions = snapshot.docs.map(doc => doc.data() as QuestionDocument);

      // Filter by search term (client-side for now)
      return questions.filter(question =>
        question.question_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        question.topic.toLowerCase().includes(searchTerm.toLowerCase())
      );
    } catch (error) {
      console.error('Error searching questions:', error);
      throw error;
    }
  }
}

export default ComprehensiveFirestoreService.getInstance();