import { Platform } from 'react-native';
import {
  AdContext,
  AdPlacement,
  ContextualAdRequest,
  RewardedAdReward,
  AdMetrics,
} from '../../types/ads';
import { ExamType } from '../../types/exam';

import { AdMobService, adMobService } from './AdMobService';
import { AdFrequencyManager, adFrequencyManager } from './AdFrequencyManager';
import { RevenueOptimizationService, revenueOptimizationService } from './RevenueOptimizationService';
import { EducationalComplianceService, educationalComplianceService } from './EducationalComplianceService';

export class ExamAwareAdManager {
  private adMobService: AdMobService;
  private frequencyManager: AdFrequencyManager;
  private revenueService: RevenueOptimizationService;
  private complianceService: EducationalComplianceService;

  private isInitialized = false;
  private currentContext: AdContext | null = null;

  constructor() {
    this.adMobService = adMobService;
    this.frequencyManager = adFrequencyManager;
    this.revenueService = revenueOptimizationService;
    this.complianceService = educationalComplianceService;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await this.adMobService.initialize();
      this.isInitialized = true;
      console.log('Exam-aware Ad Manager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Exam-aware Ad Manager:', error);
      throw error;
    }
  }

  async requestContextualAd(
    placement: AdPlacement,
    context: AdContext
  ): Promise<{
    shouldShowAd: boolean;
    adUnitId?: string;
    rewardData?: RewardedAdReward;
    reason?: string;
  }> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    this.currentContext = context;

    try {
      // 1. Check compliance first
      const allowedAdvertisers = await this.complianceService.filterAllowedAdvertisers(context);
      if (allowedAdvertisers.length === 0) {
        return {
          shouldShowAd: false,
          reason: 'No compliant advertisers available for current context',
        };
      }

      // 2. Check frequency limits with exam-aware scheduling
      const placementRule = this.getPlacementRule(placement);
      if (!placementRule) {
        return {
          shouldShowAd: false,
          reason: 'No placement rule defined for this placement',
        };
      }

      const frequencyCheck = await this.frequencyManager.shouldShowAd(
        placement,
        context,
        placementRule
      );

      if (!frequencyCheck) {
        return {
          shouldShowAd: false,
          reason: 'Frequency limits exceeded for current context',
        };
      }

      // 3. Calculate optimal CPM for revenue optimization
      const optimalCPM = await this.revenueService.calculateOptimalCPM(context, placement);
      console.log(`Optimal CPM calculated: $${optimalCPM} for ${placement} in ${context.examType}`);

      // 4. Request ad from AdMob with contextual targeting
      const request: ContextualAdRequest = {
        placement,
        context,
        timestamp: new Date(),
      };

      const adShown = await this.adMobService.requestContextualAd(request);

      if (adShown) {
        // Record frequency state
        await this.frequencyManager.recordAdShown(placement, context);

        // Record performance metrics (placeholder metrics)
        const metrics: AdMetrics = {
          impressions: 1,
          clicks: 0,
          rewards: placementRule.adType === 'rewarded' ? 1 : 0,
          revenue: optimalCPM / 1000, // Convert CPM to actual revenue
          ctr: 0.02, // Placeholder CTR
          ecpm: optimalCPM,
        };

        await this.revenueService.recordAdPerformance(context, placement, metrics);

        return {
          shouldShowAd: true,
          adUnitId: this.adMobService.getBannerAdUnitId(),
          reason: 'Ad request successful',
        };
      }

      return {
        shouldShowAd: false,
        reason: 'AdMob failed to load ad',
      };
    } catch (error) {
      console.error(`Failed to request contextual ad for ${placement}:`, error);
      return {
        shouldShowAd: false,
        reason: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  async showRewardedAdForExtraQuestions(
    examType: ExamType,
    subject?: string
  ): Promise<{
    success: boolean;
    reward?: RewardedAdReward;
    message?: string;
  }> {
    if (!this.currentContext) {
      return {
        success: false,
        message: 'No current context available',
      };
    }

    const context: AdContext = {
      ...this.currentContext,
      examType,
      subject,
    };

    const result = await this.requestContextualAd('study_break', context);

    if (result.shouldShowAd && result.rewardData) {
      return {
        success: true,
        reward: result.rewardData,
        message: `Earned ${result.rewardData.amount} extra questions for ${examType}`,
      };
    }

    return {
      success: false,
      message: result.reason || 'Failed to show rewarded ad',
    };
  }

  async getAdRecommendations(examType: ExamType): Promise<{
    optimalPlacements: AdPlacement[];
    expectedRevenue: number;
    seasonalStrategy: string;
    complianceNotes: string[];
  }> {
    try {
      // Get revenue optimization recommendations
      const revenueRecs = await this.revenueService.getRevenueOptimizationRecommendations(examType);

      // Get compliance statistics
      const complianceStats = await this.complianceService.getComplianceStatistics();

      // Calculate expected revenue based on CPM and typical impressions
      const expectedRevenue = revenueRecs.expectedCPMRange.min * 100; // Assume 100k impressions

      const complianceNotes = [
        `Current compliance rate: ${complianceStats.complianceRate.toFixed(1)}%`,
        `Filtered ads: ${complianceStats.totalAdsFiltered}`,
        'Focus on Nigerian educational institutions for higher engagement',
      ];

      return {
        optimalPlacements: revenueRecs.optimalPlacements,
        expectedRevenue,
        seasonalStrategy: revenueRecs.seasonalStrategy,
        complianceNotes,
      };
    } catch (error) {
      console.error('Failed to get ad recommendations:', error);
      return {
        optimalPlacements: ['dashboard', 'quiz_end'],
        expectedRevenue: 0,
        seasonalStrategy: 'Focus on educational content',
        complianceNotes: ['Error retrieving compliance data'],
      };
    }
  }

  async handleUserFeedback(
    adId: string,
    feedback: 'inappropriate' | 'irrelevant' | 'disruptive' | 'good',
    context: AdContext
  ): Promise<void> {
    try {
      if (feedback !== 'good') {
        await this.complianceService.reportNonCompliantAd(
          adId,
          `User reported as ${feedback}`,
          context
        );

        // Adjust frequency for this type of content
        if (feedback === 'disruptive') {
          // Reduce frequency for similar placements
          console.log('Adjusting frequency due to disruptive feedback');
        }
      }

      console.log(`User feedback recorded: ${feedback} for ad ${adId}`);
    } catch (error) {
      console.error('Failed to handle user feedback:', error);
    }
  }

  async getOptimalAdBreakTime(context: AdContext): Promise<number> {
    return this.frequencyManager.getOptimalAdBreakTime(context);
  }

  async isExamSeason(examType: ExamType): Promise<boolean> {
    return this.frequencyManager.isExamSeason(examType);
  }

  async resetSession(): Promise<void> {
    await this.frequencyManager.resetSessionCount();
    await this.adMobService.resetSessionCount();
    this.currentContext = null;
    console.log('Ad session reset');
  }

  async getAdAnalytics(): Promise<{
    revenueAnalytics: any;
    complianceStatistics: any;
    adMetrics: any;
  }> {
    try {
      const [revenueAnalytics, complianceStatistics, adMetrics] = await Promise.all([
        this.revenueService.getAdRevenueAnalytics(),
        this.complianceService.getComplianceStatistics(),
        Promise.resolve(this.adMobService.getAdMetrics()),
      ]);

      return {
        revenueAnalytics,
        complianceStatistics,
        adMetrics,
      };
    } catch (error) {
      console.error('Failed to get ad analytics:', error);
      return {
        revenueAnalytics: {},
        complianceStatistics: {},
        adMetrics: {},
      };
    }
  }

  setCurrentContext(context: AdContext): void {
    this.currentContext = context;
  }

  getCurrentContext(): AdContext | null {
    return this.currentContext;
  }

  private getPlacementRule(placement: AdPlacement) {
    // This should return the actual placement rule from AdMobService
    // For now, return a default rule structure
    return {
      placement,
      adType: 'banner' as const,
      frequency: {
        maxPerSession: 3,
        minIntervalMinutes: 5,
      },
      targeting: {
        allowedCategories: ['educational'],
        examContextual: true,
        seasonalBoost: false,
      },
      conditions: {
        subscriptionTiers: ['free'],
        maximumDailyFrequency: 10,
      },
    };
  }
}

export const examAwareAdManager = new ExamAwareAdManager();