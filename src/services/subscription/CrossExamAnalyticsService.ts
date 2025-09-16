import {
  CrossExamAnalytics,
  StudyPlanItem,
  UserSubscription
} from '../../types/subscription';
import { ExamType, SubjectType } from '../../types/exam';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ExamPerformanceData {
  examType: ExamType;
  subject: SubjectType;
  questionsAttempted: number;
  correctAnswers: number;
  totalTimeSpent: number; // minutes
  averageTimePerQuestion: number; // seconds
  difficultyLevels: {
    easy: { attempted: number; correct: number };
    medium: { attempted: number; correct: number };
    hard: { attempted: number; correct: number };
    expert: { attempted: number; correct: number };
  };
  topicPerformance: Array<{
    topic: string;
    attempted: number;
    correct: number;
    averageTime: number;
  }>;
  sessionHistory: Array<{
    date: Date;
    score: number;
    timeSpent: number;
    questionsCount: number;
  }>;
}

export interface CrossExamInsight {
  type: 'strength' | 'weakness' | 'improvement' | 'recommendation';
  title: string;
  description: string;
  examTypes: ExamType[];
  subjects?: SubjectType[];
  actionable: boolean;
  priority: 'high' | 'medium' | 'low';
  estimatedImpact: number; // 1-10 scale
}

export interface StudyEfficiencyMetrics {
  overallEfficiency: number; // 0-100 scale
  timeUtilization: number; // 0-100 scale
  consistencyScore: number; // 0-100 scale
  adaptabilityScore: number; // 0-100 scale
  focusAreas: string[];
  strengths: string[];
  improvementPotential: number; // 0-100 scale
}

export class CrossExamAnalyticsService {
  private static instance: CrossExamAnalyticsService;
  private performanceCache: Map<string, ExamPerformanceData[]> = new Map();
  private analyticsCache: Map<string, CrossExamAnalytics> = new Map();

  private constructor() {}

  static getInstance(): CrossExamAnalyticsService {
    if (!CrossExamAnalyticsService.instance) {
      CrossExamAnalyticsService.instance = new CrossExamAnalyticsService();
    }
    return CrossExamAnalyticsService.instance;
  }

  /**
   * Generate comprehensive cross-exam analytics for premium users
   */
  async generateCrossExamAnalytics(
    userId: string,
    userSubscription: UserSubscription,
    examTypes: ExamType[]
  ): Promise<CrossExamAnalytics | null> {
    // Check if user has access to cross-exam analytics
    if (!this.hasAnalyticsAccess(userSubscription)) {
      return null;
    }

    // Check cache first
    const cacheKey = `${userId}_${examTypes.join('_')}`;
    if (this.analyticsCache.has(cacheKey)) {
      const cached = this.analyticsCache.get(cacheKey)!;
      // Return cached if less than 1 hour old
      if (Date.now() - cached.generatedAt.getTime() < 3600000) {
        return cached;
      }
    }

    try {
      // Load performance data for all exam types
      const performanceData = await this.loadPerformanceData(userId, examTypes);

      if (performanceData.length === 0) {
        return null;
      }

      // Generate analytics
      const analytics = await this.processAnalytics(userId, performanceData, examTypes);

      // Cache the results
      this.analyticsCache.set(cacheKey, analytics);
      await this.saveAnalyticsToStorage(userId, analytics);

      return analytics;

    } catch (error) {
      console.error('Failed to generate cross-exam analytics:', error);
      return null;
    }
  }

