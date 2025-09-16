import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AdPlacement,
  AdContext,
  AdFrequencyState,
  ExamSeasonConfig,
  AdPlacementRule,
} from '../../types/ads';
import { ExamType } from '../../types/exam';

export class AdFrequencyManager {
  private examSeasonConfigs: ExamSeasonConfig[] = [
    {
      examType: 'JAMB',
      startDate: new Date('2024-03-01'), // JAMB season typically starts March
      endDate: new Date('2024-06-30'),
      intensityMultiplier: 1.8,
      targetedCategories: ['university', 'educational', 'career'],
    },
    {
      examType: 'WAEC',
      startDate: new Date('2024-04-01'), // WAEC season typically April-June
      endDate: new Date('2024-07-31'),
      intensityMultiplier: 1.5,
      targetedCategories: ['educational', 'career', 'study_materials'],
    },
    {
      examType: 'NECO',
      startDate: new Date('2024-06-01'), // NECO season typically June-July
      endDate: new Date('2024-08-31'),
      intensityMultiplier: 1.4,
      targetedCategories: ['educational', 'study_materials'],
    },
  ];

  private studySessionRules = {
    // Reduced ads during intensive study sessions
    intensive: {
      minSessionTime: 30, // minutes
      adReductionFactor: 0.6, // 40% fewer ads
      maxAdsPerHour: 3,
    },
    // Normal study sessions
    normal: {
      minSessionTime: 10,
      adReductionFactor: 1.0,
      maxAdsPerHour: 6,
    },
    // Quick practice sessions
    quick: {
      minSessionTime: 5,
      adReductionFactor: 1.2, // 20% more ads allowed
      maxAdsPerHour: 8,
    },
  };

  async shouldShowAd(
    placement: AdPlacement,
    context: AdContext,
    rule: AdPlacementRule
  ): Promise<boolean> {
    // Load current frequency state
    const frequencyState = await this.getFrequencyState();

    // Check basic frequency limits
    const basicCheck = await this.checkBasicFrequencyLimits(
      frequencyState,
      placement,
      context,
      rule
    );
    if (!basicCheck) return false;

    // Check exam-aware scheduling
    const examAwareCheck = this.checkExamAwareScheduling(context, rule);
    if (!examAwareCheck) return false;

    // Check study session context
    const sessionCheck = this.checkStudySessionRules(context);
    if (!sessionCheck) return false;

    // Check seasonal adjustments
    const seasonalCheck = this.checkSeasonalAdjustments(context, rule);

    return seasonalCheck;
  }

  private async checkBasicFrequencyLimits(
    frequencyState: AdFrequencyState,
    placement: AdPlacement,
    context: AdContext,
    rule: AdPlacementRule
  ): Promise<boolean> {
    const now = new Date();

    // Daily limit check
    if (frequencyState.dailyAdCount >= rule.conditions.maximumDailyFrequency) {
      console.log(`Daily ad limit reached: ${frequencyState.dailyAdCount}/${rule.conditions.maximumDailyFrequency}`);
      return false;
    }

    // Session limit check
    const sessionLimit = rule.frequency.examSpecific?.[context.examType]?.maxPerSession
      || rule.frequency.maxPerSession;

    if (frequencyState.sessionAdCount >= sessionLimit) {
      console.log(`Session ad limit reached: ${frequencyState.sessionAdCount}/${sessionLimit}`);
      return false;
    }

    // Time interval check
    const minInterval = rule.frequency.examSpecific?.[context.examType]?.minIntervalMinutes
      || rule.frequency.minIntervalMinutes;

    const timeSinceLastAd = (now.getTime() - frequencyState.lastAdShown.getTime()) / (1000 * 60);
    if (timeSinceLastAd < minInterval) {
      console.log(`Time interval not met: ${timeSinceLastAd}/${minInterval} minutes`);
      return false;
    }

    // Placement-specific limits
    const placementCount = frequencyState.placementCounts[placement] || 0;
    const maxPlacementPerDay = this.getMaxPlacementPerDay(placement, context.examType);
    if (placementCount >= maxPlacementPerDay) {
      console.log(`Placement limit reached: ${placementCount}/${maxPlacementPerDay} for ${placement}`);
      return false;
    }

    return true;
  }

