import {
  SubscriptionTier,
  ExamFeatureAccess,
  UserSubscription
} from '../../types/subscription';
import { ExamType, SubjectType } from '../../types/exam';
import { SubscriptionService } from './SubscriptionService';

export interface FeatureConfig {
  id: string;
  name: string;
  description: string;
  category: 'questions' | 'analytics' | 'offline' | 'testing' | 'support' | 'bonus';
  requiredTier: SubscriptionTier[];
  examSpecific?: ExamType[];
  subjectSpecific?: SubjectType[];
  limitations?: {
    daily?: number;
    monthly?: number;
    total?: number;
    size?: number; // For downloads in MB
  };
}

export interface UnlockResult {
  granted: boolean;
  reason?: string;
  upgradeRequired?: SubscriptionTier;
  upgradeMessage?: string;
  trialAvailable?: boolean;
}

export class FeatureUnlockService {
  private static instance: FeatureUnlockService;
  private subscriptionService: SubscriptionService;
  private featureConfigs: FeatureConfig[] = [];

  private constructor() {
    this.subscriptionService = SubscriptionService.getInstance();
    this.initializeFeatureConfigs();
  }

  static getInstance(): FeatureUnlockService {
    if (!FeatureUnlockService.instance) {
      FeatureUnlockService.instance = new FeatureUnlockService();
    }
    return FeatureUnlockService.instance;
  }