  /**
   * Get performance comparison between exams
   */
  async getPerformanceComparison(
    userId: string,
    examTypes: ExamType[],
    subjects?: SubjectType[]
  ): Promise<{
    averageScores: Record<ExamType, number>;
    timeSpentComparison: Record<ExamType, number>;
    difficultyPreference: Record<ExamType, string>;
    consistencyScores: Record<ExamType, number>;
    improvementRates: Record<ExamType, number>;
  } | null> {
    const performanceData = await this.loadPerformanceData(userId, examTypes);

    if (performanceData.length === 0) {
      return null;
    }

    const comparison = {
      averageScores: {} as Record<ExamType, number>,
      timeSpentComparison: {} as Record<ExamType, number>,
      difficultyPreference: {} as Record<ExamType, string>,
      consistencyScores: {} as Record<ExamType, number>,
      improvementRates: {} as Record<ExamType, number>
    };

    examTypes.forEach(examType => {
      const examData = performanceData.filter(d => d.examType === examType);

      if (subjects) {
        // Filter by subjects if specified
        examData.filter(d => subjects.includes(d.subject));
      }

      if (examData.length === 0) {
        comparison.averageScores[examType] = 0;
        comparison.timeSpentComparison[examType] = 0;
        comparison.difficultyPreference[examType] = 'medium';
        comparison.consistencyScores[examType] = 0;
        comparison.improvementRates[examType] = 0;
        return;
      }

      // Calculate average scores
      const totalQuestions = examData.reduce((sum, d) => sum + d.questionsAttempted, 0);
      const totalCorrect = examData.reduce((sum, d) => sum + d.correctAnswers, 0);
      comparison.averageScores[examType] = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;

      // Calculate total time spent
      comparison.timeSpentComparison[examType] = examData.reduce((sum, d) => sum + d.totalTimeSpent, 0);

      // Determine difficulty preference
      comparison.difficultyPreference[examType] = this.calculateDifficultyPreference(examData);

      // Calculate consistency score
      comparison.consistencyScores[examType] = this.calculateConsistencyScore(examData);

      // Calculate improvement rate
      comparison.improvementRates[examType] = this.calculateImprovementRate(examData);
    });

    return comparison;
  }

  /**
   * Generate cross-exam insights and recommendations
   */
  async generateCrossExamInsights(
    userId: string,
    examTypes: ExamType[]
  ): Promise<CrossExamInsight[]> {
    const performanceData = await this.loadPerformanceData(userId, examTypes);
    const insights: CrossExamInsight[] = [];

    if (performanceData.length < 2) {
      return insights; // Need at least 2 exam types for comparison
    }

    // Analyze strengths across exams
    const strengthInsights = this.analyzeStrengths(performanceData, examTypes);
    insights.push(...strengthInsights);

    // Analyze weaknesses across exams
    const weaknessInsights = this.analyzeWeaknesses(performanceData, examTypes);
    insights.push(...weaknessInsights);

    // Analyze improvement patterns
    const improvementInsights = this.analyzeImprovementPatterns(performanceData, examTypes);
    insights.push(...improvementInsights);

    // Generate recommendations
    const recommendations = this.generateRecommendations(performanceData, examTypes);
    insights.push(...recommendations);

    // Sort by priority and impact
    return insights.sort((a, b) => {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityWeight[b.priority] - priorityWeight[a.priority];

      if (priorityDiff !== 0) return priorityDiff;
      return b.estimatedImpact - a.estimatedImpact;
    });
  }

  /**
   * Calculate study efficiency metrics across exams
   */
  async calculateStudyEfficiencyMetrics(
    userId: string,
    examTypes: ExamType[]
  ): Promise<StudyEfficiencyMetrics | null> {
    const performanceData = await this.loadPerformanceData(userId, examTypes);

    if (performanceData.length === 0) {
      return null;
    }

    // Calculate overall efficiency (accuracy vs time spent)
    const totalQuestions = performanceData.reduce((sum, d) => sum + d.questionsAttempted, 0);
    const totalCorrect = performanceData.reduce((sum, d) => sum + d.correctAnswers, 0);
    const totalTime = performanceData.reduce((sum, d) => sum + d.totalTimeSpent, 0);

    const accuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) : 0;
    const timePerQuestion = totalQuestions > 0 ? (totalTime * 60) / totalQuestions : 0; // seconds

    // Efficiency: balance between accuracy and speed
    const overallEfficiency = this.calculateEfficiencyScore(accuracy, timePerQuestion);

