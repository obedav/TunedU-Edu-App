import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  OfflineQuizConfig,
  OfflineQuizSession,
  QuizResponse,
  OfflineQuizMode,
  OfflinePackage
} from '../../types/offline';
import { ContentQuestion } from '../../types/content';
import { ExamType, SubjectType } from '../../types/exam';

export class OfflineQuizService {
  private static instance: OfflineQuizService;
  private activeSessions: Map<string, OfflineQuizSession> = new Map();
  private readonly STORAGE_KEY = 'offline_quiz_sessions';

  private constructor() {
    this.loadActiveSessions();
  }

  static getInstance(): OfflineQuizService {
    if (!OfflineQuizService.instance) {
      OfflineQuizService.instance = new OfflineQuizService();
    }
    return OfflineQuizService.instance;
  }

  /**
   * Start a new offline quiz session
   */
  async startQuizSession(config: OfflineQuizConfig): Promise<OfflineQuizSession> {
    const questions = await this.getQuestionsForConfig(config);

    if (questions.length === 0) {
      throw new Error('No questions available for this configuration');
    }

    const session: OfflineQuizSession = {
      id: this.generateSessionId(),
      config,
      questions: this.shuffleQuestions(questions.slice(0, config.questionCount)),
      startTime: new Date(),
      responses: [],
      status: 'active',
      progress: 0,
      timeRemaining: config.timeLimit
    };

    // Apply exam-specific configurations
    this.applyExamSpecificSettings(session);

    this.activeSessions.set(session.id, session);
    await this.saveActiveSessions();

    return session;
  }

  /**
   * Submit answer for a question in active session
   */
  async submitAnswer(
    sessionId: string,
    questionId: string,
    answer: string | number | string[],
    timeSpent: number
  ): Promise<QuizResponse> {
    const session = this.activeSessions.get(sessionId);
    if (!session || session.status !== 'active') {
      throw new Error('Session not found or not active');
    }

    const question = session.questions.find(q => q.id === questionId);
    if (!question) {
      throw new Error('Question not found in session');
    }

    const isCorrect = this.checkAnswer(question, answer);

    const response: QuizResponse = {
      questionId,
      answer,
      timeSpent,
      isCorrect,
      timestamp: new Date()
    };

    session.responses.push(response);
    session.progress = (session.responses.length / session.questions.length) * 100;

    // Update time remaining for timed quizzes
    if (session.config.timeLimit && session.timeRemaining) {
      session.timeRemaining = Math.max(0, session.timeRemaining - timeSpent);
    }

    await this.saveActiveSessions();
    return response;
  }

