import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AdContext,
  AdPlacement,
  AdRevenueSplit,
  AdAnalytics,
  AdMetrics,
  ExamSeasonConfig,
  AdCategory,
} from '../../types/ads';
import { ExamType } from '../../types/exam';

export class RevenueOptimizationService {
  private baseRevenueSplits: AdRevenueSplit[] = [
    {
      examType: 'JAMB',
      baseRate: 2.5, // Higher base rate for JAMB (university entrance)
      seasonalMultiplier: 2.0, // Double during JAMB season
      userEngagementBonus: 0.3,
      contextualRelevanceBonus: 0.4,
    },
    {
      examType: 'WAEC',
      baseRate: 2.0,
      seasonalMultiplier: 1.6,
      userEngagementBonus: 0.25,
      contextualRelevanceBonus: 0.35,
    },
    {
      examType: 'NECO',
      baseRate: 1.8,
      seasonalMultiplier: 1.5,
      userEngagementBonus: 0.25,
      contextualRelevanceBonus: 0.3,
    },
  ];

  private nigerianEducationalAdvertisers = [
    'covenant-university',
    'university-of-lagos',
    'ahmadu-bello-university',
    'university-of-ibadan',
    'landmark-university',
    'american-university-nigeria',
    'babcock-university',
    'jamb-official',
    'waec-official',
    'neco-official',
    'myschool-ng',
    'prepclass',
    'schoolng',
    'kofa-study',
    'studypool-ng',
  ];

  private seasonalAdvertisers = {
    'jamb-season': [
      'universities',
      'jamb-forms',
      'study-materials',
      'laptops-tablets',
      'internet-data',
      'accommodation',
    ],
    'waec-season': [
      'textbooks',
      'study-guides',
      'calculators',
      'stationery',
      'exam-centers',
    ],
    'neco-season': [
      'study-materials',
      'past-questions',
      'tutorials',
      'exam-prep',
    ],
  };

  async calculateOptimalCPM(context: AdContext, placement: AdPlacement): Promise<number> {
    const baseRevenue = this.getBaseRevenue(context.examType);
    const seasonalBonus = this.getSeasonalBonus(context);
    const engagementBonus = this.getUserEngagementBonus(context);
    const contextualBonus = this.getContextualRelevanceBonus(context, placement);
    const placementMultiplier = this.getPlacementMultiplier(placement);

    const optimalCPM = baseRevenue *
      (1 + seasonalBonus) *
      (1 + engagementBonus) *
      (1 + contextualBonus) *
      placementMultiplier;

    return Math.round(optimalCPM * 100) / 100; // Round to 2 decimal places
  }

  private getBaseRevenue(examType: ExamType): number {
    const split = this.baseRevenueSplits.find(s => s.examType === examType);
    return split?.baseRate || 1.5; // Default fallback
  }

  private getSeasonalBonus(context: AdContext): number {
    if (!context.userProfile.examSeasonActive) {
      return 0;
    }

    const split = this.baseRevenueSplits.find(s => s.examType === context.examType);
    if (!split) return 0;

    // Calculate seasonal intensity based on time in season
    const now = new Date();
    const seasonConfig = this.getExamSeasonConfig(context.examType);

    if (!seasonConfig) return 0;

    const seasonProgress = (now.getTime() - seasonConfig.startDate.getTime()) /
      (seasonConfig.endDate.getTime() - seasonConfig.startDate.getTime());

    // Peak season is in the middle (40-60% through the season)
    let intensityMultiplier = 1.0;
    if (seasonProgress >= 0.4 && seasonProgress <= 0.6) {
      intensityMultiplier = 1.5; // Peak season
    } else if (seasonProgress >= 0.2 && seasonProgress <= 0.8) {
      intensityMultiplier = 1.2; // High season
    }

    return (split.seasonalMultiplier - 1) * intensityMultiplier;
  }

  private getUserEngagementBonus(context: AdContext): number {
    const { studySession } = context;
    const split = this.baseRevenueSplits.find(s => s.examType === context.examType);
    if (!split) return 0;

    // Calculate engagement score based on multiple factors
    const sessionDuration = studySession.duration;
    const questionsAnswered = studySession.questionsAnswered;
    const correctAnswers = studySession.correctAnswers;
    const accuracy = correctAnswers / Math.max(questionsAnswered, 1);

    let engagementScore = 0;

    // Session duration bonus (longer sessions = higher engagement)
    if (sessionDuration >= 30) engagementScore += 0.3;
    else if (sessionDuration >= 15) engagementScore += 0.2;
    else if (sessionDuration >= 5) engagementScore += 0.1;

    // Questions answered bonus (more questions = higher engagement)
    if (questionsAnswered >= 20) engagementScore += 0.2;
    else if (questionsAnswered >= 10) engagementScore += 0.15;
    else if (questionsAnswered >= 5) engagementScore += 0.1;

    // Accuracy bonus (higher accuracy = more engaged learning)
    if (accuracy >= 0.8) engagementScore += 0.2;
    else if (accuracy >= 0.6) engagementScore += 0.15;
    else if (accuracy >= 0.4) engagementScore += 0.1;

    // Session type bonus
    if (studySession.sessionType === 'timed') engagementScore += 0.1;
    else if (studySession.sessionType === 'mock') engagementScore += 0.15;

    return Math.min(engagementScore, split.userEngagementBonus); // Cap at maximum bonus
  }

