import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import mobileAds, {
  BannerAd,
  InterstitialAd,
  RewardedAd,
  AdEventType,
  BannerAdSize,
  TestIds,
} from 'react-native-google-mobile-ads';

import { admobConfig, admobTestIds } from '../firebase/config';
import {
  AdType,
  AdPlacement,
  AdContext,
  ContextualAdRequest,
  AdFrequencyState,
  RewardedAdReward,
  AdPlacementRule,
  AdCategory,
} from '../../types/ads';
import { ExamType } from '../../types/exam';

export class AdMobService {
  private isInitialized = false;
  private loadedInterstitials: Map<string, InterstitialAd> = new Map();
  private loadedRewardedAds: Map<string, RewardedAd> = new Map();
  private frequencyState: AdFrequencyState | null = null;
  private readonly isDevelopment = __DEV__;

  // Ad placement rules for exam-aware targeting
  private placementRules: AdPlacementRule[] = [
    {
      placement: 'quiz_start',
      adType: 'banner',
      frequency: {
        maxPerSession: 1,
        minIntervalMinutes: 0,
        examSpecific: {
          JAMB: { maxPerSession: 1, minIntervalMinutes: 0 },
          WAEC: { maxPerSession: 1, minIntervalMinutes: 0 },
          NECO: { maxPerSession: 1, minIntervalMinutes: 0 },
        },
      },
      targeting: {
        allowedCategories: ['educational', 'university', 'study_materials'],
        examContextual: true,
        seasonalBoost: true,
      },
      conditions: {
        subscriptionTiers: ['free'],
        maximumDailyFrequency: 10,
      },
    },
    {
      placement: 'between_questions',
      adType: 'interstitial',
      frequency: {
        maxPerSession: 3,
        minIntervalMinutes: 5,
        examSpecific: {
          JAMB: { maxPerSession: 2, minIntervalMinutes: 8 },
          WAEC: { maxPerSession: 3, minIntervalMinutes: 5 },
          NECO: { maxPerSession: 3, minIntervalMinutes: 5 },
        },
      },
      targeting: {
        allowedCategories: ['educational', 'university', 'career'],
        examContextual: true,
        seasonalBoost: true,
      },
      conditions: {
        subscriptionTiers: ['free'],
        minimumStudyTime: 10,
        maximumDailyFrequency: 15,
      },
    },
    {
      placement: 'study_break',
      adType: 'rewarded',
      frequency: {
        maxPerSession: 5,
        minIntervalMinutes: 15,
      },
      targeting: {
        allowedCategories: ['educational', 'study_materials', 'technology'],
        examContextual: true,
        seasonalBoost: false,
      },
      conditions: {
        subscriptionTiers: ['free', 'single_exam_premium'],
        maximumDailyFrequency: 20,
      },
    },
  ];

