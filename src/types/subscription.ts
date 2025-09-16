import { ExamType, SubjectType } from './exam';

export type SubscriptionTier =
  | 'free'
  | 'single_exam_premium'
  | 'dual_exam_bundle'
  | 'all_access_pass'
  | 'student_annual'
  | 'jamb_season'
  | 'waec_neco_prep'
  | 'complete_secondary';

export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'trial' | 'pending' | 'suspended';

export type PaymentProvider = 'paystack' | 'flutterwave' | 'google_play' | 'apple_pay';

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  description: string;
  price: number;
  currency: 'NGN';
  duration: {
    months: number;
    isRecurring: boolean;
  };
  examAccess: ExamType[];
  features: SubscriptionFeature[];
  limitations: SubscriptionLimitation[];
  specialOffers?: SpecialOffer[];
  familySharing?: boolean;
  maxFamilyMembers?: number;
  isPopular?: boolean;
  isLimitedTime?: boolean;
  validUntil?: Date;
}

export interface SubscriptionFeature {
  id: string;
  name: string;
  description: string;
  category: 'access' | 'analytics' | 'offline' | 'support' | 'bonus';
  examSpecific?: ExamType[];
  unlimited?: boolean;
  value?: number | string;
}

export interface SubscriptionLimitation {
  type: 'questions_per_day' | 'subjects_per_exam' | 'offline_downloads' | 'analytics_history';
  value: number;
  examSpecific?: ExamType[];
  subjectSpecific?: SubjectType[];
}

export interface SpecialOffer {
  id: string;
  type: 'discount' | 'bonus_features' | 'extended_access' | 'family_upgrade';
  title: string;
  description: string;
  value: number | string;
  validUntil?: Date;
  conditions?: string[];
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  startDate: Date;
  endDate: Date;
  autoRenew: boolean;
  examAccess: ExamType[];
  remainingQuestions: Record<ExamType, Record<SubjectType, number>>; // Daily limits for free tier
  usageHistory: UsageRecord[];
  paymentHistory: PaymentRecord[];
  familyGroup?: FamilyGroup;
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    lastAccessedAt: Date;
    deviceCount: number;
    referralCode?: string;
  };
}

export interface UsageRecord {
  date: Date;
  examType: ExamType;
  subject: SubjectType;
  questionsAnswered: number;
  timeSpent: number; // minutes
  features: string[]; // Features used
}

export interface PaymentRecord {
  id: string;
  transactionId: string;
  provider: PaymentProvider;
  amount: number;
  currency: 'NGN';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentDate: Date;
  planId: string;
  metadata: {
    paymentMethod: string;
    reference: string;
    gateway_response?: string;
  };
}

export interface FamilyGroup {
  id: string;
  ownerId: string;
  name: string;
  members: FamilyMember[];
  subscriptionId: string;
  maxMembers: number;
  createdAt: Date;
  settings: {
    allowChildAccess: boolean;
    restrictedHours?: {
      start: string;
      end: string;
    };
    allowedExams: ExamType[];
  };
}

export interface FamilyMember {
  userId: string;
  role: 'owner' | 'parent' | 'child';
  joinedAt: Date;
  permissions: {
    canViewProgress: boolean;
    canChangeSettings: boolean;
    canInviteMembers: boolean;
  };
  examAccess: ExamType[];
}

export interface SubscriptionMetrics {
  totalSubscribers: number;
  activeSubscribers: number;
  churnRate: number;
  revenueByTier: Record<SubscriptionTier, number>;
  conversionRate: number;
  averageSubscriptionValue: number;
  retentionRate: {
    month1: number;
    month3: number;
    month6: number;
    month12: number;
  };
  popularPlans: Array<{
    planId: string;
    subscriberCount: number;
    revenue: number;
  }>;
}

