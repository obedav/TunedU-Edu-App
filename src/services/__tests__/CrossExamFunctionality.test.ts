import { ExamType, SubjectType } from '../../types/exam';
import { SubscriptionService } from '../subscription/SubscriptionService';
import { QuizService } from '../quiz/QuizService';
import { OfflineManager } from '../offline/OfflineManager';
import { NigerianInfrastructureService } from '../offline/NigerianInfrastructureService';

describe('Cross-Exam Functionality Tests', () => {
  let subscriptionService: SubscriptionService;
  let quizService: QuizService;
  let offlineManager: OfflineManager;
  let nigerianInfrastructureService: NigerianInfrastructureService;

  const mockUser = global.testHelpers.createMockUser({
    subscription: {
      tier: 'all_access_pass',
      exams: ['JAMB', 'WAEC', 'NECO'],
      features: ['unlimited_practice', 'cross_exam', 'analytics'],
    },
  });

  beforeEach(() => {
    subscriptionService = new SubscriptionService();
    quizService = new QuizService();
    offlineManager = OfflineManager.getInstance();
    nigerianInfrastructureService = NigerianInfrastructureService.getInstance();
  });

  describe('Multi-Exam Access Control', () => {
    test('should allow access to all exams for all-access subscribers', async () => {
      const jamb = await subscriptionService.hasFeatureAccess(mockUser.uid, 'JAMB');
      const waec = await subscriptionService.hasFeatureAccess(mockUser.uid, 'WAEC');
      const neco = await subscriptionService.hasFeatureAccess(mockUser.uid, 'NECO');

      expect(jamb).toBe(true);
      expect(waec).toBe(true);
      expect(neco).toBe(true);
    });

    test('should restrict exam access for single-exam subscribers', async () => {
      const singleExamUser = global.testHelpers.createMockUser({
        subscription: {
          tier: 'single_exam_premium',
          exams: ['JAMB'],
          features: ['unlimited_practice'],
        },
      });

      const jamb = await subscriptionService.hasFeatureAccess(singleExamUser.uid, 'JAMB');
      const waec = await subscriptionService.hasFeatureAccess(singleExamUser.uid, 'WAEC');
      const neco = await subscriptionService.hasFeatureAccess(singleExamUser.uid, 'NECO');

      expect(jamb).toBe(true);
      expect(waec).toBe(false);
      expect(neco).toBe(false);
    });

    test('should handle dual-exam bundle access correctly', async () => {
      const dualExamUser = global.testHelpers.createMockUser({
        subscription: {
          tier: 'dual_exam_bundle',
          exams: ['JAMB', 'WAEC'],
          features: ['unlimited_practice', 'cross_exam'],
        },
      });

      const jamb = await subscriptionService.hasFeatureAccess(dualExamUser.uid, 'JAMB');
      const waec = await subscriptionService.hasFeatureAccess(dualExamUser.uid, 'WAEC');
      const neco = await subscriptionService.hasFeatureAccess(dualExamUser.uid, 'NECO');

      expect(jamb).toBe(true);
      expect(waec).toBe(true);
      expect(neco).toBe(false);
    });
  });

  describe('Cross-Exam Content Sharing', () => {
    test('should identify shared subjects across exams', () => {
      const sharedSubjects = quizService.getSharedSubjects(['JAMB', 'WAEC', 'NECO']);

      expect(sharedSubjects).toContain('Mathematics');
      expect(sharedSubjects).toContain('English Language');
      expect(sharedSubjects).toContain('Physics');
      expect(sharedSubjects).toContain('Chemistry');
      expect(sharedSubjects).toContain('Biology');
    });

    test('should filter content by multiple exam types', async () => {
      const examTypes: ExamType[] = ['JAMB', 'WAEC'];
      const subject: SubjectType = 'Mathematics';

      const questions = await quizService.getQuestionsForExams(examTypes, subject, {
        difficulty: 'medium',
        count: 20,
      });

      expect(questions).toHaveLength(20);
      questions.forEach(question => {
        expect(question.examTypes.some(type => examTypes.includes(type))).toBe(true);
        expect(question.subject).toBe(subject);
      });
    });

    test('should adapt questions for different exam formats', async () => {
      const baseQuestion = global.testHelpers.createMockQuestion('JAMB', 'Mathematics');

      const jambAdapted = await quizService.adaptQuestionForExam(baseQuestion, 'JAMB');
      const waecAdapted = await quizService.adaptQuestionForExam(baseQuestion, 'WAEC');
      const necoAdapted = await quizService.adaptQuestionForExam(baseQuestion, 'NECO');

      // JAMB: 60 seconds per question
      expect(jambAdapted.estimatedTime).toBe(60);

      // WAEC: 90 seconds per question
      expect(waecAdapted.estimatedTime).toBe(90);

      // NECO: 75 seconds per question
      expect(necoAdapted.estimatedTime).toBe(75);
    });
  });

  describe('Cross-Exam Quiz Sessions', () => {
    test('should create mixed-exam practice sessions', async () => {
      const session = await quizService.createMixedExamSession({
        examTypes: ['JAMB', 'WAEC'],
        subjects: ['Mathematics', 'Physics'],
        duration: 120, // 2 hours
        questionsPerExam: 20,
      });

      expect(session.examTypes).toEqual(['JAMB', 'WAEC']);
      expect(session.questions).toHaveLength(40); // 20 per exam
      expect(session.duration).toBe(120 * 60); // converted to seconds

      const jambQuestions = session.questions.filter(q => q.examTypes.includes('JAMB'));
      const waecQuestions = session.questions.filter(q => q.examTypes.includes('WAEC'));

      expect(jambQuestions).toHaveLength(20);
      expect(waecQuestions).toHaveLength(20);
    });

    test('should handle cross-exam performance analytics', async () => {
      const sessionResults = {
        userId: mockUser.uid,
        sessionId: 'cross-exam-session-1',
        examTypes: ['JAMB', 'WAEC'],
        responses: [
          { questionId: 'jamb-q1', examType: 'JAMB', isCorrect: true, timeSpent: 45 },
          { questionId: 'jamb-q2', examType: 'JAMB', isCorrect: false, timeSpent: 60 },
          { questionId: 'waec-q1', examType: 'WAEC', isCorrect: true, timeSpent: 55 },
          { questionId: 'waec-q2', examType: 'WAEC', isCorrect: true, timeSpent: 50 },
        ],
      };

      const analytics = await quizService.analyzeCrossExamPerformance(sessionResults);

      expect(analytics.overallScore).toBe(75); // 3/4 correct
      expect(analytics.examBreakdown['JAMB'].score).toBe(50); // 1/2 correct
      expect(analytics.examBreakdown['WAEC'].score).toBe(100); // 2/2 correct
      expect(analytics.recommendations).toContain('Focus on JAMB preparation');
    });
  });

  describe('Cross-Exam Offline Functionality', () => {
    test('should download content for multiple exams efficiently', async () => {
      await offlineManager.initialize('JAMB', ['WAEC'], ['Mathematics', 'English Language']);

      const { compressedPackages, compressionStats } = await nigerianInfrastructureService.compressMultiExamContent(
        [
          global.testHelpers.createMockOfflinePackage('JAMB', 'Mathematics'),
          global.testHelpers.createMockOfflinePackage('WAEC', 'Mathematics'),
          global.testHelpers.createMockOfflinePackage('JAMB', 'English Language'),
        ],
        { isConnected: true, bandwidth: 'medium', isExpensive: false }
      );

      expect(compressionStats.examBreakdown).toHaveProperty('JAMB');
      expect(compressionStats.examBreakdown).toHaveProperty('WAEC');
      expect(compressionStats.compressionRatio).toBeLessThan(1);
      expect(compressedPackages.length).toBe(3);
    });

    test('should handle progressive download prioritization', async () => {
      const progressiveDownload = await nigerianInfrastructureService.executeProgressiveDownload({
        primaryExam: 'JAMB',
        secondaryExams: ['WAEC', 'NECO'],
        prioritySubjects: ['Mathematics', 'English Language'],
        urgentTopics: ['Algebra', 'Grammar'],
        downloadStages: [
          {
            stage: 1,
            description: 'JAMB Critical Content',
            examTypes: ['JAMB'],
            subjects: ['Mathematics', 'English Language'],
            contentTypes: ['essential'],
            estimatedSize: 50 * 1024 * 1024,
            priority: 'critical',
          },
          {
            stage: 2,
            description: 'Secondary Exams Essential',
            examTypes: ['WAEC', 'NECO'],
            subjects: ['Mathematics'],
            contentTypes: ['essential'],
            estimatedSize: 75 * 1024 * 1024,
            priority: 'high',
          },
        ],
      }, { isConnected: true, bandwidth: 'medium', isExpensive: false });

      expect(progressiveDownload.downloadPlan).toHaveLength(2);
      expect(progressiveDownload.downloadPlan[0].examTypes).toEqual(['JAMB']);
      expect(progressiveDownload.downloadPlan[1].examTypes).toEqual(['WAEC', 'NECO']);
      expect(progressiveDownload.currentStage).toBe(1);
    });
  });

  describe('Cross-Exam Content Validation', () => {
    test('should validate content consistency across exam types', async () => {
      const mathQuestions = {
        JAMB: await quizService.getQuestionsForExam('JAMB', 'Mathematics', { count: 50 }),
        WAEC: await quizService.getQuestionsForExam('WAEC', 'Mathematics', { count: 50 }),
        NECO: await quizService.getQuestionsForExam('NECO', 'Mathematics', { count: 50 }),
      };

      // Check that all questions have required fields
      Object.entries(mathQuestions).forEach(([examType, questions]) => {
        questions.forEach(question => {
          expect(question.id).toBeTruthy();
          expect(question.subject).toBe('Mathematics');
          expect(question.examTypes).toContain(examType as ExamType);
          expect(question.correctAnswer).toBeTruthy();
          expect(question.options).toHaveLength(4); // Nigerian exams typically have 4 options
        });
      });
    });

    test('should ensure proper difficulty distribution across exams', async () => {
      const examDifficulties = {};

      for (const examType of ['JAMB', 'WAEC', 'NECO'] as ExamType[]) {
        const questions = await quizService.getQuestionsForExam(examType, 'Mathematics', { count: 100 });
        const difficulties = questions.map(q => q.difficulty);

        examDifficulties[examType] = {
          easy: difficulties.filter(d => d === 'easy').length,
          medium: difficulties.filter(d => d === 'medium').length,
          hard: difficulties.filter(d => d === 'hard').length,
        };
      }

      // Ensure reasonable difficulty distribution (30% easy, 50% medium, 20% hard)
      Object.values(examDifficulties).forEach((dist: any) => {
        expect(dist.easy).toBeGreaterThan(25); // At least 25%
        expect(dist.medium).toBeGreaterThan(40); // At least 40%
        expect(dist.hard).toBeGreaterThan(15); // At least 15%
      });
    });
  });

  describe('Cross-Exam Performance Comparison', () => {
    test('should provide comparative analytics across exams', async () => {
      const userProgress = {
        JAMB: { averageScore: 85, sessionsCompleted: 20, timeSpent: 1800 },
        WAEC: { averageScore: 78, sessionsCompleted: 15, timeSpent: 1350 },
        NECO: { averageScore: 82, sessionsCompleted: 18, timeSpent: 1620 },
      };

      const comparison = await quizService.generateCrossExamComparison(mockUser.uid, userProgress);

      expect(comparison.strongestExam).toBe('JAMB');
      expect(comparison.weakestExam).toBe('WAEC');
      expect(comparison.recommendations).toContain('Focus more on WAEC preparation');
      expect(comparison.overallReadiness).toBeGreaterThan(0.8);
    });

    test('should track cross-exam session patterns', async () => {
      const sessionHistory = [
        { examType: 'JAMB', date: new Date(), score: 85 },
        { examType: 'WAEC', date: new Date(), score: 75 },
        { examType: 'JAMB', date: new Date(), score: 90 },
        { examType: 'NECO', date: new Date(), score: 80 },
      ];

      const patterns = await quizService.analyzeCrossExamPatterns(sessionHistory);

      expect(patterns.examFrequency['JAMB']).toBe(2);
      expect(patterns.examFrequency['WAEC']).toBe(1);
      expect(patterns.examFrequency['NECO']).toBe(1);
      expect(patterns.averageScores['JAMB']).toBe(87.5);
      expect(patterns.trendAnalysis).toBeDefined();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle invalid exam type combinations gracefully', async () => {
      await expect(
        quizService.createMixedExamSession({
          examTypes: ['INVALID_EXAM' as ExamType],
          subjects: ['Mathematics'],
          duration: 60,
          questionsPerExam: 10,
        })
      ).rejects.toThrow('Invalid exam type');
    });

    test('should handle insufficient questions for cross-exam session', async () => {
      // Mock a scenario where there aren't enough questions
      jest.spyOn(quizService, 'getQuestionsForExam').mockResolvedValue([]);

      const session = await quizService.createMixedExamSession({
        examTypes: ['JAMB', 'WAEC'],
        subjects: ['Mathematics'],
        duration: 60,
        questionsPerExam: 50, // Request more than available
      });

      expect(session.questions.length).toBeLessThan(100);
      expect(session.warnings).toContain('Insufficient questions for requested exam session');
    });

    test('should handle network failures during cross-exam content loading', async () => {
      // Mock network failure
      jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Network error'));

      const result = await offlineManager.initiateSmartDownload();

      expect(result).toBeDefined();
      // Should fallback to cached content or provide appropriate error handling
    });
  });
});

// Helper function to create mock offline packages
global.testHelpers.createMockOfflinePackage = (examType: ExamType, subject: SubjectType) => ({
  id: `${examType.toLowerCase()}_${subject.toLowerCase().replace(/\s+/g, '_')}`,
  examType,
  subject,
  packageType: 'essential' as const,
  questions: Array.from({ length: 20 }, (_, i) =>
    global.testHelpers.createMockQuestion(examType, subject, { id: `${examType}_${subject}_q${i}` })
  ),
  totalSize: 2 * 1024 * 1024, // 2MB
  downloadedAt: new Date(),
  lastUpdated: new Date(),
  version: 1,
  priority: 'high' as const,
  dependencies: [],
});