  private checkExamAwareScheduling(context: AdContext, rule: AdPlacementRule): boolean {
    const { examType, studySession } = context;

    // JAMB-specific rules (more restrictive during intensive study)
    if (examType === 'JAMB') {
      if (studySession.sessionType === 'timed' && studySession.duration > 20) {
        // Reduce ad frequency during timed JAMB sessions
        const adjustedMaxPerSession = Math.floor(rule.frequency.maxPerSession * 0.7);
        if (context.userProfile.subscriptionTier === 'free') {
          return true; // Still show some ads for free users
        }
      }
    }

    // WAEC/NECO specific rules (allow more ads during practice)
    if ((examType === 'WAEC' || examType === 'NECO') && studySession.sessionType === 'practice') {
      return true; // More lenient for practice sessions
    }

    // Performance-based adjustment
    const performanceRate = studySession.correctAnswers / Math.max(studySession.questionsAnswered, 1);
    if (performanceRate > 0.8) {
      // High-performing users see fewer ads to maintain flow
      return Math.random() > 0.3; // 30% chance to skip ads
    }

    return true;
  }

  private checkStudySessionRules(context: AdContext): boolean {
    const { studySession } = context;
    const sessionDuration = studySession.duration;

    // Determine session intensity
    let sessionType: 'intensive' | 'normal' | 'quick';
    if (sessionDuration >= this.studySessionRules.intensive.minSessionTime) {
      sessionType = 'intensive';
    } else if (sessionDuration >= this.studySessionRules.normal.minSessionTime) {
      sessionType = 'normal';
    } else {
      sessionType = 'quick';
    }

    const rules = this.studySessionRules[sessionType];

    // Calculate hourly ad rate
    const questionsPerMinute = studySession.questionsAnswered / Math.max(sessionDuration, 1);
    const isHighIntensity = questionsPerMinute > 2; // More than 2 questions per minute

    if (isHighIntensity && sessionType === 'intensive') {
      // Very intensive study - reduce ads significantly
      return Math.random() > 0.7; // 30% chance to show ads
    }

    // Apply session-specific ad reduction
    return Math.random() <= rules.adReductionFactor;
  }

  private checkSeasonalAdjustments(context: AdContext, rule: AdPlacementRule): boolean {
    if (!rule.targeting.seasonalBoost) {
      return true; // No seasonal adjustment needed
    }

    const now = new Date();
    const examConfig = this.examSeasonConfigs.find(config =>
      config.examType === context.examType
    );

    if (!examConfig) {
      return true; // No seasonal config found
    }

    // Check if we're in exam season
    const isExamSeason = now >= examConfig.startDate && now <= examConfig.endDate;

    if (isExamSeason) {
      // During exam season, allow more ads but with higher value
      const seasonalMultiplier = examConfig.intensityMultiplier;

      // Increase ad frequency during peak exam season
      if (context.userProfile.examSeasonActive) {
        return Math.random() <= (1.0 / seasonalMultiplier); // Higher chance during active exam season
      }
    }

    return true;
  }

  private getMaxPlacementPerDay(placement: AdPlacement, examType: ExamType): number {
    const baseLimits = {
      quiz_start: 5,
      quiz_end: 5,
      between_questions: 10,
      post_results: 3,
      dashboard: 8,
      subject_selection: 6,
      analytics_view: 4,
      profile_view: 2,
      study_break: 15,
      exam_completion: 2,
    };

    const examMultipliers = {
      JAMB: 0.8, // Slightly fewer ads for JAMB
      WAEC: 1.0,
      NECO: 1.0,
    };

    return Math.floor(baseLimits[placement] * examMultipliers[examType]);
  }