  private examContextualCategories = {
    JAMB: ['university', 'educational', 'career', 'study_materials'],
    WAEC: ['educational', 'career', 'study_materials', 'technology'],
    NECO: ['educational', 'career', 'study_materials', 'general'],
  };

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await mobileAds().initialize();
      await this.loadFrequencyState();
      this.isInitialized = true;
      console.log('AdMob initialized successfully for TunedU Nigeria');
    } catch (error) {
      console.error('Failed to initialize AdMob:', error);
      throw error;
    }
  }

  private getAdUnitId(adType: AdType): string {
    const platform = Platform.OS as 'android' | 'ios';

    if (this.isDevelopment) {
      switch (adType) {
        case 'banner':
          return admobTestIds[platform].banner;
        case 'interstitial':
          return admobTestIds[platform].interstitial;
        case 'rewarded':
          return admobTestIds[platform].rewarded;
        default:
          return admobTestIds[platform].banner;
      }
    }

    switch (adType) {
      case 'banner':
        return admobConfig[platform].bannerAdUnitId;
      case 'interstitial':
        return admobConfig[platform].interstitialAdUnitId;
      case 'rewarded':
        return admobConfig[platform].rewardedAdUnitId;
      default:
        return admobConfig[platform].bannerAdUnitId;
    }
  }

  async requestContextualAd(request: ContextualAdRequest): Promise<boolean> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Check frequency limits
    const canShowAd = await this.checkFrequencyLimits(request);
    if (!canShowAd) {
      console.log(`Ad frequency limit reached for ${request.placement}`);
      return false;
    }

    // Find matching placement rule
    const rule = this.placementRules.find(r => r.placement === request.placement);
    if (!rule) {
      console.log(`No placement rule found for ${request.placement}`);
      return false;
    }

    // Check subscription tier eligibility
    if (!rule.conditions.subscriptionTiers.includes(request.context.userProfile.subscriptionTier)) {
      console.log(`Subscription tier ${request.context.userProfile.subscriptionTier} not eligible for ads`);
      return false;
    }

    try {
      const success = await this.showAd(rule.adType, request.context, request.placement);
      if (success) {
        await this.updateFrequencyState(request);
      }
      return success;
    } catch (error) {
      console.error(`Failed to show ${rule.adType} ad for ${request.placement}:`, error);
      return false;
    }
  }

  private async showAd(adType: AdType, context: AdContext, placement: AdPlacement): Promise<boolean> {
    switch (adType) {
      case 'banner':
        return this.showBannerAd(context, placement);
      case 'interstitial':
        return this.showInterstitialAd(context, placement);
      case 'rewarded':
        return this.showRewardedAd(context, placement);
      default:
        return false;
    }
  }

  private async showBannerAd(context: AdContext, placement: AdPlacement): Promise<boolean> {
    // Banner ads are handled by components directly
    // This method returns true to indicate banner should be shown
    return true;
  }

  private async showInterstitialAd(context: AdContext, placement: AdPlacement): Promise<boolean> {
    const adUnitId = this.getAdUnitId('interstitial');
    const cacheKey = `interstitial_${placement}`;

    try {
      let interstitial = this.loadedInterstitials.get(cacheKey);

      if (!interstitial) {
        interstitial = InterstitialAd.createForAdRequest(adUnitId, {
          requestNonPersonalizedAdsOnly: false,
          keywords: this.getContextualKeywords(context),
        });

        await new Promise<void>((resolve, reject) => {
          const unsubscribe = interstitial!.addAdEventListener(AdEventType.LOADED, () => {
            unsubscribe();
            resolve();
          });

          const errorUnsubscribe = interstitial!.addAdEventListener(AdEventType.ERROR, (error) => {
            errorUnsubscribe();
            reject(error);
          });

          interstitial!.load();
        });

        this.loadedInterstitials.set(cacheKey, interstitial);
      }

      await interstitial.show();

      // Preload next ad
      this.preloadInterstitialAd(placement);

      return true;
    } catch (error) {
      console.error('Failed to show interstitial ad:', error);
      return false;
    }
  }

  private async showRewardedAd(context: AdContext, placement: AdPlacement): Promise<boolean> {
    const adUnitId = this.getAdUnitId('rewarded');
    const cacheKey = `rewarded_${placement}`;

    try {
      let rewardedAd = this.loadedRewardedAds.get(cacheKey);

      if (!rewardedAd) {
        rewardedAd = RewardedAd.createForAdRequest(adUnitId, {
          requestNonPersonalizedAdsOnly: false,
          keywords: this.getContextualKeywords(context),
        });

        await new Promise<void>((resolve, reject) => {
          const unsubscribe = rewardedAd!.addAdEventListener(AdEventType.LOADED, () => {
            unsubscribe();
            resolve();
          });

          const errorUnsubscribe = rewardedAd!.addAdEventListener(AdEventType.ERROR, (error) => {
            errorUnsubscribe();
            reject(error);
          });

          rewardedAd!.load();
        });

        this.loadedRewardedAds.set(cacheKey, rewardedAd);
      }

      // Set up reward listener
      const rewardPromise = new Promise<RewardedAdReward>((resolve) => {
        const unsubscribe = rewardedAd!.addAdEventListener(AdEventType.EARNED_REWARD, (reward) => {
          unsubscribe();
          resolve(this.generateContextualReward(context, reward.amount));
        });
      });

      await rewardedAd.show();
      const reward = await rewardPromise;

      // Handle reward
      await this.handleAdReward(reward, context);

      // Preload next ad
      this.preloadRewardedAd(placement);

      return true;
    } catch (error) {
      console.error('Failed to show rewarded ad:', error);
      return false;
    }
  }

  private getContextualKeywords(context: AdContext): string[] {
    const keywords: string[] = [];

    // Exam-specific keywords
    keywords.push(context.examType.toLowerCase());

    // Subject keywords
    if (context.subject) {
      keywords.push(context.subject.toLowerCase().replace(/\s+/g, '_'));
    }

    // Nigerian education keywords
    keywords.push('nigeria', 'education', 'exam_prep', 'study');

    // Exam season boost
    if (context.userProfile.examSeasonActive) {
      keywords.push('exam_season', 'intensive_study');
    }

    // Category-specific keywords
    const allowedCategories = this.examContextualCategories[context.examType];
    keywords.push(...allowedCategories);

    return keywords;
  }

  private generateContextualReward(context: AdContext, baseAmount: number): RewardedAdReward {
    // Generate exam-specific rewards
    switch (context.examType) {
      case 'JAMB':
        return {
          type: 'extra_questions',
          amount: baseAmount * 2, // JAMB users get more questions
          examType: 'JAMB',
          expiryDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        };
      case 'WAEC':
      case 'NECO':
        return {
          type: 'study_time_bonus',
          amount: baseAmount * 30, // 30 minutes bonus study time
          examType: context.examType,
          expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        };
      default:
        return {
          type: 'hint_tokens',
          amount: baseAmount,
        };
    }
  }

  private async handleAdReward(reward: RewardedAdReward, context: AdContext): Promise<void> {
    try {
      // Store reward in AsyncStorage
      const existingRewards = await AsyncStorage.getItem('ad_rewards');
      const rewards = existingRewards ? JSON.parse(existingRewards) : [];

      rewards.push({
        ...reward,
        earnedAt: new Date().toISOString(),
        context: {
          examType: context.examType,
          subject: context.subject,
        },
      });

      await AsyncStorage.setItem('ad_rewards', JSON.stringify(rewards));

      console.log(`Reward earned: ${reward.type} x${reward.amount} for ${context.examType}`);
    } catch (error) {
      console.error('Failed to handle ad reward:', error);
    }
  }

  private async checkFrequencyLimits(request: ContextualAdRequest): Promise<boolean> {
    if (!this.frequencyState) {
      await this.loadFrequencyState();
    }

    const rule = this.placementRules.find(r => r.placement === request.placement);
    if (!rule) return false;

    const now = new Date();
    const state = this.frequencyState!;

    // Check daily limit
    if (state.dailyAdCount >= rule.conditions.maximumDailyFrequency) {
      return false;
    }

    // Check session limit
    const sessionLimit = rule.frequency.examSpecific?.[request.context.examType]?.maxPerSession
      || rule.frequency.maxPerSession;

    if (state.sessionAdCount >= sessionLimit) {
      return false;
    }

    // Check time interval
    const minInterval = rule.frequency.examSpecific?.[request.context.examType]?.minIntervalMinutes
      || rule.frequency.minIntervalMinutes;

    const timeSinceLastAd = (now.getTime() - state.lastAdShown.getTime()) / (1000 * 60);
    if (timeSinceLastAd < minInterval) {
      return false;
    }

    return true;
  }

  private async updateFrequencyState(request: ContextualAdRequest): Promise<void> {
    if (!this.frequencyState) {
      await this.loadFrequencyState();
    }

    const state = this.frequencyState!;
    const now = new Date();

    state.dailyAdCount += 1;
    state.sessionAdCount += 1;
    state.lastAdShown = now;

    // Update exam-specific counts
    if (!state.examSpecificCounts[request.context.examType]) {
      state.examSpecificCounts[request.context.examType] = 0;
    }
    state.examSpecificCounts[request.context.examType]! += 1;

    // Update placement counts
    if (!state.placementCounts[request.placement]) {
      state.placementCounts[request.placement] = 0;
    }
    state.placementCounts[request.placement]! += 1;

    await this.saveFrequencyState();
  }

  private async loadFrequencyState(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('ad_frequency_state');
      if (stored) {
        const parsed = JSON.parse(stored);
        parsed.lastAdShown = new Date(parsed.lastAdShown);

        // Reset daily count if it's a new day
        const today = new Date().toDateString();
        const lastAdDay = parsed.lastAdShown.toDateString();
        if (today !== lastAdDay) {
          parsed.dailyAdCount = 0;
        }

        this.frequencyState = parsed;
      } else {
        this.frequencyState = {
          userId: 'current_user', // Should be set from auth
          sessionId: Date.now().toString(),
          dailyAdCount: 0,
          sessionAdCount: 0,
          lastAdShown: new Date(0),
          examSpecificCounts: {},
          placementCounts: {},
        };
      }
    } catch (error) {
      console.error('Failed to load frequency state:', error);
      this.frequencyState = {
        userId: 'current_user',
        sessionId: Date.now().toString(),
        dailyAdCount: 0,
        sessionAdCount: 0,
        lastAdShown: new Date(0),
        examSpecificCounts: {},
        placementCounts: {},
      };
    }
  }

  private async saveFrequencyState(): Promise<void> {
    try {
      await AsyncStorage.setItem('ad_frequency_state', JSON.stringify(this.frequencyState));
    } catch (error) {
      console.error('Failed to save frequency state:', error);
    }
  }

  private preloadInterstitialAd(placement: AdPlacement): void {
    // Preload next interstitial ad for better UX
    setTimeout(() => {
      const adUnitId = this.getAdUnitId('interstitial');
      const cacheKey = `interstitial_${placement}`;

      const interstitial = InterstitialAd.createForAdRequest(adUnitId);
      interstitial.load();
      this.loadedInterstitials.set(cacheKey, interstitial);
    }, 1000);
  }

  private preloadRewardedAd(placement: AdPlacement): void {
    // Preload next rewarded ad for better UX
    setTimeout(() => {
      const adUnitId = this.getAdUnitId('rewarded');
      const cacheKey = `rewarded_${placement}`;

      const rewardedAd = RewardedAd.createForAdRequest(adUnitId);
      rewardedAd.load();
      this.loadedRewardedAds.set(cacheKey, rewardedAd);
    }, 1000);
  }

  async resetSessionCount(): Promise<void> {
    if (this.frequencyState) {
      this.frequencyState.sessionAdCount = 0;
      this.frequencyState.sessionId = Date.now().toString();
      await this.saveFrequencyState();
    }
  }

  getBannerAdUnitId(): string {
    return this.getAdUnitId('banner');
  }

  getAdMetrics(): any {
    return {
      frequencyState: this.frequencyState,
      loadedAds: {
        interstitials: this.loadedInterstitials.size,
        rewarded: this.loadedRewardedAds.size,
      },
    };
  }
}

export const adMobService = new AdMobService();