  /**
   * Initialize all feature configurations
   */
  private initializeFeatureConfigs(): void {
    this.featureConfigs = [
      // QUESTION ACCESS FEATURES
      {
        id: 'unlimited_questions',
        name: 'Unlimited Questions',
        description: 'Access unlimited questions per day',
        category: 'questions',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'limited_questions',
        name: 'Daily Question Limit',
        description: '5 questions per subject per day',
        category: 'questions',
        requiredTier: ['free'],
        limitations: { daily: 5 }
      },
      {
        id: 'cross_exam_questions',
        name: 'Cross-Exam Questions',
        description: 'Access questions across multiple exam types',
        category: 'questions',
        requiredTier: [
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },

      // ANALYTICS FEATURES
      {
        id: 'basic_analytics',
        name: 'Basic Analytics',
        description: 'Simple score tracking and progress',
        category: 'analytics',
        requiredTier: ['free', 'single_exam_premium', 'dual_exam_bundle', 'all_access_pass', 'student_annual', 'jamb_season', 'waec_neco_prep', 'complete_secondary']
      },
      {
        id: 'detailed_analytics',
        name: 'Detailed Analytics',
        description: 'Comprehensive performance insights and trends',
        category: 'analytics',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'cross_exam_analytics',
        name: 'Cross-Exam Analytics',
        description: 'Compare performance across different exams',
        category: 'analytics',
        requiredTier: [
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'performance_prediction',
        name: 'Performance Prediction',
        description: 'AI-powered exam score predictions',
        category: 'analytics',
        requiredTier: [
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },
      {
        id: 'weak_area_analysis',
        name: 'Weak Area Analysis',
        description: 'Identify and focus on weak topics',
        category: 'analytics',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },

      // OFFLINE FEATURES
      {
        id: 'no_offline',
        name: 'No Offline Access',
        description: 'Online access only',
        category: 'offline',
        requiredTier: ['free']
      },
      {
        id: 'basic_offline',
        name: 'Basic Offline Access',
        description: 'Download up to 500MB of content',
        category: 'offline',
        requiredTier: ['single_exam_premium', 'jamb_season'],
        limitations: { size: 500 }
      },
      {
        id: 'advanced_offline',
        name: 'Advanced Offline Access',
        description: 'Download up to 1GB of content',
        category: 'offline',
        requiredTier: ['dual_exam_bundle', 'waec_neco_prep'],
        limitations: { size: 1024 }
      },
      {
        id: 'unlimited_offline',
        name: 'Unlimited Offline Access',
        description: 'No download restrictions',
        category: 'offline',
        requiredTier: [
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },

      // TESTING FEATURES
      {
        id: 'basic_practice',
        name: 'Basic Practice Tests',
        description: '3 practice tests per month',
        category: 'testing',
        requiredTier: ['free'],
        limitations: { monthly: 3 }
      },
      {
        id: 'unlimited_practice',
        name: 'Unlimited Practice Tests',
        description: 'Unlimited practice tests and mock exams',
        category: 'testing',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'jamb_simulation',
        name: 'JAMB CBT Simulation',
        description: 'Full CBT-style JAMB simulations',
        category: 'testing',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'complete_secondary'
        ],
        examSpecific: ['JAMB']
      },
      {
        id: 'waec_practical',
        name: 'WAEC Practical Tests',
        description: 'Practical and lab-based questions',
        category: 'testing',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'waec_neco_prep',
          'complete_secondary'
        ],
        examSpecific: ['WAEC']
      },
      {
        id: 'neco_practical',
        name: 'NECO Practical Tests',
        description: 'Practical and application-based questions',
        category: 'testing',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'waec_neco_prep',
          'complete_secondary'
        ],
        examSpecific: ['NECO']
      },

      // SUPPORT FEATURES
      {
        id: 'community_support',
        name: 'Community Support',
        description: 'Access to community forums',
        category: 'support',
        requiredTier: ['free', 'single_exam_premium', 'dual_exam_bundle', 'all_access_pass', 'student_annual', 'jamb_season', 'waec_neco_prep', 'complete_secondary']
      },
      {
        id: 'priority_support',
        name: 'Priority Support',
        description: 'Faster response times for queries',
        category: 'support',
        requiredTier: [
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },
      {
        id: 'premium_support',
        name: 'Premium Support',
        description: '24/7 priority support with dedicated agents',
        category: 'support',
        requiredTier: [
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },

      // BONUS FEATURES
      {
        id: 'ads_present',
        name: 'With Advertisements',
        description: 'App includes advertisements',
        category: 'bonus',
        requiredTier: ['free']
      },
      {
        id: 'ad_free',
        name: 'Ad-Free Experience',
        description: 'No advertisements in the app',
        category: 'bonus',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'family_sharing',
        name: 'Family Sharing',
        description: 'Share subscription with family members',
        category: 'bonus',
        requiredTier: ['student_annual', 'complete_secondary']
      },
      {
        id: 'expert_explanations',
        name: 'Expert Explanations',
        description: 'Detailed explanations by subject experts',
        category: 'bonus',
        requiredTier: [
          'single_exam_premium',
          'dual_exam_bundle',
          'all_access_pass',
          'student_annual',
          'jamb_season',
          'waec_neco_prep',
          'complete_secondary'
        ]
      },
      {
        id: 'video_lessons',
        name: 'Video Lessons',
        description: 'Access to video lessons and tutorials',
        category: 'bonus',
        requiredTier: [
          'all_access_pass',
          'student_annual',
          'complete_secondary'
        ]
      },
      {
        id: 'career_guidance',
        name: 'Career Guidance',
        description: 'University and career counseling',
        category: 'bonus',
        requiredTier: ['complete_secondary']
      },
      {
        id: 'scholarship_alerts',
        name: 'Scholarship Alerts',
        description: 'Notifications about scholarship opportunities',
        category: 'bonus',
        requiredTier: ['complete_secondary']
      }
    ];
  }

  /**
   * Check if user can access a specific feature
   */
  async checkFeatureAccess(
    featureId: string,
    userSubscription?: UserSubscription,
    examType?: ExamType,
    subject?: SubjectType
  ): Promise<UnlockResult> {
    const feature = this.featureConfigs.find(f => f.id === featureId);

    if (!feature) {
      return {
        granted: false,
        reason: 'Feature not found'
      };
    }

    // Get current subscription
    const subscription = userSubscription; // Would get from subscription service

    const currentTier: SubscriptionTier = subscription?.tier || 'free';

    // Check if current tier supports the feature
    if (!feature.requiredTier.includes(currentTier)) {
      const recommendedTier = this.getRecommendedUpgrade(feature.requiredTier);

      return {
        granted: false,
        reason: `Feature requires ${recommendedTier} subscription`,
        upgradeRequired: recommendedTier,
        upgradeMessage: this.getUpgradeMessage(feature, recommendedTier),
        trialAvailable: this.hasTrialAvailable(recommendedTier)
      };
    }

    // Check exam-specific restrictions
    if (feature.examSpecific && examType) {
      if (!feature.examSpecific.includes(examType)) {
        return {
          granted: false,
          reason: `Feature not available for ${examType}`
        };
      }

      // Check if user has access to this exam type
      if (subscription && !subscription.examAccess.includes(examType)) {
        return {
          granted: false,
          reason: `No access to ${examType} in current plan`,
          upgradeRequired: this.getExamAccessTier(examType),
          upgradeMessage: `Upgrade to access ${examType} features`
        };
      }
    }

    // Check subject-specific restrictions
    if (feature.subjectSpecific && subject) {
      if (!feature.subjectSpecific.includes(subject)) {
        return {
          granted: false,
          reason: `Feature not available for ${subject}`
        };
      }
    }

    // Check usage limitations
    if (feature.limitations) {
      const usageCheck = await this.checkUsageLimitations(feature, subscription);
      if (!usageCheck.allowed) {
        return {
          granted: false,
          reason: usageCheck.reason,
          upgradeRequired: this.getRecommendedUpgrade(feature.requiredTier),
          upgradeMessage: 'Upgrade for unlimited access'
        };
      }
    }

    return { granted: true };
  }

  /**
   * Get all accessible features for current subscription
   */
  getAccessibleFeatures(
    userSubscription?: UserSubscription,
    examType?: ExamType
  ): FeatureConfig[] {
    const currentTier: SubscriptionTier = userSubscription?.tier || 'free';

    return this.featureConfigs.filter(feature => {
      // Check tier access
      if (!feature.requiredTier.includes(currentTier)) {
        return false;
      }

      // Check exam-specific access
      if (feature.examSpecific && examType) {
        if (!feature.examSpecific.includes(examType)) {
          return false;
        }

        // Check subscription exam access
        if (userSubscription && !userSubscription.examAccess.includes(examType)) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Get features by category for current subscription
   */
  getFeaturesByCategory(
    category: FeatureConfig['category'],
    userSubscription?: UserSubscription,
    examType?: ExamType
  ): FeatureConfig[] {
    return this.getAccessibleFeatures(userSubscription, examType)
      .filter(feature => feature.category === category);
  }

  /**
   * Get feature limitations for current tier
   */
  getFeatureLimitations(
    featureId: string,
    userSubscription?: UserSubscription
  ): FeatureConfig['limitations'] | null {
    const feature = this.featureConfigs.find(f => f.id === featureId);
    if (!feature) return null;

    const currentTier: SubscriptionTier = userSubscription?.tier || 'free';

    // Return limitations only if user has access to the feature
    if (feature.requiredTier.includes(currentTier)) {
      return feature.limitations || null;
    }

    return null;
  }

  /**
   * Get comprehensive feature access for exam type
   */
  async getExamFeatureMatrix(
    examType: ExamType,
    userSubscription?: UserSubscription
  ): Promise<ExamFeatureAccess> {
    const features = {
      unlimitedQuestions: false,
      detailedAnalytics: false,
      crossExamComparison: false,
      offlineAccess: false,
      practiceTests: false,
      mockExams: false,
      progressTracking: false,
      studyReminders: false,
      expertExplanations: false,
      videoLessons: false,
      studyPlanner: false,
      performancePrediction: false,
      weakAreaAnalysis: false,
      timeManagementTools: false,
      examSimulation: false
    };

    const limitations: any = {};

    // Check each feature
    const unlimitedQuestionsResult = await this.checkFeatureAccess('unlimited_questions', userSubscription, examType);
    features.unlimitedQuestions = unlimitedQuestionsResult.granted;

    if (!unlimitedQuestionsResult.granted) {
      const limitedQuestionsFeature = this.featureConfigs.find(f => f.id === 'limited_questions');
      if (limitedQuestionsFeature?.limitations?.daily) {
        limitations.questionsPerDay = limitedQuestionsFeature.limitations.daily;
      }
    }

    const detailedAnalyticsResult = await this.checkFeatureAccess('detailed_analytics', userSubscription, examType);
    features.detailedAnalytics = detailedAnalyticsResult.granted;

    const crossExamResult = await this.checkFeatureAccess('cross_exam_analytics', userSubscription, examType);
    features.crossExamComparison = crossExamResult.granted;

    // Offline access check
    const unlimitedOfflineResult = await this.checkFeatureAccess('unlimited_offline', userSubscription, examType);
    const advancedOfflineResult = await this.checkFeatureAccess('advanced_offline', userSubscription, examType);
    const basicOfflineResult = await this.checkFeatureAccess('basic_offline', userSubscription, examType);

    if (unlimitedOfflineResult.granted) {
      features.offlineAccess = true;
    } else if (advancedOfflineResult.granted) {
      features.offlineAccess = true;
      limitations.offlineContentSize = 1024;
    } else if (basicOfflineResult.granted) {
      features.offlineAccess = true;
      limitations.offlineContentSize = 500;
    }

    // Practice tests
    const unlimitedPracticeResult = await this.checkFeatureAccess('unlimited_practice', userSubscription, examType);
    features.practiceTests = unlimitedPracticeResult.granted;

    if (!unlimitedPracticeResult.granted) {
      const basicPracticeFeature = this.featureConfigs.find(f => f.id === 'basic_practice');
      if (basicPracticeFeature?.limitations?.monthly) {
        limitations.testsPerMonth = basicPracticeFeature.limitations.monthly;
      }
    }

    // Mock exams
    features.mockExams = unlimitedPracticeResult.granted;

    // Other features
    features.progressTracking = true; // Available to all
    features.studyReminders = unlimitedQuestionsResult.granted;

    const expertExplanationsResult = await this.checkFeatureAccess('expert_explanations', userSubscription, examType);
    features.expertExplanations = expertExplanationsResult.granted;

    const videoLessonsResult = await this.checkFeatureAccess('video_lessons', userSubscription, examType);
    features.videoLessons = videoLessonsResult.granted;

    features.studyPlanner = unlimitedQuestionsResult.granted;

    const performancePredictionResult = await this.checkFeatureAccess('performance_prediction', userSubscription, examType);
    features.performancePrediction = performancePredictionResult.granted;

    const weakAreaAnalysisResult = await this.checkFeatureAccess('weak_area_analysis', userSubscription, examType);
    features.weakAreaAnalysis = weakAreaAnalysisResult.granted;

    features.timeManagementTools = unlimitedQuestionsResult.granted;

    // Exam-specific simulation
    if (examType === 'JAMB') {
      const jambSimulationResult = await this.checkFeatureAccess('jamb_simulation', userSubscription, examType);
      features.examSimulation = jambSimulationResult.granted;
    } else {
      features.examSimulation = unlimitedPracticeResult.granted;
    }

    return {
      examType,
      features,
      limitations: Object.keys(limitations).length > 0 ? limitations : undefined
    };
  }

  // Private helper methods

  private getRecommendedUpgrade(requiredTiers: SubscriptionTier[]): SubscriptionTier {
    // Order tiers by value/features
    const tierPriority: SubscriptionTier[] = [
      'single_exam_premium',
      'jamb_season',
      'dual_exam_bundle',
      'waec_neco_prep',
      'all_access_pass',
      'student_annual',
      'complete_secondary'
    ];

    // Find the lowest tier that supports the feature
    for (const tier of tierPriority) {
      if (requiredTiers.includes(tier)) {
        return tier;
      }
    }

    return 'single_exam_premium'; // Default recommendation
  }

  private getUpgradeMessage(feature: FeatureConfig, recommendedTier: SubscriptionTier): string {
    const tierNames = {
      single_exam_premium: 'Single Exam Premium',
      dual_exam_bundle: 'Dual Exam Bundle',
      all_access_pass: 'All-Access Pass',
      student_annual: 'Student Annual',
      jamb_season: 'JAMB Season',
      waec_neco_prep: 'WAEC/NECO Prep',
      complete_secondary: 'Complete Secondary'
    };

    return `Upgrade to ${tierNames[recommendedTier]} to unlock ${feature.name}`;
  }

  private hasTrialAvailable(tier: SubscriptionTier): boolean {
    // Limited-time offers don't have trials
    return !['jamb_season', 'waec_neco_prep'].includes(tier);
  }

  private getExamAccessTier(examType: ExamType): SubscriptionTier {
    // Return the most appropriate tier for exam access
    switch (examType) {
      case 'JAMB':
        return 'jamb_season';
      case 'WAEC':
      case 'NECO':
        return 'waec_neco_prep';
      default:
        return 'single_exam_premium';
    }
  }

  private async checkUsageLimitations(
    feature: FeatureConfig,
    subscription?: UserSubscription
  ): Promise<{ allowed: boolean; reason?: string }> {
    if (!feature.limitations) {
      return { allowed: true };
    }

    // In a real implementation, this would check actual usage data
    // For now, assume limits are not exceeded
    return { allowed: true };
  }
}