export interface ExamFeatureAccess {
  examType: ExamType;
  features: {
    unlimitedQuestions: boolean;
    detailedAnalytics: boolean;
    crossExamComparison: boolean;
    offlineAccess: boolean;
    practiceTests: boolean;
    mockExams: boolean;
    progressTracking: boolean;
    studyReminders: boolean;
    expertExplanations: boolean;
    videoLessons: boolean;
    studyPlanner: boolean;
    performancePrediction: boolean;
    weakAreaAnalysis: boolean;
    timeManagementTools: boolean;
    examSimulation: boolean;
  };
  limitations?: {
    questionsPerDay?: number;
    testsPerMonth?: number;
    offlineContentSize?: number; // MB
    analyticsHistory?: number; // days
  };
}

export interface CrossExamAnalytics {
  userId: string;
  examComparisons: Array<{
    examTypes: ExamType[];
    subjects: SubjectType[];
    performanceComparison: {
      averageScores: Record<ExamType, number>;
      timeSpentComparison: Record<ExamType, number>;
      difficultyPreference: Record<ExamType, string>;
      strongestAreas: Record<ExamType, SubjectType[]>;
      weakestAreas: Record<ExamType, SubjectType[]>;
    };
    recommendations: {
      focusAreas: string[];
      studyPlan: StudyPlanItem[];
      timeAllocation: Record<ExamType, number>; // percentage
    };
  }>;
  overallMetrics: {
    totalStudyTime: number;
    questionsAnswered: number;
    averageAccuracy: number;
    consistencyScore: number;
    improvementRate: number;
  };
  generatedAt: Date;
}

export interface StudyPlanItem {
  examType: ExamType;
  subject: SubjectType;
  topic: string;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: number; // minutes
  questionsRecommended: number;
  deadline?: Date;
}

export interface SubscriptionAction {
  type: 'upgrade' | 'downgrade' | 'cancel' | 'pause' | 'resume' | 'family_invite' | 'payment_retry';
  planId?: string;
  effectiveDate?: Date;
  reason?: string;
  metadata?: Record<string, any>;
}

export interface PlanComparison {
  currentPlan: SubscriptionPlan;
  targetPlan: SubscriptionPlan;
  differences: {
    priceChange: number;
    examAccessChanges: {
      added: ExamType[];
      removed: ExamType[];
    };
    featureChanges: {
      added: SubscriptionFeature[];
      removed: SubscriptionFeature[];
    };
    limitationChanges: {
      improved: SubscriptionLimitation[];
      reduced: SubscriptionLimitation[];
    };
  };
  recommendations: string[];
  savings?: {
    amount: number;
    period: string;
  };
}

export interface SubscriptionNotification {
  id: string;
  userId: string;
  type: 'renewal_reminder' | 'payment_failed' | 'plan_expired' | 'feature_unlock' | 'family_invite' | 'upgrade_offer';
  title: string;
  message: string;
  actionRequired: boolean;
  actionUrl?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  scheduledFor?: Date;
  sentAt?: Date;
  readAt?: Date;
  metadata: {
    planId?: string;
    amount?: number;
    examType?: ExamType;
    expiryDate?: Date;
  };
}

export interface SubscriptionPromotion {
  id: string;
  title: string;
  description: string;
  type: 'percentage_discount' | 'fixed_discount' | 'free_trial_extension' | 'bonus_features';
  value: number;
  applicablePlans: SubscriptionTier[];
  targetAudience: {
    currentTier?: SubscriptionTier[];
    examTypes?: ExamType[];
    usagePattern?: 'new_user' | 'active_user' | 'churned_user';
    location?: string[];
  };
  validFrom: Date;
  validUntil: Date;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  conditions: string[];
}

export interface QuotaManager {
  userId: string;
  subscriptionTier: SubscriptionTier;
  quotas: {
    daily: {
      questions: Record<ExamType, Record<SubjectType, {
        limit: number;
        used: number;
        resetTime: Date;
      }>>;
      practiceTests: {
        limit: number;
        used: number;
        resetTime: Date;
      };
    };
    monthly: {
      offlineDownloads: {
        limit: number; // MB
        used: number;
        resetTime: Date;
      };
      mockExams: {
        limit: number;
        used: number;
        resetTime: Date;
      };
    };
  };
  lastUpdated: Date;
}