  private getContextualRelevanceBonus(context: AdContext, placement: AdPlacement): number {
    const split = this.baseRevenueSplits.find(s => s.examType === context.examType);
    if (!split) return 0;

    let relevanceScore = 0;

    // Exam-specific contextual bonus
    if (context.examType === 'JAMB') {
      // JAMB users are valuable for university and career ads
      if (['quiz_end', 'post_results', 'analytics_view'].includes(placement)) {
        relevanceScore += 0.2; // Higher value placements for JAMB
      }
    }

    // Subject-specific bonus
    if (context.subject) {
      const highValueSubjects = ['Mathematics', 'English Language', 'Physics', 'Chemistry'];
      if (highValueSubjects.includes(context.subject)) {
        relevanceScore += 0.1;
      }
    }

    // Study level bonus
    if (context.userProfile.studyLevel === 'advanced') {
      relevanceScore += 0.15; // Advanced users are more valuable
    } else if (context.userProfile.studyLevel === 'intermediate') {
      relevanceScore += 0.1;
    }

    // Placement-specific bonus
    const highValuePlacements: AdPlacement[] = ['post_results', 'exam_completion', 'analytics_view'];
    if (highValuePlacements.includes(placement)) {
      relevanceScore += 0.1;
    }

    return Math.min(relevanceScore, split.contextualRelevanceBonus);
  }

  private getPlacementMultiplier(placement: AdPlacement): number {
    const multipliers = {
      quiz_start: 1.0,
      quiz_end: 1.3, // Higher value as users are completing sessions
      between_questions: 0.9, // Lower value to avoid disrupting flow
      post_results: 1.5, // Highest value as users are engaged with results
      dashboard: 1.1,
      subject_selection: 1.2,
      analytics_view: 1.4, // High value for analytics engagement
      profile_view: 1.0,
      study_break: 1.2, // Good for rewarded ads
      exam_completion: 1.6, // Very high value moment
    };

    return multipliers[placement] || 1.0;
  }

  async getTargetedAdvertisers(context: AdContext): Promise<string[]> {
    const { examType, userProfile } = context;
    const advertisers: string[] = [];

    // Educational advertisers are always relevant
    advertisers.push(...this.nigerianEducationalAdvertisers);

    // Add exam-specific advertisers
    if (userProfile.examSeasonActive) {
      const seasonKey = `${examType.toLowerCase()}-season` as keyof typeof this.seasonalAdvertisers;
      const seasonalAds = this.seasonalAdvertisers[seasonKey];
      if (seasonalAds) {
        advertisers.push(...seasonalAds);
      }
    }

    // Add university-specific advertisers for JAMB users
    if (examType === 'JAMB') {
      advertisers.push(
        'university-admission',
        'scholarship-programs',
        'student-loans',
        'campus-accommodation',
        'university-preparatory'
      );
    }

    // Add career-focused advertisers for final year students (WAEC/NECO)
    if (examType === 'WAEC' || examType === 'NECO') {
      advertisers.push(
        'career-guidance',
        'vocational-training',
        'skill-development',
        'online-courses',
        'internship-programs'
      );
    }

    return advertisers;
  }

  async recordAdPerformance(
    context: AdContext,
    placement: AdPlacement,
    metrics: AdMetrics
  ): Promise<void> {
    try {
      const analytics: AdAnalytics = {
        examType: context.examType,
        placement,
        category: this.getAdCategory(context, placement),
        metrics,
        userEngagement: {
          averageViewTime: metrics.impressions > 0 ? 30 : 0, // Placeholder
          completionRate: metrics.impressions > 0 ? 0.85 : 0,
          interactionRate: metrics.ctr,
        },
        revenueData: {
          totalRevenue: metrics.revenue,
          averageCPM: metrics.ecpm,
          fillRate: 0.92, // Placeholder
        },
        timestamp: new Date(),
      };

      // Store analytics data
      const existingAnalytics = await AsyncStorage.getItem('ad_analytics');
      const analyticsArray = existingAnalytics ? JSON.parse(existingAnalytics) : [];
      analyticsArray.push(analytics);

      // Keep only last 1000 records to prevent storage bloat
      const recentAnalytics = analyticsArray.slice(-1000);
      await AsyncStorage.setItem('ad_analytics', JSON.stringify(recentAnalytics));

      console.log(`Ad performance recorded for ${context.examType} ${placement}`);
    } catch (error) {
      console.error('Failed to record ad performance:', error);
    }
  }

