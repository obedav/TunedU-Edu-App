import {
  ContentAnalytics,
  QualityFlag,
  ContentQuestion,
  ExamType,
  SubjectType,
  DifficultyLevel
} from '../../types/content';

export interface AnalyticsQuery {
  examType?: ExamType;
  subject?: SubjectType;
  topic?: string;
  difficulty?: DifficultyLevel;
  dateRange?: {
    start: Date;
    end: Date;
  };
  minAttempts?: number;
}

export interface PerformanceReport {
  examType: ExamType;
  subject: SubjectType;
  totalQuestions: number;
  averageCorrectRate: number;
  averageTime: number;
  difficultyAnalysis: {
    difficulty: DifficultyLevel;
    questionCount: number;
    averageCorrectRate: number;
    averageTime: number;
  }[];
  topicPerformance: {
    topic: string;
    questionCount: number;
    averageCorrectRate: number;
    difficulty: number;
  }[];
  qualityIssues: {
    flagType: QualityFlag['type'];
    count: number;
    severity: 'low' | 'medium' | 'high';
  }[];
  recommendations: string[];
}

export interface ContentQualityReport {
  overallQuality: number;
  totalQuestions: number;
  expertRating: number;
  flaggedQuestions: number;
  qualityDistribution: {
    excellent: number;
    good: number;
    fair: number;
    poor: number;
  };
  commonIssues: {
    issue: string;
    frequency: number;
    impact: 'high' | 'medium' | 'low';
  }[];
  improvementSuggestions: string[];
}

export class ContentAnalyticsService {
  private analytics: Map<string, ContentAnalytics> = new Map();
  private questionAttempts: Map<string, { attempts: number; correct: number; totalTime: number }> = new Map();

  constructor() {
    this.initializeTestData();
  }

  /**
   * Record question attempt
   */
  recordAttempt(
    questionId: string,
    isCorrect: boolean,
    timeSpent: number,
    userId: string,
    examType: ExamType,
    subject: SubjectType
  ): void {
    let analytics = this.analytics.get(questionId);

    if (!analytics) {
      analytics = this.initializeAnalytics(questionId, examType, subject);
      this.analytics.set(questionId, analytics);
    }

    // Update basic metrics
    analytics.totalAttempts++;
    if (isCorrect) {
      analytics.correctAttempts++;
    }

    // Update average time (rolling average)
    analytics.averageTime = (analytics.averageTime * (analytics.totalAttempts - 1) + timeSpent) / analytics.totalAttempts;

    // Recalculate difficulty and discrimination indices
    this.updateStatisticalIndices(analytics);

    // Update popularity score
    this.updatePopularityScore(analytics);

    // Check for quality flags
    this.checkQualityFlags(analytics);

    this.analytics.set(questionId, analytics);
  }

  /**
   * Get analytics for a specific question
   */
  getQuestionAnalytics(questionId: string): ContentAnalytics | null {
    return this.analytics.get(questionId) || null;
  }

  /**
   * Generate performance report for exam type and subject
   */
  generatePerformanceReport(examType: ExamType, subject?: SubjectType): PerformanceReport {
    const query: AnalyticsQuery = { examType, subject };
    const filteredAnalytics = this.queryAnalytics(query);

    if (filteredAnalytics.length === 0) {
      return this.getEmptyPerformanceReport(examType, subject || 'Mathematics');
    }

    const totalQuestions = filteredAnalytics.length;
    const averageCorrectRate = filteredAnalytics.reduce(
      (sum, analytics) => sum + (analytics.correctAttempts / Math.max(analytics.totalAttempts, 1)), 0
    ) / totalQuestions;

    const averageTime = filteredAnalytics.reduce(
      (sum, analytics) => sum + analytics.averageTime, 0
    ) / totalQuestions;

    // Difficulty analysis
    const difficultyMap = new Map<DifficultyLevel, { questions: ContentAnalytics[]; }>();
    filteredAnalytics.forEach(analytics => {
      const suggestedDifficulty = analytics.suggestedDifficulty || this.inferDifficulty(analytics);
      if (!difficultyMap.has(suggestedDifficulty)) {
        difficultyMap.set(suggestedDifficulty, { questions: [] });
      }
      difficultyMap.get(suggestedDifficulty)!.questions.push(analytics);
    });

    const difficultyAnalysis = Array.from(difficultyMap.entries()).map(([difficulty, data]) => ({
      difficulty,
      questionCount: data.questions.length,
      averageCorrectRate: data.questions.reduce(
        (sum, analytics) => sum + (analytics.correctAttempts / Math.max(analytics.totalAttempts, 1)), 0
      ) / data.questions.length,
      averageTime: data.questions.reduce(
        (sum, analytics) => sum + analytics.averageTime, 0
      ) / data.questions.length
    }));

    // Topic performance (simulated based on question ID patterns)
    const topicPerformance = this.generateTopicPerformance(filteredAnalytics, subject || 'Mathematics');

    // Quality issues analysis
    const qualityIssues = this.analyzeQualityIssues(filteredAnalytics);

    // Generate recommendations
    const recommendations = this.generateRecommendations(filteredAnalytics, examType, subject);

    return {
      examType,
      subject: subject || 'Mathematics',
      totalQuestions,
      averageCorrectRate,
      averageTime,
      difficultyAnalysis,
      topicPerformance,
      qualityIssues,
      recommendations
    };
  }