  /**
   * Pause quiz session
   */
  async pauseSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (session && session.status === 'active') {
      session.status = 'paused';
      await this.saveActiveSessions();
    }
  }

  /**
   * Resume paused session
   */
  async resumeSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (session && session.status === 'paused') {
      session.status = 'active';
      await this.saveActiveSessions();
    }
  }

  /**
   * Complete quiz session
   */
  async completeSession(sessionId: string): Promise<OfflineQuizSession> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    session.status = 'completed';
    session.endTime = new Date();
    session.progress = 100;

    // Calculate final score and analytics
    session.responses = this.calculateSessionAnalytics(session);

    await this.saveActiveSessions();
    return session;
  }

  /**
   * Get active session
   */
  getActiveSession(sessionId: string): OfflineQuizSession | null {
    return this.activeSessions.get(sessionId) || null;
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): OfflineQuizSession[] {
    return Array.from(this.activeSessions.values());
  }

  /**
   * Get session history
   */
  async getSessionHistory(examType?: ExamType): Promise<OfflineQuizSession[]> {
    const historyJson = await AsyncStorage.getItem('offline_quiz_history');
    const history: OfflineQuizSession[] = historyJson ? JSON.parse(historyJson) : [];

    if (examType) {
      return history.filter(session => session.config.examType === examType);
    }

    return history;
  }

  /**
   * Create JAMB simulation mode
   */
  async createJambSimulation(subjects: SubjectType[]): Promise<OfflineQuizConfig> {
    return {
      examType: 'JAMB',
      mode: 'jamb_simulation',
      questionCount: 180, // 45 questions per subject × 4 subjects
      timeLimit: 10800, // 3 hours in seconds
      allowReview: false, // JAMB doesn't allow review
      showExplanations: false // Show after completion
    };
  }

  /**
   * Create WAEC practice mode
   */
  async createWaecPractice(subject: SubjectType, includeTheory: boolean = false): Promise<OfflineQuizConfig> {
    return {
      examType: 'WAEC',
      mode: 'waec_practice',
      subject,
      questionCount: includeTheory ? 70 : 50, // 50 objective + 20 theory
      timeLimit: includeTheory ? 5400 : 2700, // 1.5 hours for mixed, 45 min for objective only
      allowReview: true,
      showExplanations: true
    };
  }

  /**
   * Create NECO preparation mode
   */
  async createNecoPreparation(subject: SubjectType): Promise<OfflineQuizConfig> {
    return {
      examType: 'NECO',
      mode: 'neco_preparation',
      subject,
      questionCount: 60,
      timeLimit: 3600, // 1 hour
      allowReview: true,
      showExplanations: true
    };
  }

  /**
   * Create custom practice mode
   */
  async createCustomPractice(
    examType: ExamType,
    subject: SubjectType,
    topics: string[],
    difficulty: string,
    questionCount: number
  ): Promise<OfflineQuizConfig> {
    return {
      examType,
      mode: 'custom_practice',
      subject,
      topics,
      difficulty,
      questionCount,
      allowReview: true,
      showExplanations: true
    };
  }

  /**
   * Create cross-exam review mode
   */
  async createCrossExamReview(
    primaryExam: ExamType,
    secondaryExams: ExamType[],
    subject: SubjectType
  ): Promise<OfflineQuizConfig> {
    return {
      examType: primaryExam,
      mode: 'cross_exam_review',
      subject,
      questionCount: 30, // Focused review session
      allowReview: true,
      showExplanations: true
    };
  }

  /**
   * Get questions for quiz configuration
   */
  private async getQuestionsForConfig(config: OfflineQuizConfig): Promise<ContentQuestion[]> {
    const packages = await this.getDownloadedPackages();
    let questions: ContentQuestion[] = [];

    for (const pkg of packages) {
      // Filter packages based on config
      if (pkg.examType !== config.examType) {
        // For cross-exam mode, include compatible questions
        if (config.mode !== 'cross_exam_review') continue;
      }

      if (config.subject && pkg.subject !== config.subject) continue;

      const packageQuestions = await this.getPackageQuestions(pkg.id);
      questions.push(...packageQuestions);
    }

    // Apply additional filters
    questions = this.applyQuestionFilters(questions, config);

    return questions;
  }

  /**
   * Apply question filters based on configuration
   */
  private applyQuestionFilters(questions: ContentQuestion[], config: OfflineQuizConfig): ContentQuestion[] {
    let filtered = [...questions];

    // Filter by topics if specified
    if (config.topics && config.topics.length > 0) {
      filtered = filtered.filter(q => config.topics!.includes(q.topic));
    }

    // Filter by difficulty if specified
    if (config.difficulty) {
      filtered = filtered.filter(q => q.difficulty === config.difficulty);
    }

    // Apply exam-specific filters
    switch (config.mode) {
      case 'jamb_simulation':
        filtered = this.applyJambFilters(filtered);
        break;
      case 'waec_practice':
        filtered = this.applyWaecFilters(filtered);
        break;
      case 'neco_preparation':
        filtered = this.applyNecoFilters(filtered);
        break;
      case 'cross_exam_review':
        filtered = this.applyCrossExamFilters(filtered);
        break;
    }

    return filtered;
  }

  /**
   * Apply JAMB-specific filters
   */
  private applyJambFilters(questions: ContentQuestion[]): ContentQuestion[] {
    return questions.filter(q => {
      // JAMB uses only multiple choice
      if (q.format !== 'multiple_choice') return false;

      // JAMB questions should have exactly 4 options
      if (!q.options || q.options.length !== 4) return false;

      // Time constraint: should be answerable in ~100 seconds
      if (q.estimatedTime > 120) return false;

      return true;
    });
  }

  /**
   * Apply WAEC-specific filters
   */
  private applyWaecFilters(questions: ContentQuestion[]): ContentQuestion[] {
    return questions.filter(q => {
      // WAEC supports multiple formats
      const supportedFormats = ['multiple_choice', 'theory', 'essay', 'practical'];
      return supportedFormats.includes(q.format);
    });
  }

  /**
   * Apply NECO-specific filters
   */
  private applyNecoFilters(questions: ContentQuestion[]): ContentQuestion[] {
    return questions.filter(q => {
      // NECO emphasizes practical and theory
      const supportedFormats = ['multiple_choice', 'theory', 'practical', 'essay'];
      return supportedFormats.includes(q.format);
    });
  }

  /**
   * Apply cross-exam review filters
   */
  private applyCrossExamFilters(questions: ContentQuestion[]): ContentQuestion[] {
    return questions.filter(q => {
      // Focus on questions that work across multiple exam types
      return q.examTypes.length > 1 || q.format === 'multiple_choice';
    });
  }

  /**
   * Apply exam-specific settings to session
   */
  private applyExamSpecificSettings(session: OfflineQuizSession): void {
    switch (session.config.mode) {
      case 'jamb_simulation':
        this.applyJambSettings(session);
        break;
      case 'waec_practice':
        this.applyWaecSettings(session);
        break;
      case 'neco_preparation':
        this.applyNecoSettings(session);
        break;
    }
  }

  /**
   * Apply JAMB simulation settings
   */
  private applyJambSettings(session: OfflineQuizSession): void {
    // Distribute questions evenly across subjects (45 each for 4 subjects)
    if (session.questions.length >= 180) {
      const subjects = ['Mathematics', 'English Language', 'Physics', 'Chemistry'];
      const distributedQuestions: ContentQuestion[] = [];

      subjects.forEach(subject => {
        const subjectQuestions = session.questions
          .filter(q => q.subject === subject)
          .slice(0, 45);
        distributedQuestions.push(...subjectQuestions);
      });

      session.questions = distributedQuestions;
    }

    // JAMB specific timing: 100 seconds per question average
    session.config.timeLimit = session.questions.length * 100;
    session.timeRemaining = session.config.timeLimit;

    // No review allowed during JAMB
    session.config.allowReview = false;
  }

  /**
   * Apply WAEC practice settings
   */
  private applyWaecSettings(session: OfflineQuizSession): void {
    // Mix objective and theory questions
    const objectiveQuestions = session.questions.filter(q => q.format === 'multiple_choice');
    const theoryQuestions = session.questions.filter(q => q.format === 'theory' || q.format === 'essay');

    const mixed: ContentQuestion[] = [
      ...objectiveQuestions.slice(0, 40),
      ...theoryQuestions.slice(0, 10)
    ];

    session.questions = mixed;
  }

  /**
   * Apply NECO preparation settings
   */
  private applyNecoSettings(session: OfflineQuizSession): void {
    // Emphasize practical and application-based questions
    const practicalQuestions = session.questions.filter(q => q.format === 'practical');
    const theoryQuestions = session.questions.filter(q => q.format === 'theory');
    const objectiveQuestions = session.questions.filter(q => q.format === 'multiple_choice');

    const mixed: ContentQuestion[] = [
      ...practicalQuestions.slice(0, 20),
      ...theoryQuestions.slice(0, 20),
      ...objectiveQuestions.slice(0, 20)
    ];

    session.questions = mixed;
  }

  /**
   * Check if answer is correct
   */
  private checkAnswer(question: ContentQuestion, answer: string | number | string[]): boolean {
    const correctAnswer = question.correctAnswer;

    if (Array.isArray(correctAnswer) && Array.isArray(answer)) {
      return JSON.stringify(correctAnswer.sort()) === JSON.stringify(answer.sort());
    }

    return String(correctAnswer).toLowerCase() === String(answer).toLowerCase();
  }

  /**
   * Calculate session analytics
   */
  private calculateSessionAnalytics(session: OfflineQuizSession): QuizResponse[] {
    // Add analytics to responses
    return session.responses.map(response => {
      const question = session.questions.find(q => q.id === response.questionId);
      if (question) {
        // Add subject and topic analytics
        return {
          ...response,
          subject: question.subject,
          topic: question.topic,
          difficulty: question.difficulty,
          format: question.format
        } as any;
      }
      return response;
    });
  }

  /**
   * Shuffle questions for random order
   */
  private shuffleQuestions(questions: ContentQuestion[]): ContentQuestion[] {
    const shuffled = [...questions];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get downloaded packages
   */
  private async getDownloadedPackages(): Promise<OfflinePackage[]> {
    const packagesJson = await AsyncStorage.getItem('offline_packages');
    return packagesJson ? JSON.parse(packagesJson) : [];
  }

  /**
   * Get questions from package
   */
  private async getPackageQuestions(packageId: string): Promise<ContentQuestion[]> {
    const questionsJson = await AsyncStorage.getItem(`package_${packageId}`);
    return questionsJson ? JSON.parse(questionsJson) : [];
  }

  /**
   * Save active sessions
   */
  private async saveActiveSessions(): Promise<void> {
    const sessions = Array.from(this.activeSessions.values());
    await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessions));
  }

  /**
   * Load active sessions
   */
  private async loadActiveSessions(): Promise<void> {
    try {
      const sessionsJson = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (sessionsJson) {
        const sessions: OfflineQuizSession[] = JSON.parse(sessionsJson);
        sessions.forEach(session => {
          this.activeSessions.set(session.id, session);
        });
      }
    } catch (error) {
      console.error('Error loading active sessions:', error);
    }
  }

  /**
   * Archive completed session to history
   */
  async archiveSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (session && session.status === 'completed') {
      // Move to history
      const historyJson = await AsyncStorage.getItem('offline_quiz_history');
      const history: OfflineQuizSession[] = historyJson ? JSON.parse(historyJson) : [];

      history.push(session);

      // Keep only last 100 sessions to manage storage
      if (history.length > 100) {
        history.splice(0, history.length - 100);
      }

      await AsyncStorage.setItem('offline_quiz_history', JSON.stringify(history));

      // Remove from active sessions
      this.activeSessions.delete(sessionId);
      await this.saveActiveSessions();
    }
  }

  /**
   * Get quiz statistics
   */
  async getQuizStatistics(examType?: ExamType): Promise<{
    totalSessions: number;
    totalQuestions: number;
    averageScore: number;
    averageTime: number;
    subjectBreakdown: Record<SubjectType, {
      sessions: number;
      questions: number;
      correctAnswers: number;
      averageTime: number;
    }>;
  }> {
    const history = await this.getSessionHistory(examType);
    const activeSessions = this.getActiveSessions().filter(s =>
      !examType || s.config.examType === examType
    );

    const allSessions = [...history, ...activeSessions.filter(s => s.status === 'completed')];

    if (allSessions.length === 0) {
      return {
        totalSessions: 0,
        totalQuestions: 0,
        averageScore: 0,
        averageTime: 0,
        subjectBreakdown: {} as any
      };
    }

    let totalQuestions = 0;
    let totalCorrect = 0;
    let totalTime = 0;
    const subjectBreakdown: Record<string, any> = {};

    allSessions.forEach(session => {
      totalQuestions += session.responses.length;

      session.responses.forEach(response => {
        if (response.isCorrect) totalCorrect++;
        totalTime += response.timeSpent;

        const question = session.questions.find(q => q.id === response.questionId);
        if (question) {
          if (!subjectBreakdown[question.subject]) {
            subjectBreakdown[question.subject] = {
              sessions: 0,
              questions: 0,
              correctAnswers: 0,
              averageTime: 0
            };
          }

          const subject = subjectBreakdown[question.subject];
          subject.questions++;
          if (response.isCorrect) subject.correctAnswers++;
          subject.averageTime = (subject.averageTime * (subject.questions - 1) + response.timeSpent) / subject.questions;
        }
      });
    });

    // Update session counts
    Object.keys(subjectBreakdown).forEach(subject => {
      subjectBreakdown[subject].sessions = allSessions.filter(session =>
        session.config.subject === subject
      ).length;
    });

    return {
      totalSessions: allSessions.length,
      totalQuestions,
      averageScore: totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0,
      averageTime: totalQuestions > 0 ? totalTime / totalQuestions : 0,
      subjectBreakdown
    };
  }

  /**
   * Clean up old sessions
   */
  async cleanupOldSessions(daysOld: number = 30): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    // Clean up active sessions that are very old
    const activeSessions = Array.from(this.activeSessions.values());
    activeSessions.forEach(session => {
      if (session.startTime < cutoffDate) {
        this.activeSessions.delete(session.id);
      }
    });

    await this.saveActiveSessions();

    // Clean up history
    const historyJson = await AsyncStorage.getItem('offline_quiz_history');
    if (historyJson) {
      const history: OfflineQuizSession[] = JSON.parse(historyJson);
      const filteredHistory = history.filter(session => session.startTime >= cutoffDate);
      await AsyncStorage.setItem('offline_quiz_history', JSON.stringify(filteredHistory));
    }
  }
}