  private getAdCategory(context: AdContext, placement: AdPlacement): AdCategory {
    // Determine ad category based on context and placement
    if (context.examType === 'JAMB') {
      if (['post_results', 'exam_completion'].includes(placement)) {
        return 'university';
      }
    }

    if (['analytics_view', 'dashboard'].includes(placement)) {
      return 'educational';
    }

    if (context.userProfile.examSeasonActive) {
      return 'study_materials';
    }

    return 'educational'; // Default fallback
  }

  async getRevenueOptimizationRecommendations(examType: ExamType): Promise<{
    optimalPlacements: AdPlacement[];
    targetAdvertisers: string[];
    seasonalStrategy: string;
    expectedCPMRange: { min: number; max: number };
  }> {
    const isExamSeason = await this.isCurrentlyExamSeason(examType);

    const optimalPlacements: AdPlacement[] = isExamSeason
      ? ['post_results', 'exam_completion', 'analytics_view', 'study_break']
      : ['quiz_end', 'dashboard', 'subject_selection', 'between_questions'];

    const targetAdvertisers = await this.getTargetedAdvertisers({
      examType,
      userProfile: {
        subscriptionTier: 'free',
        studyLevel: 'intermediate',
        preferredSubjects: [],
        examSeasonActive: isExamSeason,
      },
    } as AdContext);

    const seasonalStrategy = isExamSeason
      ? `Peak ${examType} season - focus on university/career ads with 2x revenue multiplier`
      : `Off-season - focus on educational content and study materials`;

    const baseRevenue = this.getBaseRevenue(examType);
    const seasonalMultiplier = isExamSeason ? 2.0 : 1.0;

    const expectedCPMRange = {
      min: baseRevenue * seasonalMultiplier,
      max: baseRevenue * seasonalMultiplier * 2.5, // With all bonuses
    };

    return {
      optimalPlacements,
      targetAdvertisers,
      seasonalStrategy,
      expectedCPMRange,
    };
  }

  private async isCurrentlyExamSeason(examType: ExamType): Promise<boolean> {
    const config = this.getExamSeasonConfig(examType);
    if (!config) return false;

    const now = new Date();
    return now >= config.startDate && now <= config.endDate;
  }

  private getExamSeasonConfig(examType: ExamType): ExamSeasonConfig | null {
    const configs: ExamSeasonConfig[] = [
      {
        examType: 'JAMB',
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-06-30'),
        intensityMultiplier: 2.0,
        targetedCategories: ['university', 'educational', 'career'],
      },
      {
        examType: 'WAEC',
        startDate: new Date('2024-04-01'),
        endDate: new Date('2024-07-31'),
        intensityMultiplier: 1.6,
        targetedCategories: ['educational', 'career', 'study_materials'],
      },
      {
        examType: 'NECO',
        startDate: new Date('2024-06-01'),
        endDate: new Date('2024-08-31'),
        intensityMultiplier: 1.4,
        targetedCategories: ['educational', 'study_materials'],
      },
    ];

    return configs.find(config => config.examType === examType) || null;
  }

  async getAdRevenueAnalytics(): Promise<{
    totalRevenue: number;
    revenueByExam: { [K in ExamType]?: number };
    revenueByPlacement: { [P in AdPlacement]?: number };
    averageCPM: number;
    topPerformingPlacements: Array<{ placement: AdPlacement; revenue: number }>;
  }> {
    try {
      const analyticsData = await AsyncStorage.getItem('ad_analytics');
      if (!analyticsData) {
        return {
          totalRevenue: 0,
          revenueByExam: {},
          revenueByPlacement: {},
          averageCPM: 0,
          topPerformingPlacements: [],
        };
      }

      const analytics: AdAnalytics[] = JSON.parse(analyticsData);
      const totalRevenue = analytics.reduce((sum, a) => sum + a.revenueData.totalRevenue, 0);

      const revenueByExam: { [K in ExamType]?: number } = {};
      const revenueByPlacement: { [P in AdPlacement]?: number } = {};

      analytics.forEach(a => {
        revenueByExam[a.examType] = (revenueByExam[a.examType] || 0) + a.revenueData.totalRevenue;
        revenueByPlacement[a.placement] = (revenueByPlacement[a.placement] || 0) + a.revenueData.totalRevenue;
      });

      const totalImpressions = analytics.reduce((sum, a) => sum + a.metrics.impressions, 0);
      const averageCPM = totalImpressions > 0 ? (totalRevenue / totalImpressions) * 1000 : 0;

      const topPerformingPlacements = Object.entries(revenueByPlacement)
        .map(([placement, revenue]) => ({ placement: placement as AdPlacement, revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      return {
        totalRevenue,
        revenueByExam,
        revenueByPlacement,
        averageCPM,
        topPerformingPlacements,
      };
    } catch (error) {
      console.error('Failed to get ad revenue analytics:', error);
      return {
        totalRevenue: 0,
        revenueByExam: {},
        revenueByPlacement: {},
        averageCPM: 0,
        topPerformingPlacements: [],
      };
    }
  }
}

export const revenueOptimizationService = new RevenueOptimizationService();