  /**
   * Generate content quality report
   */
  generateQualityReport(query?: AnalyticsQuery): ContentQualityReport {
    const filteredAnalytics = query ? this.queryAnalytics(query) : Array.from(this.analytics.values());

    if (filteredAnalytics.length === 0) {
      return this.getEmptyQualityReport();
    }

    const totalQuestions = filteredAnalytics.length;
    const expertRating = filteredAnalytics.reduce(
      (sum, analytics) => sum + analytics.expertRating, 0
    ) / totalQuestions;

    const flaggedQuestions = filteredAnalytics.filter(
      analytics => analytics.qualityFlags.length > 0
    ).length;

    // Calculate overall quality score
    const overallQuality = this.calculateOverallQuality(filteredAnalytics);

    // Quality distribution
    const qualityDistribution = this.categorizeQualityDistribution(filteredAnalytics);

    // Common issues analysis
    const commonIssues = this.analyzeCommonIssues(filteredAnalytics);

    // Improvement suggestions
    const improvementSuggestions = this.generateImprovementSuggestions(filteredAnalytics, commonIssues);

    return {
      overallQuality,
      totalQuestions,
      expertRating,
      flaggedQuestions,
      qualityDistribution,
      commonIssues,
      improvementSuggestions
    };
  }

  /**
   * Get trending questions (most popular/recent)
   */
  getTrendingQuestions(examType: ExamType, limit: number = 10): ContentAnalytics[] {
    const filtered = Array.from(this.analytics.values()).filter(
      analytics => analytics.examType === examType
    );

    return filtered
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, limit);
  }

  /**
   * Get questions needing review
   */
  getQuestionsNeedingReview(examType: ExamType, subject?: SubjectType): ContentAnalytics[] {
    const query: AnalyticsQuery = { examType, subject };
    const filtered = this.queryAnalytics(query);

    return filtered.filter(analytics => {
      // Questions need review if:
      // 1. High report count
      // 2. Low discrimination index
      // 3. Very high or very low difficulty index
      // 4. Recent quality flags

      const hasHighReports = analytics.reportCount > 5;
      const lowDiscrimination = analytics.discriminationIndex < 0.2;
      const extremeDifficulty = analytics.difficultyIndex < 0.1 || analytics.difficultyIndex > 0.9;
      const recentFlags = analytics.qualityFlags.some(
        flag => flag.lastReported.getTime() > Date.now() - (7 * 24 * 60 * 60 * 1000) // Within last week
      );

      return hasHighReports || lowDiscrimination || extremeDifficulty || recentFlags;
    });
  }

  /**
   * Get cross-exam usage statistics
   */
  getCrossExamUsage(questionId: string): Record<ExamType, number> {
    const analytics = this.analytics.get(questionId);
    return analytics?.crossExamUsage || {} as Record<ExamType, number>;
  }

  /**
   * Update question rating from expert review
   */
  updateExpertRating(questionId: string, rating: number, reviewDate: Date): void {
    const analytics = this.analytics.get(questionId);
    if (analytics) {
      analytics.expertRating = rating;
      analytics.lastReviewed = reviewDate;
      this.analytics.set(questionId, analytics);
    }
  }

  /**
   * Flag question for quality issues
   */
  flagQuestion(
    questionId: string,
    flagType: QualityFlag['type'],
    severity: QualityFlag['severity'],
    description: string
  ): void {
    const analytics = this.analytics.get(questionId);
    if (!analytics) return;

    const existingFlag = analytics.qualityFlags.find(flag => flag.type === flagType);

    if (existingFlag) {
      existingFlag.reportCount++;
      existingFlag.lastReported = new Date();
      if (severity === 'high') {
        existingFlag.severity = severity; // Upgrade severity if needed
      }
    } else {
      analytics.qualityFlags.push({
        type: flagType,
        severity,
        reportCount: 1,
        lastReported: new Date(),
        description
      });
    }

    analytics.reportCount++;
    analytics.lastReported = new Date();
    this.analytics.set(questionId, analytics);
  }

  // Private helper methods

  private initializeAnalytics(questionId: string, examType: ExamType, subject: SubjectType): ContentAnalytics {
    return {
      questionId,
      examType,
      subject,
      totalAttempts: 0,
      correctAttempts: 0,
      averageTime: 0,
      difficultyIndex: 0.5,
      discriminationIndex: 0.5,
      reportCount: 0,
      expertRating: 3.0,
      lastReviewed: new Date(),
      popularityScore: 0,
      recentUsage: 0,
      crossExamUsage: {} as Record<ExamType, number>,
      qualityFlags: []
    };
  }

  private updateStatisticalIndices(analytics: ContentAnalytics): void {
    if (analytics.totalAttempts === 0) return;

    // Update difficulty index (percentage who got it correct)
    analytics.difficultyIndex = analytics.correctAttempts / analytics.totalAttempts;

    // Simplified discrimination index calculation
    // In a real system, this would compare high-ability vs low-ability students
    const correctRate = analytics.difficultyIndex;
    analytics.discriminationIndex = Math.abs(0.5 - correctRate) * 2; // Simplified calculation
  }

  private updatePopularityScore(analytics: ContentAnalytics): void {
    // Simple popularity score based on recent usage and total attempts
    const recentWeight = 0.7;
    const totalWeight = 0.3;

    analytics.popularityScore =
      (analytics.recentUsage * recentWeight) +
      (Math.min(analytics.totalAttempts / 100, 1) * totalWeight * 100);
  }

  private checkQualityFlags(analytics: ContentAnalytics): void {
    // Check for automatic quality flags based on performance

    // Too easy flag
    if (analytics.difficultyIndex > 0.95 && analytics.totalAttempts > 20) {
      this.addQualityFlag(analytics, 'too_easy', 'medium', 'Very high success rate indicates question may be too easy');
    }

    // Too hard flag
    if (analytics.difficultyIndex < 0.05 && analytics.totalAttempts > 20) {
      this.addQualityFlag(analytics, 'too_hard', 'medium', 'Very low success rate indicates question may be too hard');
    }

    // Poor discrimination flag
    if (analytics.discriminationIndex < 0.15 && analytics.totalAttempts > 50) {
      this.addQualityFlag(analytics, 'misleading', 'high', 'Low discrimination index suggests question may be misleading');
    }
  }

  private addQualityFlag(
    analytics: ContentAnalytics,
    type: QualityFlag['type'],
    severity: QualityFlag['severity'],
    description: string
  ): void {
    const existingFlag = analytics.qualityFlags.find(flag => flag.type === type);
    if (!existingFlag) {
      analytics.qualityFlags.push({
        type,
        severity,
        reportCount: 1,
        lastReported: new Date(),
        description
      });
    }
  }

  private queryAnalytics(query: AnalyticsQuery): ContentAnalytics[] {
    return Array.from(this.analytics.values()).filter(analytics => {
      if (query.examType && analytics.examType !== query.examType) return false;
      if (query.subject && analytics.subject !== query.subject) return false;
      if (query.minAttempts && analytics.totalAttempts < query.minAttempts) return false;

      if (query.dateRange) {
        const lastReviewed = analytics.lastReviewed;
        if (lastReviewed < query.dateRange.start || lastReviewed > query.dateRange.end) {
          return false;
        }
      }

      return true;
    });
  }

  private inferDifficulty(analytics: ContentAnalytics): DifficultyLevel {
    const difficultyIndex = analytics.difficultyIndex;

    if (difficultyIndex > 0.8) return 'easy';
    if (difficultyIndex > 0.6) return 'medium';
    if (difficultyIndex > 0.3) return 'hard';
    return 'expert';
  }

  private generateTopicPerformance(analytics: ContentAnalytics[], subject: SubjectType): any[] {
    // Simulated topic performance based on subject
    const topics = this.getTopicsForSubject(subject);

    return topics.map(topic => {
      // Simulate topic-specific performance
      const topicQuestions = analytics.filter(a =>
        a.questionId.includes(topic.toLowerCase()) || Math.random() > 0.7
      );

      const questionCount = Math.max(topicQuestions.length, Math.floor(Math.random() * 20) + 5);
      const averageCorrectRate = topicQuestions.length > 0
        ? topicQuestions.reduce((sum, a) => sum + (a.correctAttempts / Math.max(a.totalAttempts, 1)), 0) / topicQuestions.length
        : 0.3 + Math.random() * 0.4;

      const difficulty = averageCorrectRate > 0.7 ? 1 : averageCorrectRate < 0.4 ? 3 : 2;

      return {
        topic,
        questionCount,
        averageCorrectRate,
        difficulty
      };
    });
  }

  private getTopicsForSubject(subject: SubjectType): string[] {
    const topicMap: Record<SubjectType, string[]> = {
      'Mathematics': ['Algebra', 'Geometry', 'Calculus', 'Statistics', 'Trigonometry'],
      'Physics': ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics', 'Waves'],
      'Chemistry': ['Organic Chemistry', 'Inorganic Chemistry', 'Physical Chemistry', 'Analytical Chemistry'],
      'Biology': ['Cell Biology', 'Genetics', 'Ecology', 'Evolution', 'Physiology'],
      'English Language': ['Grammar', 'Comprehension', 'Literature', 'Writing', 'Vocabulary'],
      'Economics': ['Microeconomics', 'Macroeconomics', 'International Trade', 'Development Economics'],
      'Government': ['Political Theory', 'Comparative Politics', 'Public Administration', 'International Relations'],
      'Literature in English': ['Poetry', 'Drama', 'Prose', 'Literary Criticism', 'African Literature'],
      'Geography': ['Physical Geography', 'Human Geography', 'Economic Geography', 'Environmental Geography'],
      'History': ['Ancient History', 'Medieval History', 'Modern History', 'African History'],
      'Agricultural Science': ['Crop Production', 'Animal Husbandry', 'Soil Science', 'Agricultural Economics'],
      'Commerce': ['Business Studies', 'Accounting', 'Marketing', 'Entrepreneurship'],
      'Accounting': ['Financial Accounting', 'Cost Accounting', 'Auditing', 'Taxation'],
      'Further Mathematics': ['Advanced Algebra', 'Complex Numbers', 'Differential Equations', 'Statistics'],
      'Computer Studies': ['Programming', 'Computer Hardware', 'Software Applications', 'Data Processing'],
      'Civic Education': ['Citizenship', 'Government Structure', 'Rights and Duties', 'Democracy'],
      'Technical Drawing': ['Geometric Construction', 'Orthographic Projection', 'Isometric Drawing', 'CAD'],
      'Food and Nutrition': ['Nutrition Science', 'Food Preparation', 'Diet Planning', 'Food Safety'],
      'Health Education': ['Personal Health', 'Community Health', 'Disease Prevention', 'First Aid'],
      'Visual Arts': ['Drawing', 'Painting', 'Sculpture', 'Art History'],
      'Music': ['Music Theory', 'Composition', 'Performance', 'Music History'],
      'French': ['Grammar', 'Vocabulary', 'Conversation', 'Literature'],
      'Arabic': ['Grammar', 'Vocabulary', 'Calligraphy', 'Literature'],
      'Hausa': ['Grammar', 'Vocabulary', 'Literature', 'Culture'],
      'Igbo': ['Grammar', 'Vocabulary', 'Literature', 'Culture'],
      'Yoruba': ['Grammar', 'Vocabulary', 'Literature', 'Culture']
    };

    return topicMap[subject] || ['General Topics'];
  }

  private analyzeQualityIssues(analytics: ContentAnalytics[]): any[] {
    const issueMap = new Map<string, { count: number; severity: 'low' | 'medium' | 'high' }>();

    analytics.forEach(analytic => {
      analytic.qualityFlags.forEach(flag => {
        const key = flag.type;
        if (!issueMap.has(key)) {
          issueMap.set(key, { count: 0, severity: flag.severity });
        }
        const issue = issueMap.get(key)!;
        issue.count += flag.reportCount;
        // Use highest severity
        if (flag.severity === 'high' || (flag.severity === 'medium' && issue.severity === 'low')) {
          issue.severity = flag.severity;
        }
      });
    });

    return Array.from(issueMap.entries()).map(([flagType, data]) => ({
      flagType: flagType as QualityFlag['type'],
      count: data.count,
      severity: data.severity
    }));
  }

  private generateRecommendations(
    analytics: ContentAnalytics[],
    examType: ExamType,
    subject?: SubjectType
  ): string[] {
    const recommendations: string[] = [];
    const totalQuestions = analytics.length;

    if (totalQuestions === 0) {
      recommendations.push('No questions available for analysis');
      return recommendations;
    }

    // Difficulty distribution recommendations
    const easyQuestions = analytics.filter(a => a.difficultyIndex > 0.8).length;
    const hardQuestions = analytics.filter(a => a.difficultyIndex < 0.3).length;

    if (easyQuestions / totalQuestions > 0.5) {
      recommendations.push('Consider adding more challenging questions to improve difficulty balance');
    }

    if (hardQuestions / totalQuestions > 0.3) {
      recommendations.push('Review very difficult questions - many may need simplification or better explanations');
    }

    // Quality recommendations
    const flaggedQuestions = analytics.filter(a => a.qualityFlags.length > 0).length;
    if (flaggedQuestions / totalQuestions > 0.2) {
      recommendations.push('High number of flagged questions detected - prioritize quality review');
    }

    // Performance recommendations
    const lowDiscrimination = analytics.filter(a => a.discriminationIndex < 0.2).length;
    if (lowDiscrimination / totalQuestions > 0.15) {
      recommendations.push('Several questions show poor discrimination - review for clarity and relevance');
    }

    // Exam-specific recommendations
    switch (examType) {
      case 'JAMB':
        recommendations.push('Ensure all questions follow CBT format standards');
        recommendations.push('Focus on time efficiency - average time should be under 100 seconds');
        break;
      case 'WAEC':
        recommendations.push('Balance objective and theory questions according to syllabus');
        recommendations.push('Include practical applications where appropriate');
        break;
      case 'NECO':
        recommendations.push('Emphasize practical and application-based questions');
        recommendations.push('Ensure coverage of all curriculum topics');
        break;
    }

    return recommendations;
  }

  private getEmptyPerformanceReport(examType: ExamType, subject: SubjectType): PerformanceReport {
    return {
      examType,
      subject,
      totalQuestions: 0,
      averageCorrectRate: 0,
      averageTime: 0,
      difficultyAnalysis: [],
      topicPerformance: [],
      qualityIssues: [],
      recommendations: ['No data available for analysis', 'Add questions to begin performance tracking']
    };
  }

  private calculateOverallQuality(analytics: ContentAnalytics[]): number {
    if (analytics.length === 0) return 0;

    const totalScore = analytics.reduce((sum, analytic) => {
      let score = analytic.expertRating * 20; // Base score from expert rating (0-100)

      // Adjust based on quality flags
      const severityPenalty = { low: 5, medium: 10, high: 20 };
      analytic.qualityFlags.forEach(flag => {
        score -= severityPenalty[flag.severity];
      });

      // Adjust based on discrimination index
      if (analytic.discriminationIndex > 0.3) {
        score += 10;
      } else if (analytic.discriminationIndex < 0.15) {
        score -= 15;
      }

      return sum + Math.max(0, Math.min(100, score));
    }, 0);

    return totalScore / analytics.length;
  }

  private categorizeQualityDistribution(analytics: ContentAnalytics[]): {
    excellent: number;
    good: number;
    fair: number;
    poor: number;
  } {
    const distribution = { excellent: 0, good: 0, fair: 0, poor: 0 };

    analytics.forEach(analytic => {
      const score = this.calculateQuestionQualityScore(analytic);

      if (score >= 80) distribution.excellent++;
      else if (score >= 60) distribution.good++;
      else if (score >= 40) distribution.fair++;
      else distribution.poor++;
    });

    return distribution;
  }

  private calculateQuestionQualityScore(analytics: ContentAnalytics): number {
    let score = analytics.expertRating * 20;

    // Adjust for quality flags
    analytics.qualityFlags.forEach(flag => {
      const penalty = { low: 5, medium: 10, high: 20 };
      score -= penalty[flag.severity];
    });

    // Adjust for performance metrics
    if (analytics.discriminationIndex > 0.3) score += 10;
    if (analytics.difficultyIndex > 0.2 && analytics.difficultyIndex < 0.8) score += 5;

    return Math.max(0, Math.min(100, score));
  }

  private analyzeCommonIssues(analytics: ContentAnalytics[]): any[] {
    const issueMap = new Map<string, { frequency: number; impact: 'high' | 'medium' | 'low' }>();

    analytics.forEach(analytic => {
      analytic.qualityFlags.forEach(flag => {
        const issueKey = this.getIssueDescription(flag.type);
        if (!issueMap.has(issueKey)) {
          issueMap.set(issueKey, { frequency: 0, impact: this.getIssueImpact(flag.type) });
        }
        issueMap.get(issueKey)!.frequency += flag.reportCount;
      });
    });

    return Array.from(issueMap.entries())
      .map(([issue, data]) => ({ issue, ...data }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10); // Top 10 issues
  }

  private getIssueDescription(flagType: QualityFlag['type']): string {
    const descriptions: Record<QualityFlag['type'], string> = {
      too_easy: 'Questions are too easy for target difficulty',
      too_hard: 'Questions are too difficult for target difficulty',
      misleading: 'Questions are confusing or misleading',
      outdated: 'Content is outdated or no longer relevant',
      poor_explanation: 'Explanations are unclear or insufficient',
      language_issue: 'Language or grammar issues present'
    };

    return descriptions[flagType] || 'Unknown issue type';
  }

  private getIssueImpact(flagType: QualityFlag['type']): 'high' | 'medium' | 'low' {
    const impacts: Record<QualityFlag['type'], 'high' | 'medium' | 'low'> = {
      too_easy: 'medium',
      too_hard: 'medium',
      misleading: 'high',
      outdated: 'medium',
      poor_explanation: 'high',
      language_issue: 'low'
    };

    return impacts[flagType] || 'medium';
  }

  private generateImprovementSuggestions(analytics: ContentAnalytics[], commonIssues: any[]): string[] {
    const suggestions: string[] = [];

    if (commonIssues.length > 0) {
      const topIssue = commonIssues[0];
      suggestions.push(`Address the most common issue: ${topIssue.issue}`);
    }

    const lowQualityCount = analytics.filter(a => this.calculateQuestionQualityScore(a) < 60).length;
    if (lowQualityCount > analytics.length * 0.2) {
      suggestions.push('Implement systematic quality review process for low-scoring questions');
    }

    const highFlagCount = analytics.filter(a => a.qualityFlags.length > 2).length;
    if (highFlagCount > 0) {
      suggestions.push('Prioritize revision of highly flagged questions');
    }

    suggestions.push('Regular expert review cycles to maintain content quality');
    suggestions.push('Implement automated quality checks during content creation');

    return suggestions;
  }

  private getEmptyQualityReport(): ContentQualityReport {
    return {
      overallQuality: 0,
      totalQuestions: 0,
      expertRating: 0,
      flaggedQuestions: 0,
      qualityDistribution: { excellent: 0, good: 0, fair: 0, poor: 0 },
      commonIssues: [],
      improvementSuggestions: ['No data available for quality analysis', 'Add questions and usage data to begin tracking']
    };
  }

  private initializeTestData(): void {
    // Initialize with some test data for demonstration
    const testQuestions = [
      { id: 'q1', examType: 'JAMB' as ExamType, subject: 'Mathematics' as SubjectType },
      { id: 'q2', examType: 'JAMB' as ExamType, subject: 'Physics' as SubjectType },
      { id: 'q3', examType: 'WAEC' as ExamType, subject: 'Chemistry' as SubjectType },
      { id: 'q4', examType: 'NECO' as ExamType, subject: 'Biology' as SubjectType },
    ];

    testQuestions.forEach(q => {
      const analytics = this.initializeAnalytics(q.id, q.examType, q.subject);

      // Simulate some usage data
      analytics.totalAttempts = Math.floor(Math.random() * 100) + 10;
      analytics.correctAttempts = Math.floor(analytics.totalAttempts * (0.3 + Math.random() * 0.4));
      analytics.averageTime = 60 + Math.random() * 120;
      analytics.expertRating = 2 + Math.random() * 3;

      this.updateStatisticalIndices(analytics);
      this.updatePopularityScore(analytics);
      this.checkQualityFlags(analytics);

      this.analytics.set(q.id, analytics);
    });
  }
}