    // Time utilization: how well time is used across sessions
    const timeUtilization = this.calculateTimeUtilization(performanceData);

    // Consistency: how consistent performance is across sessions
    const consistencyScore = this.calculateOverallConsistency(performanceData);

    // Adaptability: how well user adapts to different exam formats
    const adaptabilityScore = this.calculateAdaptabilityScore(performanceData, examTypes);

    // Identify focus areas and strengths
    const { focusAreas, strengths } = this.identifyFocusAreasAndStrengths(performanceData);

    // Calculate improvement potential
    const improvementPotential = this.calculateImprovementPotential(performanceData);

    return {
      overallEfficiency,
      timeUtilization,
      consistencyScore,
      adaptabilityScore,
      focusAreas,
      strengths,
      improvementPotential
    };
  }

  /**
   * Generate personalized study plan based on cross-exam analysis
   */
  async generateCrossExamStudyPlan(
    userId: string,
    examTypes: ExamType[],
    targetDate?: Date,
    dailyStudyTime?: number // minutes
  ): Promise<StudyPlanItem[]> {
    const performanceData = await this.loadPerformanceData(userId, examTypes);
    const insights = await this.generateCrossExamInsights(userId, examTypes);

    const studyPlan: StudyPlanItem[] = [];

    // Prioritize based on weaknesses and upcoming exam dates
    const weakAreas = insights
      .filter(insight => insight.type === 'weakness')
      .sort((a, b) => b.estimatedImpact - a.estimatedImpact);

    // Create study items for weak areas
    weakAreas.forEach(weakness => {
      if (weakness.subjects) {
        weakness.subjects.forEach(subject => {
          weakness.examTypes.forEach(examType => {
            studyPlan.push({
              examType,
              subject,
              topic: this.getWeakestTopic(performanceData, examType, subject),
              priority: weakness.priority,
              estimatedTime: this.estimateStudyTime(weakness.priority, dailyStudyTime),
              questionsRecommended: this.calculateRecommendedQuestions(weakness.priority),
              deadline: this.calculateDeadline(targetDate, weakness.priority)
            });
          });
        });
      }
    });

    // Add maintenance items for strong areas
    const strengths = insights.filter(insight => insight.type === 'strength');
    strengths.forEach(strength => {
      if (strength.subjects) {
        strength.subjects.forEach(subject => {
          strength.examTypes.forEach(examType => {
            studyPlan.push({
              examType,
              subject,
              topic: 'Review and maintain',
              priority: 'low',
              estimatedTime: Math.floor((dailyStudyTime || 60) * 0.2), // 20% of daily time
              questionsRecommended: 10,
              deadline: targetDate
            });
          });
        });
      }
    });

    return studyPlan.sort((a, b) => {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    });
  }

  // Private helper methods

  private hasAnalyticsAccess(subscription: UserSubscription): boolean {
    const analyticsEnabledTiers = [
      'dual_exam_bundle',
      'all_access_pass',
      'student_annual',
      'waec_neco_prep',
      'complete_secondary'
    ];

    return analyticsEnabledTiers.includes(subscription.tier);
  }

  private async loadPerformanceData(
    userId: string,
    examTypes: ExamType[]
  ): Promise<ExamPerformanceData[]> {
    const cacheKey = `${userId}_performance`;

    if (this.performanceCache.has(cacheKey)) {
      return this.performanceCache.get(cacheKey)!.filter(d => examTypes.includes(d.examType));
    }

    try {
      const dataJson = await AsyncStorage.getItem(`performance_data_${userId}`);
      const data: ExamPerformanceData[] = dataJson ? JSON.parse(dataJson) : [];

      this.performanceCache.set(cacheKey, data);

      return data.filter(d => examTypes.includes(d.examType));
    } catch (error) {
      console.error('Failed to load performance data:', error);
      return [];
    }
  }

  private async processAnalytics(
    userId: string,
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): Promise<CrossExamAnalytics> {
    // Group data by exam types and subjects
    const examComparisons = this.groupPerformanceByExamAndSubject(performanceData, examTypes);

    // Calculate overall metrics
    const overallMetrics = this.calculateOverallMetrics(performanceData);

    // Generate recommendations
    const recommendations = await this.generateCrossExamRecommendations(performanceData, examTypes);

    return {
      userId,
      examComparisons,
      overallMetrics,
      generatedAt: new Date()
    };
  }

  private groupPerformanceByExamAndSubject(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): any[] {
    const examGroups = new Map<string, ExamPerformanceData[]>();

    // Group by combination of exam types
    const examTypeCombinations = this.generateExamTypeCombinations(examTypes);

    examTypeCombinations.forEach(combination => {
      const combinationKey = combination.join('_');
      const relevantData = performanceData.filter(d => combination.includes(d.examType));

      if (relevantData.length > 0) {
        examGroups.set(combinationKey, relevantData);
      }
    });

    return Array.from(examGroups.entries()).map(([key, data]) => {
      const examTypesInGroup = key.split('_') as ExamType[];
      const subjectsInGroup = [...new Set(data.map(d => d.subject))];

      return {
        examTypes: examTypesInGroup,
        subjects: subjectsInGroup,
        performanceComparison: this.calculatePerformanceComparison(data, examTypesInGroup),
        recommendations: this.generateGroupRecommendations(data, examTypesInGroup)
      };
    });
  }

  private calculateOverallMetrics(performanceData: ExamPerformanceData[]): any {
    const totalStudyTime = performanceData.reduce((sum, d) => sum + d.totalTimeSpent, 0);
    const totalQuestions = performanceData.reduce((sum, d) => sum + d.questionsAttempted, 0);
    const totalCorrect = performanceData.reduce((sum, d) => sum + d.correctAnswers, 0);

    const averageAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) : 0;
    const consistencyScore = this.calculateOverallConsistency(performanceData);
    const improvementRate = this.calculateOverallImprovementRate(performanceData);

    return {
      totalStudyTime,
      questionsAnswered: totalQuestions,
      averageAccuracy,
      consistencyScore,
      improvementRate
    };
  }

  private calculateDifficultyPreference(examData: ExamPerformanceData[]): string {
    const difficultyScores = { easy: 0, medium: 0, hard: 0, expert: 0 };

    examData.forEach(data => {
      Object.entries(data.difficultyLevels).forEach(([level, stats]) => {
        const accuracy = stats.attempted > 0 ? stats.correct / stats.attempted : 0;
        difficultyScores[level as keyof typeof difficultyScores] += accuracy * stats.attempted;
      });
    });

    const bestDifficulty = Object.entries(difficultyScores).reduce((a, b) =>
      difficultyScores[a[0] as keyof typeof difficultyScores] >
      difficultyScores[b[0] as keyof typeof difficultyScores] ? a : b
    )[0];

    return bestDifficulty;
  }

  private calculateConsistencyScore(examData: ExamPerformanceData[]): number {
    if (examData.length === 0) return 0;

    const scores = examData
      .flatMap(d => d.sessionHistory.map(s => s.score))
      .filter(score => score > 0);

    if (scores.length < 2) return 50; // Default for insufficient data

    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    const standardDeviation = Math.sqrt(variance);

    // Lower standard deviation = higher consistency
    // Convert to 0-100 scale (inverse relationship)
    return Math.max(0, 100 - (standardDeviation * 2));
  }

  private calculateImprovementRate(examData: ExamPerformanceData[]): number {
    if (examData.length === 0) return 0;

    const allSessions = examData
      .flatMap(d => d.sessionHistory)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (allSessions.length < 3) return 0; // Need at least 3 sessions

    const firstThird = allSessions.slice(0, Math.floor(allSessions.length / 3));
    const lastThird = allSessions.slice(-Math.floor(allSessions.length / 3));

    const firstAverage = firstThird.reduce((sum, s) => sum + s.score, 0) / firstThird.length;
    const lastAverage = lastThird.reduce((sum, s) => sum + s.score, 0) / lastThird.length;

    return lastAverage - firstAverage; // Improvement in percentage points
  }

  private analyzeStrengths(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): CrossExamInsight[] {
    const insights: CrossExamInsight[] = [];

    // Find subjects with consistently high performance across exams
    const subjectPerformance = new Map<SubjectType, number[]>();

    performanceData.forEach(data => {
      const accuracy = data.questionsAttempted > 0 ? (data.correctAnswers / data.questionsAttempted) * 100 : 0;

      if (!subjectPerformance.has(data.subject)) {
        subjectPerformance.set(data.subject, []);
      }
      subjectPerformance.get(data.subject)!.push(accuracy);
    });

    subjectPerformance.forEach((scores, subject) => {
      const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;

      if (averageScore > 80) { // Strong performance threshold
        insights.push({
          type: 'strength',
          title: `Strong in ${subject}`,
          description: `Consistently performing well in ${subject} across exams with ${averageScore.toFixed(1)}% accuracy`,
          examTypes: examTypes.filter(exam =>
            performanceData.some(d => d.examType === exam && d.subject === subject)
          ),
          subjects: [subject],
          actionable: false,
          priority: 'low',
          estimatedImpact: 3
        });
      }
    });

    return insights;
  }

  private analyzeWeaknesses(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): CrossExamInsight[] {
    const insights: CrossExamInsight[] = [];

    // Find subjects with low performance that appear in multiple exams
    const subjectPerformance = new Map<SubjectType, { scores: number[]; examTypes: ExamType[] }>();

    performanceData.forEach(data => {
      const accuracy = data.questionsAttempted > 0 ? (data.correctAnswers / data.questionsAttempted) * 100 : 0;

      if (!subjectPerformance.has(data.subject)) {
        subjectPerformance.set(data.subject, { scores: [], examTypes: [] });
      }

      const subjectData = subjectPerformance.get(data.subject)!;
      subjectData.scores.push(accuracy);

      if (!subjectData.examTypes.includes(data.examType)) {
        subjectData.examTypes.push(data.examType);
      }
    });

    subjectPerformance.forEach((data, subject) => {
      const averageScore = data.scores.reduce((sum, score) => sum + score, 0) / data.scores.length;

      if (averageScore < 60 && data.examTypes.length > 1) { // Weak across multiple exams
        insights.push({
          type: 'weakness',
          title: `Needs improvement in ${subject}`,
          description: `Performance below 60% in ${subject} across multiple exams (${averageScore.toFixed(1)}% average)`,
          examTypes: data.examTypes,
          subjects: [subject],
          actionable: true,
          priority: 'high',
          estimatedImpact: 8
        });
      }
    });

    return insights;
  }

  private analyzeImprovementPatterns(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): CrossExamInsight[] {
    const insights: CrossExamInsight[] = [];

    // Analyze improvement trends across exams
    examTypes.forEach(examType => {
      const examData = performanceData.filter(d => d.examType === examType);
      const improvementRate = this.calculateImprovementRate(examData);

      if (improvementRate > 10) { // Significant improvement
        insights.push({
          type: 'improvement',
          title: `Improving in ${examType}`,
          description: `Showing strong improvement trend in ${examType} (+${improvementRate.toFixed(1)}% improvement)`,
          examTypes: [examType],
          actionable: false,
          priority: 'medium',
          estimatedImpact: 5
        });
      }
    });

    return insights;
  }

  private generateRecommendations(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): CrossExamInsight[] {
    const insights: CrossExamInsight[] = [];

    // Recommend time allocation adjustments
    const timeByExam = new Map<ExamType, number>();
    const performanceByExam = new Map<ExamType, number>();

    performanceData.forEach(data => {
      const currentTime = timeByExam.get(data.examType) || 0;
      timeByExam.set(data.examType, currentTime + data.totalTimeSpent);

      const accuracy = data.questionsAttempted > 0 ? (data.correctAnswers / data.questionsAttempted) * 100 : 0;
      const currentPerf = performanceByExam.get(data.examType) || 0;
      performanceByExam.set(data.examType, Math.max(currentPerf, accuracy));
    });

    // Find exams with low performance but high time investment
    examTypes.forEach(examType => {
      const time = timeByExam.get(examType) || 0;
      const performance = performanceByExam.get(examType) || 0;

      if (performance < 70 && time > 0) {
        insights.push({
          type: 'recommendation',
          title: `Optimize study approach for ${examType}`,
          description: `Consider changing study methods for ${examType} - current approach may not be effective`,
          examTypes: [examType],
          actionable: true,
          priority: 'medium',
          estimatedImpact: 6
        });
      }
    });

    return insights;
  }

  // Additional helper methods...

  private generateExamTypeCombinations(examTypes: ExamType[]): ExamType[][] {
    const combinations: ExamType[][] = [];

    // Single exams
    examTypes.forEach(exam => combinations.push([exam]));

    // Pairs of exams
    for (let i = 0; i < examTypes.length; i++) {
      for (let j = i + 1; j < examTypes.length; j++) {
        combinations.push([examTypes[i], examTypes[j]]);
      }
    }

    // All exams together if more than 2
    if (examTypes.length > 2) {
      combinations.push(examTypes);
    }

    return combinations;
  }

  private calculatePerformanceComparison(data: ExamPerformanceData[], examTypes: ExamType[]): any {
    // Implementation would calculate detailed performance comparisons
    return {
      averageScores: {},
      timeSpentComparison: {},
      difficultyPreference: {},
      strongestAreas: [],
      weakestAreas: []
    };
  }

  private generateGroupRecommendations(data: ExamPerformanceData[], examTypes: ExamType[]): any {
    return {
      focusAreas: [],
      studyPlan: [],
      timeAllocation: {}
    };
  }

  private calculateEfficiencyScore(accuracy: number, timePerQuestion: number): number {
    // Balance between accuracy and speed
    // Optimal time per question is around 90 seconds for most exams
    const optimalTime = 90;
    const timeEfficiency = Math.max(0, 100 - Math.abs(timePerQuestion - optimalTime));

    return (accuracy * 100 + timeEfficiency) / 2;
  }

  private calculateTimeUtilization(performanceData: ExamPerformanceData[]): number {
    // Implementation would analyze how effectively time is used
    return 75; // Placeholder
  }

  private calculateOverallConsistency(performanceData: ExamPerformanceData[]): number {
    const allScores = performanceData.flatMap(d =>
      d.sessionHistory.map(s => s.score)
    );

    if (allScores.length < 2) return 50;

    const mean = allScores.reduce((sum, score) => sum + score, 0) / allScores.length;
    const variance = allScores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / allScores.length;

    return Math.max(0, 100 - Math.sqrt(variance));
  }

  private calculateAdaptabilityScore(performanceData: ExamPerformanceData[], examTypes: ExamType[]): number {
    if (examTypes.length < 2) return 50;

    // Calculate performance variance across exam types
    const examPerformances = examTypes.map(examType => {
      const examData = performanceData.filter(d => d.examType === examType);
      const totalQuestions = examData.reduce((sum, d) => sum + d.questionsAttempted, 0);
      const totalCorrect = examData.reduce((sum, d) => sum + d.correctAnswers, 0);

      return totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    });

    const mean = examPerformances.reduce((sum, score) => sum + score, 0) / examPerformances.length;
    const variance = examPerformances.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / examPerformances.length;

    // Lower variance across exams = higher adaptability
    return Math.max(0, 100 - Math.sqrt(variance) * 2);
  }

  private identifyFocusAreasAndStrengths(performanceData: ExamPerformanceData[]): {
    focusAreas: string[];
    strengths: string[];
  } {
    const subjectPerformance = new Map<SubjectType, number>();

    performanceData.forEach(data => {
      const accuracy = data.questionsAttempted > 0 ? (data.correctAnswers / data.questionsAttempted) * 100 : 0;
      subjectPerformance.set(data.subject, (subjectPerformance.get(data.subject) || 0) + accuracy);
    });

    const focusAreas: string[] = [];
    const strengths: string[] = [];

    subjectPerformance.forEach((totalScore, subject) => {
      const avgScore = totalScore / performanceData.filter(d => d.subject === subject).length;

      if (avgScore < 60) {
        focusAreas.push(subject);
      } else if (avgScore > 80) {
        strengths.push(subject);
      }
    });

    return { focusAreas, strengths };
  }

  private calculateImprovementPotential(performanceData: ExamPerformanceData[]): number {
    // Calculate improvement potential based on current performance and trends
    const overallAccuracy = this.calculateOverallMetrics(performanceData).averageAccuracy * 100;

    // Higher potential for improvement if current performance is lower
    const potentialFromCurrent = Math.max(0, 100 - overallAccuracy);

    // Factor in improvement trends
    const improvementRate = this.calculateOverallImprovementRate(performanceData);

    return Math.min(100, potentialFromCurrent + (improvementRate * 2));
  }

  private calculateOverallImprovementRate(performanceData: ExamPerformanceData[]): number {
    const allSessions = performanceData
      .flatMap(d => d.sessionHistory)
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (allSessions.length < 5) return 0;

    const firstHalf = allSessions.slice(0, Math.floor(allSessions.length / 2));
    const secondHalf = allSessions.slice(Math.floor(allSessions.length / 2));

    const firstAverage = firstHalf.reduce((sum, s) => sum + s.score, 0) / firstHalf.length;
    const secondAverage = secondHalf.reduce((sum, s) => sum + s.score, 0) / secondHalf.length;

    return secondAverage - firstAverage;
  }

  private async generateCrossExamRecommendations(
    performanceData: ExamPerformanceData[],
    examTypes: ExamType[]
  ): Promise<any> {
    // Generate specific recommendations based on cross-exam analysis
    return {
      focusAreas: [],
      studyPlan: [],
      timeAllocation: {}
    };
  }

  private getWeakestTopic(performanceData: ExamPerformanceData[], examType: ExamType, subject: SubjectType): string {
    const relevantData = performanceData.find(d => d.examType === examType && d.subject === subject);

    if (!relevantData || relevantData.topicPerformance.length === 0) {
      return 'General review';
    }

    const weakestTopic = relevantData.topicPerformance
      .sort((a, b) => (a.correct / a.attempted) - (b.correct / b.attempted))[0];

    return weakestTopic.topic;
  }

  private estimateStudyTime(priority: 'high' | 'medium' | 'low', dailyStudyTime?: number): number {
    const defaultTime = dailyStudyTime || 60;

    switch (priority) {
      case 'high': return Math.floor(defaultTime * 0.4);
      case 'medium': return Math.floor(defaultTime * 0.3);
      case 'low': return Math.floor(defaultTime * 0.2);
      default: return Math.floor(defaultTime * 0.3);
    }
  }

  private calculateRecommendedQuestions(priority: 'high' | 'medium' | 'low'): number {
    switch (priority) {
      case 'high': return 25;
      case 'medium': return 15;
      case 'low': return 10;
      default: return 15;
    }
  }

  private calculateDeadline(targetDate?: Date, priority?: 'high' | 'medium' | 'low'): Date | undefined {
    if (!targetDate) return undefined;

    const daysFromTarget = {
      high: 7,
      medium: 14,
      low: 30
    };

    const deadline = new Date(targetDate);
    deadline.setDate(deadline.getDate() - (daysFromTarget[priority || 'medium']));

    return deadline;
  }

  private async saveAnalyticsToStorage(userId: string, analytics: CrossExamAnalytics): Promise<void> {
    try {
      await AsyncStorage.setItem(`cross_exam_analytics_${userId}`, JSON.stringify(analytics));
    } catch (error) {
      console.error('Failed to save analytics to storage:', error);
    }
  }
}