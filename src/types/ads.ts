import { ExamType } from './exam';

export type AdType = 'banner' | 'interstitial' | 'rewarded' | 'native';

export type AdPlacement =
  | 'quiz_start'
  | 'quiz_end'
  | 'between_questions'
  | 'post_results'
  | 'dashboard'
  | 'subject_selection'
  | 'analytics_view'
  | 'profile_view'
  | 'study_break'
  | 'exam_completion';

export type AdCategory =
  | 'educational'
  | 'university'
  | 'career'
  | 'study_materials'
  | 'technology'
  | 'general';

export interface AdContext {
  examType: ExamType;
  subject?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  studySession: {
    duration: number; // minutes
    questionsAnswered: number;
    correctAnswers: number;
    sessionType: 'practice' | 'mock' | 'timed';
  };
  userProfile: {
    subscriptionTier: string;
    studyLevel: 'beginner' | 'intermediate' | 'advanced';
    preferredSubjects: string[];
    examSeasonActive: boolean;
  };
}

export interface AdPlacementRule {
  placement: AdPlacement;
  adType: AdType;
  frequency: {
    maxPerSession: number;
    minIntervalMinutes: number;
    examSpecific?: {
      [K in ExamType]?: {
        maxPerSession: number;
        minIntervalMinutes: number;
      };
    };
  };
  targeting: {
    allowedCategories: AdCategory[];
    examContextual: boolean;
    seasonalBoost: boolean;
  };
  conditions: {
    subscriptionTiers: string[];
    minimumStudyTime?: number;
    maximumDailyFrequency: number;
  };
}

export interface ContextualAdRequest {
  placement: AdPlacement;
  context: AdContext;
  timestamp: Date;
}

export interface AdMetrics {
  impressions: number;
  clicks: number;
  rewards: number;
  revenue: number;
  ctr: number; // click-through rate
  ecpm: number; // effective cost per mille
}

export interface ExamSeasonConfig {
  examType: ExamType;
  startDate: Date;
  endDate: Date;
  intensityMultiplier: number; // 1.0 = normal, 1.5 = 50% more valuable
  targetedCategories: AdCategory[];
}

export interface AdFrequencyState {
  userId: string;
  sessionId: string;
  dailyAdCount: number;
  sessionAdCount: number;
  lastAdShown: Date;
  examSpecificCounts: {
    [K in ExamType]?: number;
  };
  placementCounts: {
    [P in AdPlacement]?: number;
  };
}

export interface RewardedAdReward {
  type: 'extra_questions' | 'study_time_bonus' | 'analytics_unlock' | 'hint_tokens';
  amount: number;
  examType?: ExamType;
  subject?: string;
  expiryDate?: Date;
}

export interface AdComplianceFilter {
  allowedContentTypes: string[];
  blockedAdvertisers: string[];
  ageAppropriate: boolean;
  educationalOnly: boolean;
  nigerianContentPreference: boolean;
}

export interface AdRevenueSplit {
  examType: ExamType;
  baseRate: number;
  seasonalMultiplier: number;
  userEngagementBonus: number;
  contextualRelevanceBonus: number;
}

export interface AdAnalytics {
  examType: ExamType;
  placement: AdPlacement;
  category: AdCategory;
  metrics: AdMetrics;
  userEngagement: {
    averageViewTime: number;
    completionRate: number;
    interactionRate: number;
  };
  revenueData: {
    totalRevenue: number;
    averageCPM: number;
    fillRate: number;
  };
  timestamp: Date;
}