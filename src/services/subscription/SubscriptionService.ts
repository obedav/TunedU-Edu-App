import {
  SubscriptionPlan,
  SubscriptionTier,
  UserSubscription,
  ExamFeatureAccess,
  QuotaManager,
  PlanComparison,
  CrossExamAnalytics,
  SubscriptionAction,
  PaymentRecord,
  FamilyGroup
} from '../../types/subscription';
import { ExamType, SubjectType } from '../../types/exam';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class SubscriptionService {
  private static instance: SubscriptionService;
  private subscriptionPlans: SubscriptionPlan[] = [];
  private userSubscription: UserSubscription | null = null;
  private quotaManager: QuotaManager | null = null;

  private constructor() {
    this.initializeSubscriptionPlans();
  }

  static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  /**
   * Initialize all subscription plans with Nigerian pricing
   */
  private initializeSubscriptionPlans(): void {
    this.subscriptionPlans = [
      // Free Tier
      {
        id: 'free_tier',
        tier: 'free',
        name: 'Free Access',
        description: '5 questions per subject per day across all exams',
        price: 0,
        currency: 'NGN',
        duration: { months: 0, isRecurring: false },
        examAccess: ['JAMB', 'WAEC', 'NECO'],
        features: [
          {
            id: 'basic_access',
            name: 'Basic Question Access',
            description: 'Limited daily questions',
            category: 'access'
          },
          {
            id: 'basic_progress',
            name: 'Basic Progress Tracking',
            description: 'Simple score tracking',
            category: 'analytics'
          }
        ],
        limitations: [
          {
            type: 'questions_per_day',
            value: 5,
            examSpecific: ['JAMB', 'WAEC', 'NECO']
          }
        ]
      },

      // Single Exam Premium
      {
        id: 'single_exam_premium',
        tier: 'single_exam_premium',
        name: 'Single Exam Premium',
        description: 'Unlimited access to one exam type',
        price: 2000,
        currency: 'NGN',
        duration: { months: 1, isRecurring: true },
        examAccess: [], // User selects one exam
        features: [
          {
            id: 'unlimited_questions',
            name: 'Unlimited Questions',
            description: 'No daily limits for selected exam',
            category: 'access',
            unlimited: true
          },
          {
            id: 'detailed_analytics',
            name: 'Detailed Analytics',
            description: 'Comprehensive performance insights',
            category: 'analytics'
          },
          {
            id: 'offline_access',
            name: 'Offline Access',
            description: 'Download content for offline study',
            category: 'offline'
          },
          {
            id: 'ad_free',
            name: 'Ad-Free Experience',
            description: 'No advertisements',
            category: 'bonus'
          }
        ],
        limitations: [
          {
            type: 'offline_downloads',
            value: 500 // MB
          }
        ]
      },

      // Dual Exam Bundle
      {
        id: 'dual_exam_bundle',
        tier: 'dual_exam_bundle',
        name: 'Dual Exam Bundle',
        description: 'Choose any two exams with full access',
        price: 3500,
        currency: 'NGN',
        duration: { months: 1, isRecurring: true },
        examAccess: [], // User selects two exams
        features: [
          {
            id: 'unlimited_questions',
            name: 'Unlimited Questions',
            description: 'No limits for both selected exams',
            category: 'access',
            unlimited: true
          },
          {
            id: 'cross_exam_analytics',
            name: 'Cross-Exam Analytics',
            description: 'Compare performance across exams',
            category: 'analytics'
          },
          {
            id: 'advanced_offline',
            name: 'Advanced Offline Access',
            description: 'Extended offline content',
            category: 'offline'
          },
          {
            id: 'priority_support',
            name: 'Priority Support',
            description: 'Faster response times',
            category: 'support'
          }
        ],
        limitations: [
          {
            type: 'offline_downloads',
            value: 1000 // MB
          }
        ],
        isPopular: true
      },

      // All-Access Pass
      {
        id: 'all_access_pass',
        tier: 'all_access_pass',
        name: 'All-Access Pass',
        description: 'Complete access to JAMB, WAEC, and NECO',
        price: 5000,
        currency: 'NGN',
        duration: { months: 1, isRecurring: true },
        examAccess: ['JAMB', 'WAEC', 'NECO'],
        features: [
          {
            id: 'unlimited_everything',
            name: 'Unlimited Everything',
            description: 'No limits across all exams',
            category: 'access',
            unlimited: true
          },
          {
            id: 'complete_analytics',
            name: 'Complete Analytics Suite',
            description: 'Full analytics across all exams',
            category: 'analytics'
          },
          {
            id: 'unlimited_offline',
            name: 'Unlimited Offline',
            description: 'No download restrictions',
            category: 'offline',
            unlimited: true
          },
          {
            id: 'premium_support',
            name: 'Premium Support',
            description: '24/7 priority support',
            category: 'support'
          },
          {
            id: 'exclusive_content',
            name: 'Exclusive Content',
            description: 'Access to premium questions and materials',
            category: 'bonus'
          }
        ],
        limitations: []
      },

      // Student Annual
      {
        id: 'student_annual',
        tier: 'student_annual',
        name: 'Student Annual',
        description: 'All exams + family sharing for the whole year',
        price: 25000,
        currency: 'NGN',
        duration: { months: 12, isRecurring: true },
        examAccess: ['JAMB', 'WAEC', 'NECO'],
        familySharing: true,
        maxFamilyMembers: 5,
        features: [
          {
            id: 'everything_annual',
            name: 'Everything Included',
            description: 'All features for 12 months',
            category: 'access',
            unlimited: true
          },
          {
            id: 'family_sharing',
            name: 'Family Sharing',
            description: 'Share with up to 5 family members',
            category: 'bonus',
            value: '5 members'
          },
          {
            id: 'annual_savings',
            name: 'Annual Savings',
            description: 'Save ₦35,000 compared to monthly',
            category: 'bonus'
          }
        ],
        limitations: [],
        specialOffers: [
          {
            id: 'annual_discount',
            type: 'discount',
            title: 'Annual Discount',
            description: 'Save 58% with annual payment',
            value: 58
          }
        ]
      },

      // JAMB Season Special
      {
        id: 'jamb_season',
        tier: 'jamb_season',
        name: 'JAMB Season',
        description: '4 months focused JAMB preparation',
        price: 8000,
        currency: 'NGN',
        duration: { months: 4, isRecurring: false },
        examAccess: ['JAMB'],
        features: [
          {
            id: 'jamb_intensive',
            name: 'JAMB Intensive Program',
            description: 'Focused 4-month JAMB preparation',
            category: 'access',
            examSpecific: ['JAMB']
          },
          {
            id: 'jamb_simulation',
            name: 'Unlimited JAMB Simulations',
            description: 'CBT-style practice tests',
            category: 'access',
            unlimited: true
          },
          {
            id: 'jamb_analytics',
            name: 'JAMB-Specific Analytics',
            description: 'Detailed JAMB performance insights',
            category: 'analytics'
          }
        ],
        limitations: [],
        isLimitedTime: true,
        validUntil: new Date('2024-06-30') // JAMB season ends
      },

      // WAEC/NECO Prep
      {
        id: 'waec_neco_prep',
        tier: 'waec_neco_prep',
        name: 'WAEC/NECO Prep',
        description: '6 months preparation for senior school exams',
        price: 12000,
        currency: 'NGN',
        duration: { months: 6, isRecurring: false },
        examAccess: ['WAEC', 'NECO'],
        features: [
          {
            id: 'senior_exam_prep',
            name: 'Senior Exam Preparation',
            description: 'Comprehensive WAEC & NECO prep',
            category: 'access',
            examSpecific: ['WAEC', 'NECO']
          },
          {
            id: 'practical_questions',
            name: 'Practical Questions',
            description: 'Lab-based and practical questions',
            category: 'access'
          },
          {
            id: 'comparative_analytics',
            name: 'Comparative Analytics',
            description: 'Compare WAEC vs NECO performance',
            category: 'analytics'
          }
        ],
        limitations: []
      },

      // Complete Secondary
      {
        id: 'complete_secondary',
        tier: 'complete_secondary',
        name: 'Complete Secondary',
        description: 'All exams + extras for complete secondary education',
        price: 30000,
        currency: 'NGN',
        duration: { months: 12, isRecurring: true },
        examAccess: ['JAMB', 'WAEC', 'NECO'],
        familySharing: true,
        maxFamilyMembers: 8,
        features: [
          {
            id: 'complete_package',
            name: 'Complete Package',
            description: 'Everything for secondary education',
            category: 'access',
            unlimited: true
          },
          {
            id: 'career_guidance',
            name: 'Career Guidance',
            description: 'University and career counseling',
            category: 'bonus'
          },
          {
            id: 'scholarship_alerts',
            name: 'Scholarship Alerts',
            description: 'Notifications about scholarship opportunities',
            category: 'bonus'
          },
          {
            id: 'extended_family',
            name: 'Extended Family Sharing',
            description: 'Share with up to 8 family members',
            category: 'bonus',
            value: '8 members'
          }
        ],
        limitations: []
      }
    ];
  }

  /**
   * Get all available subscription plans
   */
  getSubscriptionPlans(): SubscriptionPlan[] {
    return this.subscriptionPlans.filter(plan => {
      // Filter out expired limited-time offers
      if (plan.isLimitedTime && plan.validUntil && plan.validUntil < new Date()) {
        return false;
      }
      return true;
    });
  }

  /**
   * Get subscription plan by ID
   */
  getSubscriptionPlan(planId: string): SubscriptionPlan | null {
    return this.subscriptionPlans.find(plan => plan.id === planId) || null;
  }

  /**
   * Get plans by tier
   */
  getPlansByTier(tier: SubscriptionTier): SubscriptionPlan[] {
    return this.subscriptionPlans.filter(plan => plan.tier === tier);
  }

  /**
   * Get recommended plans for user based on exam preferences
   */
  getRecommendedPlans(
    examPreferences: ExamType[],
    budget?: number,
    isStudent: boolean = true
  ): SubscriptionPlan[] {
    const allPlans = this.getSubscriptionPlans();

    return allPlans
      .filter(plan => {
        // Budget filter
        if (budget && plan.price > budget) return false;

        // Exam access filter
        if (examPreferences.length === 0) return true;

        if (plan.examAccess.length === 0) {
          // Plans that allow user selection (single/dual exam)
          return examPreferences.length <= 2;
        }

        // Check if plan covers user's exam preferences
        return examPreferences.every(exam => plan.examAccess.includes(exam));
      })
      .sort((a, b) => {
        // Sort by value (features per naira)
        const aValue = a.features.length / Math.max(a.price, 1);
        const bValue = b.features.length / Math.max(b.price, 1);
        return bValue - aValue;
      })
      .slice(0, 3); // Top 3 recommendations
  }

  /**
   * Compare two subscription plans
   */
  comparePlans(currentPlanId: string, targetPlanId: string): PlanComparison | null {
    const currentPlan = this.getSubscriptionPlan(currentPlanId);
    const targetPlan = this.getSubscriptionPlan(targetPlanId);

    if (!currentPlan || !targetPlan) return null;

    const priceChange = targetPlan.price - currentPlan.price;

    // Exam access changes
    const currentExams = new Set(currentPlan.examAccess);
    const targetExams = new Set(targetPlan.examAccess);

    const addedExams = targetPlan.examAccess.filter(exam => !currentExams.has(exam));
    const removedExams = currentPlan.examAccess.filter(exam => !targetExams.has(exam));

    // Feature changes
    const currentFeatureIds = new Set(currentPlan.features.map(f => f.id));
    const targetFeatureIds = new Set(targetPlan.features.map(f => f.id));

    const addedFeatures = targetPlan.features.filter(f => !currentFeatureIds.has(f.id));
    const removedFeatures = currentPlan.features.filter(f => !targetFeatureIds.has(f.id));

    // Generate recommendations
    const recommendations: string[] = [];

    if (priceChange < 0) {
      recommendations.push('This plan costs less while maintaining key features');
    } else if (addedFeatures.length > 0) {
      recommendations.push(`Gain ${addedFeatures.length} additional features`);
    }

    if (addedExams.length > 0) {
      recommendations.push(`Access to ${addedExams.join(', ')} exams`);
    }

    // Calculate savings for annual plans
    let savings: { amount: number; period: string } | undefined;
    if (targetPlan.duration.months === 12 && currentPlan.duration.months === 1) {
      const annualCostMonthly = currentPlan.price * 12;
      const annualSavings = annualCostMonthly - targetPlan.price;
      if (annualSavings > 0) {
        savings = { amount: annualSavings, period: 'annually' };
      }
    }

    return {
      currentPlan,
      targetPlan,
      differences: {
        priceChange,
        examAccessChanges: { added: addedExams, removed: removedExams },
        featureChanges: { added: addedFeatures, removed: removedFeatures },
        limitationChanges: { improved: [], reduced: [] } // Would implement detailed comparison
      },
      recommendations,
      savings
    };
  }

  /**
   * Check if user can access specific exam features
   */
  getExamFeatureAccess(examType: ExamType): ExamFeatureAccess {
    const subscription = this.userSubscription;

    if (!subscription || subscription.status !== 'active') {
      // Free tier limitations
      return {
        examType,
        features: {
          unlimitedQuestions: false,
          detailedAnalytics: false,
          crossExamComparison: false,
          offlineAccess: false,
          practiceTests: true,
          mockExams: false,
          progressTracking: true,
          studyReminders: false,
          expertExplanations: false,
          videoLessons: false,
          studyPlanner: false,
          performancePrediction: false,
          weakAreaAnalysis: false,
          timeManagementTools: false,
          examSimulation: false
        },
        limitations: {
          questionsPerDay: 5,
          testsPerMonth: 3,
          offlineContentSize: 0,
          analyticsHistory: 7
        }
      };
    }

    // Check if exam is included in subscription
    const hasExamAccess = subscription.examAccess.includes(examType);

    if (!hasExamAccess) {
      return this.getExamFeatureAccess(examType); // Return free tier
    }

    // Premium access based on subscription tier
    const baseFeatures = {
      unlimitedQuestions: true,
      detailedAnalytics: true,
      crossExamComparison: false,
      offlineAccess: true,
      practiceTests: true,
      mockExams: true,
      progressTracking: true,
      studyReminders: true,
      expertExplanations: true,
      videoLessons: false,
      studyPlanner: true,
      performancePrediction: false,
      weakAreaAnalysis: true,
      timeManagementTools: true,
      examSimulation: true
    };

    // Enhanced features for higher tiers
    if (['all_access_pass', 'student_annual', 'complete_secondary'].includes(subscription.tier)) {
      baseFeatures.crossExamComparison = true;
      baseFeatures.performancePrediction = true;
      baseFeatures.videoLessons = true;
    }

    return {
      examType,
      features: baseFeatures,
      limitations: subscription.tier === 'single_exam_premium' ? {
        offlineContentSize: 500
      } : {}
    };
  }

  /**
   * Check daily question quota
   */
  async checkQuestionQuota(examType: ExamType, subject: SubjectType): Promise<{
    canAnswer: boolean;
    remaining: number;
    resetTime: Date;
  }> {
    if (!this.quotaManager) {
      await this.loadQuotaManager();
    }

    const subscription = this.userSubscription;

    // Unlimited for premium users
    if (subscription && subscription.status === 'active' &&
        subscription.examAccess.includes(examType)) {
      return {
        canAnswer: true,
        remaining: -1, // Unlimited
        resetTime: new Date()
      };
    }

    // Free tier quota check
    const quota = this.quotaManager?.quotas.daily.questions[examType]?.[subject];

    if (!quota) {
      // Initialize quota if not exists
      await this.initializeQuota(examType, subject);
      return {
        canAnswer: true,
        remaining: 4, // 5 per day, assuming 1 already used
        resetTime: this.getNextMidnight()
      };
    }

    const canAnswer = quota.used < quota.limit;
    const remaining = Math.max(0, quota.limit - quota.used);

    return {
      canAnswer,
      remaining,
      resetTime: quota.resetTime
    };
  }

  /**
   * Record question usage
   */
  async recordQuestionUsage(examType: ExamType, subject: SubjectType): Promise<void> {
    if (!this.quotaManager) {
      await this.loadQuotaManager();
    }

    if (!this.quotaManager) return;

    // Don't record for unlimited users
    if (this.userSubscription && this.userSubscription.status === 'active' &&
        this.userSubscription.examAccess.includes(examType)) {
      return;
    }

    // Initialize quota if not exists
    if (!this.quotaManager.quotas.daily.questions[examType]) {
      this.quotaManager.quotas.daily.questions[examType] = {} as any;
    }

    if (!this.quotaManager.quotas.daily.questions[examType][subject]) {
      await this.initializeQuota(examType, subject);
    }

    const quota = this.quotaManager.quotas.daily.questions[examType][subject];
    quota.used = Math.min(quota.used + 1, quota.limit);
    quota.resetTime = this.getNextMidnight();

    await this.saveQuotaManager();
  }

  /**
   * Get cross-exam analytics for premium users
   */
  async getCrossExamAnalytics(userId: string): Promise<CrossExamAnalytics | null> {
    const subscription = this.userSubscription;

    if (!subscription || !['dual_exam_bundle', 'all_access_pass', 'student_annual', 'complete_secondary'].includes(subscription.tier)) {
      return null; // Feature not available
    }

    // In a real implementation, this would fetch and analyze user data
    // For now, return a mock structure
    return {
      userId,
      examComparisons: [],
      overallMetrics: {
        totalStudyTime: 0,
        questionsAnswered: 0,
        averageAccuracy: 0,
        consistencyScore: 0,
        improvementRate: 0
      },
      generatedAt: new Date()
    };
  }

  /**
   * Create family group for family sharing plans
   */
  async createFamilyGroup(
    ownerId: string,
    groupName: string,
    subscriptionId: string
  ): Promise<FamilyGroup> {
    const subscription = this.userSubscription;

    if (!subscription?.familySharing) {
      throw new Error('Family sharing not available for current plan');
    }

    const familyGroup: FamilyGroup = {
      id: `family_${Date.now()}`,
      ownerId,
      name: groupName,
      members: [{
        userId: ownerId,
        role: 'owner',
        joinedAt: new Date(),
        permissions: {
          canViewProgress: true,
          canChangeSettings: true,
          canInviteMembers: true
        },
        examAccess: subscription.examAccess
      }],
      subscriptionId,
      maxMembers: subscription.maxFamilyMembers || 5,
      createdAt: new Date(),
      settings: {
        allowChildAccess: true,
        allowedExams: subscription.examAccess
      }
    };

    // Save family group
    await AsyncStorage.setItem(`family_group_${familyGroup.id}`, JSON.stringify(familyGroup));

    return familyGroup;
  }

  /**
   * Process subscription action (upgrade, downgrade, etc.)
   */
  async processSubscriptionAction(action: SubscriptionAction): Promise<{
    success: boolean;
    message: string;
    effectiveDate?: Date;
  }> {
    try {
      switch (action.type) {
        case 'upgrade':
        case 'downgrade':
          if (!action.planId) {
            throw new Error('Plan ID required for plan changes');
          }

          const newPlan = this.getSubscriptionPlan(action.planId);
          if (!newPlan) {
            throw new Error('Invalid plan ID');
          }

          // In a real implementation, this would:
          // 1. Calculate prorated charges
          // 2. Process payment if needed
          // 3. Update subscription in database
          // 4. Send confirmation

          return {
            success: true,
            message: `Successfully ${action.type}d to ${newPlan.name}`,
            effectiveDate: action.effectiveDate || new Date()
          };

        case 'cancel':
          // Mark subscription for cancellation at end of period
          if (this.userSubscription) {
            this.userSubscription.autoRenew = false;
            await this.saveUserSubscription();
          }

          return {
            success: true,
            message: 'Subscription will cancel at the end of current period'
          };

        case 'pause':
          // Implement subscription pause logic
          return {
            success: true,
            message: 'Subscription paused successfully'
          };

        case 'resume':
          // Implement subscription resume logic
          return {
            success: true,
            message: 'Subscription resumed successfully'
          };

        default:
          throw new Error('Unsupported action type');
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Action failed'
      };
    }
  }

  // Private helper methods

  private async loadQuotaManager(): Promise<void> {
    try {
      const quotaJson = await AsyncStorage.getItem('quota_manager');
      if (quotaJson) {
        this.quotaManager = JSON.parse(quotaJson);
      } else {
        await this.initializeQuotaManager();
      }
    } catch (error) {
      console.error('Failed to load quota manager:', error);
      await this.initializeQuotaManager();
    }
  }

  private async initializeQuotaManager(): Promise<void> {
    const userId = 'current_user'; // Get from auth service

    this.quotaManager = {
      userId,
      subscriptionTier: this.userSubscription?.tier || 'free',
      quotas: {
        daily: {
          questions: {} as any,
          practiceTests: {
            limit: 3,
            used: 0,
            resetTime: this.getNextMidnight()
          }
        },
        monthly: {
          offlineDownloads: {
            limit: 0,
            used: 0,
            resetTime: this.getNextMonth()
          },
          mockExams: {
            limit: 1,
            used: 0,
            resetTime: this.getNextMonth()
          }
        }
      },
      lastUpdated: new Date()
    };

    await this.saveQuotaManager();
  }

  private async initializeQuota(examType: ExamType, subject: SubjectType): Promise<void> {
    if (!this.quotaManager) return;

    if (!this.quotaManager.quotas.daily.questions[examType]) {
      this.quotaManager.quotas.daily.questions[examType] = {} as any;
    }

    this.quotaManager.quotas.daily.questions[examType][subject] = {
      limit: 5, // Free tier limit
      used: 0,
      resetTime: this.getNextMidnight()
    };

    await this.saveQuotaManager();
  }

  private async saveQuotaManager(): Promise<void> {
    if (this.quotaManager) {
      await AsyncStorage.setItem('quota_manager', JSON.stringify(this.quotaManager));
    }
  }

  private async saveUserSubscription(): Promise<void> {
    if (this.userSubscription) {
      await AsyncStorage.setItem('user_subscription', JSON.stringify(this.userSubscription));
    }
  }

  private getNextMidnight(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  private getNextMonth(): Date {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);
    return nextMonth;
  }
}