  async recordAdShown(placement: AdPlacement, context: AdContext): Promise<void> {
    const frequencyState = await this.getFrequencyState();
    const now = new Date();

    frequencyState.dailyAdCount += 1;
    frequencyState.sessionAdCount += 1;
    frequencyState.lastAdShown = now;

    // Update exam-specific counts
    if (!frequencyState.examSpecificCounts[context.examType]) {
      frequencyState.examSpecificCounts[context.examType] = 0;
    }
    frequencyState.examSpecificCounts[context.examType]! += 1;

    // Update placement counts
    if (!frequencyState.placementCounts[placement]) {
      frequencyState.placementCounts[placement] = 0;
    }
    frequencyState.placementCounts[placement]! += 1;

    await this.saveFrequencyState(frequencyState);
  }

  async getOptimalAdBreakTime(context: AdContext): Promise<number> {
    const { studySession, examType } = context;

    // Calculate optimal ad break timing based on exam type and performance
    const baseInterval = {
      JAMB: 8, // 8 minutes between ads
      WAEC: 6, // 6 minutes between ads
      NECO: 6, // 6 minutes between ads
    };

    let interval = baseInterval[examType];

    // Adjust based on performance
    const performanceRate = studySession.correctAnswers / Math.max(studySession.questionsAnswered, 1);
    if (performanceRate > 0.9) {
      interval *= 1.5; // Longer intervals for high performers
    } else if (performanceRate < 0.5) {
      interval *= 0.8; // Shorter intervals for struggling users (more reward opportunities)
    }

    // Adjust based on session type
    if (studySession.sessionType === 'timed') {
      interval *= 1.3; // Longer intervals during timed sessions
    } else if (studySession.sessionType === 'practice') {
      interval *= 0.9; // Shorter intervals during practice
    }

    return Math.max(interval, 3); // Minimum 3 minutes between ads
  }

  async resetDailyCount(): Promise<void> {
    const frequencyState = await this.getFrequencyState();
    frequencyState.dailyAdCount = 0;
    await this.saveFrequencyState(frequencyState);
  }

  async resetSessionCount(): Promise<void> {
    const frequencyState = await this.getFrequencyState();
    frequencyState.sessionAdCount = 0;
    frequencyState.sessionId = Date.now().toString();
    await this.saveFrequencyState(frequencyState);
  }

  private async getFrequencyState(): Promise<AdFrequencyState> {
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

        return parsed;
      }
    } catch (error) {
      console.error('Failed to load frequency state:', error);
    }

    // Return default state
    return {
      userId: 'current_user',
      sessionId: Date.now().toString(),
      dailyAdCount: 0,
      sessionAdCount: 0,
      lastAdShown: new Date(0),
      examSpecificCounts: {},
      placementCounts: {},
    };
  }

  private async saveFrequencyState(state: AdFrequencyState): Promise<void> {
    try {
      await AsyncStorage.setItem('ad_frequency_state', JSON.stringify(state));
    } catch (error) {
      console.error('Failed to save frequency state:', error);
    }
  }

  getExamSeasonConfig(examType: ExamType): ExamSeasonConfig | null {
    return this.examSeasonConfigs.find(config => config.examType === examType) || null;
  }

  isExamSeason(examType: ExamType): boolean {
    const config = this.getExamSeasonConfig(examType);
    if (!config) return false;

    const now = new Date();
    return now >= config.startDate && now <= config.endDate;
  }

  getSeasonalMultiplier(examType: ExamType): number {
    const config = this.getExamSeasonConfig(examType);
    if (!config || !this.isExamSeason(examType)) {
      return 1.0;
    }
    return config.intensityMultiplier;
  }
}

export const adFrequencyManager = new AdFrequencyManager();