// Firebase Analytics Service for TunedU Multi-Exam Platform
import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';
import { ExamType, SubjectType } from '../../types/exam';

// Custom event types for Nigerian exam platform
export interface ExamAnalyticsEvents {
  // User onboarding
  onboarding_started: {
    user_type: 'new' | 'guest_converting';
    selected_exams: string;
    selected_state?: string;
  };

  onboarding_completed: {
    exam_types: string;
    target_university?: string;
    study_goals: string;
    time_spent: number;
  };

  // Exam interactions
  exam_type_selected: {
    exam_type: ExamType;
    previous_type?: ExamType;
    selection_method: 'dashboard' | 'search' | 'recommendation';
  };

  subject_selected: {
    exam_type: ExamType;
    subject: SubjectType;
    selection_reason: 'practice' | 'weakness' | 'recommendation' | 'random';
  };

  question_answered: {
    exam_type: ExamType;
    subject: SubjectType;
    question_id: string;
    is_correct: boolean;
    time_spent: number;
    difficulty: 'easy' | 'medium' | 'hard';
    attempt_number: number;
  };

  explanation_viewed: {
    exam_type: ExamType;
    subject: SubjectType;
    question_id: string;
    trigger: 'correct_answer' | 'incorrect_answer' | 'manual_request';
  };

  // Study sessions
  study_session_started: {
    exam_type: ExamType;
    subjects: string;
    session_type: 'practice' | 'mock_exam' | 'topic_focus' | 'weakness_training';
    questions_planned: number;
  };

  study_session_completed: {
    exam_type: ExamType;
    subjects: string;
    questions_answered: number;
    correct_answers: number;
    time_spent: number;
    completion_rate: number;
  };

  study_session_abandoned: {
    exam_type: ExamType;
    subjects: string;
    questions_answered: number;
    time_spent: number;
    abandonment_point: 'early' | 'mid' | 'late';
  };

  // Performance tracking
  milestone_achieved: {
    milestone_type: 'score' | 'streak' | 'questions' | 'subjects' | 'time';
    milestone_value: string;
    exam_type?: ExamType;
    achievement_date: string;
  };

  weakness_identified: {
    exam_type: ExamType;
    subject: SubjectType;
    topic?: string;
    weakness_score: number;
    sample_size: number;
  };

  strength_identified: {
    exam_type: ExamType;
    subject: SubjectType;
    topic?: string;
    strength_score: number;
    sample_size: number;
  };

  // Nigerian-specific events
  university_goal_set: {
    university_name: string;
    state: string;
    course: string;
    required_exams: string;
    target_scores: string;
  };

  jamb_cutoff_checked: {
    university: string;
    course: string;
    cutoff_score: number;
    user_current_average: number;
    gap: number;
  };

  waec_requirement_checked: {
    university: string;
    course: string;
    required_subjects: string;
    user_completed_subjects: string;
  };

  // Subscription and monetization
  premium_feature_attempted: {
    feature: 'detailed_analytics' | 'offline_questions' | 'ad_free' | 'unlimited_practice';
    current_plan: 'free' | 'premium';
    conversion_point: string;
  };

  subscription_purchased: {
    plan: 'premium_monthly' | 'premium_yearly';
    price: number;
    currency: 'NGN';
    payment_method: string;
    discount_applied?: string;
  };

  ad_interaction: {
    ad_type: 'banner' | 'interstitial' | 'rewarded';
    action: 'viewed' | 'clicked' | 'dismissed' | 'reward_earned';
    placement: 'between_questions' | 'after_session' | 'hint_request';
  };

  // App usage patterns
  language_changed: {
    from_language: 'en' | 'ha' | 'ig' | 'yo';
    to_language: 'en' | 'ha' | 'ig' | 'yo';
    trigger: 'settings' | 'onboarding' | 'content_request';
  };

  offline_usage: {
    action: 'questions_downloaded' | 'offline_session_started' | 'sync_requested';
    data_size?: number;
    connection_type?: string;
  };

  // Social and sharing
  achievement_shared: {
    achievement_type: string;
    platform: 'whatsapp' | 'facebook' | 'twitter' | 'instagram' | 'copy_link';
    exam_type?: ExamType;
  };

  referral_sent: {
    method: 'whatsapp' | 'sms' | 'email' | 'copy_link';
    exam_type_context?: ExamType;
  };
}

class AnalyticsService {
  private static instance: AnalyticsService;
  private isInitialized = false;

  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  // Initialize analytics with Nigerian market settings
  async initialize(userId?: string): Promise<void> {
    try {
      await analytics().setAnalyticsCollectionEnabled(true);

      // Set default properties for all events
      await analytics().setDefaultEventParameters({
        market: 'nigeria',
        app_version: '1.0.0',
        platform: 'react-native',
        currency: 'NGN'
      });

      if (userId) {
        await this.setUserId(userId);
      }

      this.isInitialized = true;
      console.log('Analytics service initialized successfully');
    } catch (error) {
      console.error('Analytics initialization failed:', error);
      await crashlytics().recordError(error as Error);
    }
  }

  // Set user ID and properties
  async setUserId(userId: string): Promise<void> {
    try {
      await analytics().setUserId(userId);
    } catch (error) {
      console.error('Failed to set user ID:', error);
    }
  }

  async setUserProperties(properties: {
    user_type?: 'student' | 'teacher' | 'parent';
    exam_types?: string;
    state?: string;
    preferred_language?: string;
    subscription_status?: 'free' | 'premium';
    study_level?: 'beginner' | 'intermediate' | 'advanced';
    target_university?: string;
    registration_date?: string;
  }): Promise<void> {
    try {
      await analytics().setUserProperties(properties);
    } catch (error) {
      console.error('Failed to set user properties:', error);
    }
  }

  // Track custom events
  async trackEvent<K extends keyof ExamAnalyticsEvents>(
    eventName: K,
    parameters: ExamAnalyticsEvents[K]
  ): Promise<void> {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      await analytics().logEvent(eventName, parameters as any);
    } catch (error) {
      console.error(`Failed to track event ${eventName}:`, error);
    }
  }

  // Predefined tracking methods for common events
  async trackExamStarted(
    examType: ExamType,
    subjects: SubjectType[],
    sessionType: 'practice' | 'mock_exam' | 'topic_focus' | 'weakness_training',
    plannedQuestions: number
  ): Promise<void> {
    await this.trackEvent('study_session_started', {
      exam_type: examType,
      subjects: subjects.join(','),
      session_type: sessionType,
      questions_planned: plannedQuestions
    });
  }

  async trackQuestionAnswered(
    examType: ExamType,
    subject: SubjectType,
    questionId: string,
    isCorrect: boolean,
    timeSpent: number,
    difficulty: 'easy' | 'medium' | 'hard',
    attemptNumber: number = 1
  ): Promise<void> {
    await this.trackEvent('question_answered', {
      exam_type: examType,
      subject,
      question_id: questionId,
      is_correct: isCorrect,
      time_spent: timeSpent,
      difficulty,
      attempt_number: attemptNumber
    });
  }

  async trackExamCompleted(
    examType: ExamType,
    subjects: SubjectType[],
    questionsAnswered: number,
    correctAnswers: number,
    timeSpent: number
  ): Promise<void> {
    const completionRate = (questionsAnswered / (questionsAnswered || 1)) * 100;

    await this.trackEvent('study_session_completed', {
      exam_type: examType,
      subjects: subjects.join(','),
      questions_answered: questionsAnswered,
      correct_answers: correctAnswers,
      time_spent: timeSpent,
      completion_rate: completionRate
    });

    // Also track standard Firebase events
    await analytics().logEvent('level_up', {
      level: correctAnswers,
      character: examType
    });

    if (correctAnswers / questionsAnswered >= 0.8) {
      await this.trackEvent('milestone_achieved', {
        milestone_type: 'score',
        milestone_value: '80_percent_score',
        exam_type: examType,
        achievement_date: new Date().toISOString()
      });
    }
  }

  async trackSubscriptionPurchase(
    plan: 'premium_monthly' | 'premium_yearly',
    price: number,
    paymentMethod: string,
    discount?: string
  ): Promise<void> {
    await this.trackEvent('subscription_purchased', {
      plan,
      price,
      currency: 'NGN',
      payment_method: paymentMethod,
      discount_applied: discount
    });

    // Track standard purchase event
    await analytics().logPurchase({
      value: price,
      currency: 'NGN',
      items: [{
        item_id: plan,
        item_name: `TunedU ${plan.replace('_', ' ')}`,
        item_category: 'subscription',
        price: price,
        quantity: 1
      }]
    });
  }

  async trackUniversityGoalSet(
    university: string,
    state: string,
    course: string,
    requiredExams: ExamType[],
    targetScores: Record<ExamType, number>
  ): Promise<void> {
    await this.trackEvent('university_goal_set', {
      university_name: university,
      state,
      course,
      required_exams: requiredExams.join(','),
      target_scores: JSON.stringify(targetScores)
    });
  }

  async trackWeaknessIdentified(
    examType: ExamType,
    subject: SubjectType,
    topic: string,
    score: number,
    sampleSize: number
  ): Promise<void> {
    await this.trackEvent('weakness_identified', {
      exam_type: examType,
      subject,
      topic,
      weakness_score: score,
      sample_size: sampleSize
    });
  }

  async trackLanguageChange(
    fromLanguage: 'en' | 'ha' | 'ig' | 'yo',
    toLanguage: 'en' | 'ha' | 'ig' | 'yo',
    trigger: 'settings' | 'onboarding' | 'content_request'
  ): Promise<void> {
    await this.trackEvent('language_changed', {
      from_language: fromLanguage,
      to_language: toLanguage,
      trigger
    });
  }

  async trackAdInteraction(
    adType: 'banner' | 'interstitial' | 'rewarded',
    action: 'viewed' | 'clicked' | 'dismissed' | 'reward_earned',
    placement: 'between_questions' | 'after_session' | 'hint_request'
  ): Promise<void> {
    await this.trackEvent('ad_interaction', {
      ad_type: adType,
      action,
      placement
    });

    // Track standard ad events
    if (action === 'viewed') {
      await analytics().logEvent('ad_impression', {
        ad_platform: 'admob',
        ad_source: adType,
        ad_format: placement
      });
    }
  }

  // Screen tracking
  async trackScreenView(
    screenName: string,
    screenClass?: string,
    examType?: ExamType,
    additionalParams?: Record<string, any>
  ): Promise<void> {
    try {
      await analytics().logScreenView({
        screen_name: screenName,
        screen_class: screenClass || screenName
      });

      // Track additional context
      if (examType || additionalParams) {
        await analytics().logEvent('screen_view_detailed', {
          screen_name: screenName,
          exam_type: examType,
          ...additionalParams
        });
      }
    } catch (error) {
      console.error('Failed to track screen view:', error);
    }
  }

  // Performance tracking
  async trackAppPerformance(
    metric: 'app_start_time' | 'question_load_time' | 'sync_time',
    value: number,
    additionalContext?: Record<string, any>
  ): Promise<void> {
    try {
      await analytics().logEvent('app_performance', {
        metric,
        value,
        ...additionalContext
      });
    } catch (error) {
      console.error('Failed to track performance metric:', error);
    }
  }

  // Error tracking
  async trackError(
    errorType: 'network' | 'database' | 'authentication' | 'payment' | 'unknown',
    errorMessage: string,
    context?: Record<string, any>
  ): Promise<void> {
    try {
      await analytics().logEvent('app_error', {
        error_type: errorType,
        error_message: errorMessage.substring(0, 100), // Limit message length
        ...context
      });

      // Also send to Crashlytics for detailed tracking
      await crashlytics().log(`${errorType}: ${errorMessage}`);
      if (context) {
        await crashlytics().setAttributes(context);
      }
    } catch (error) {
      console.error('Failed to track error:', error);
    }
  }

  // Engagement tracking
  async trackEngagementMetrics(
    sessionDuration: number,
    questionsAnswered: number,
    screensVisited: number,
    featuresUsed: string[]
  ): Promise<void> {
    try {
      await analytics().logEvent('session_engagement', {
        session_duration: sessionDuration,
        questions_answered: questionsAnswered,
        screens_visited: screensVisited,
        features_used: featuresUsed.join(','),
        engagement_score: this.calculateEngagementScore(
          sessionDuration,
          questionsAnswered,
          screensVisited
        )
      });
    } catch (error) {
      console.error('Failed to track engagement metrics:', error);
    }
  }

  // Helper methods
  private calculateEngagementScore(
    sessionDuration: number,
    questionsAnswered: number,
    screensVisited: number
  ): number {
    // Simple engagement score calculation
    const timeScore = Math.min(sessionDuration / 300, 10); // Max 10 for 5 minutes
    const questionScore = Math.min(questionsAnswered / 10, 10); // Max 10 for 10 questions
    const navigationScore = Math.min(screensVisited / 5, 10); // Max 10 for 5 screens

    return Math.round((timeScore + questionScore + navigationScore) / 3);
  }

  // Batch event tracking for offline sync
  async trackBatchEvents(events: Array<{
    name: keyof ExamAnalyticsEvents;
    parameters: any;
    timestamp?: Date;
  }>): Promise<void> {
    try {
      for (const event of events) {
        await this.trackEvent(event.name, event.parameters);
      }
    } catch (error) {
      console.error('Failed to track batch events:', error);
    }
  }

  // Convert to standard Firebase events when needed
  async logStandardEvent(
    eventName: string,
    parameters?: Record<string, any>
  ): Promise<void> {
    try {
      await analytics().logEvent(eventName, parameters);
    } catch (error) {
      console.error(`Failed to log standard event ${eventName}:`, error);
    }
  }
}

export default AnalyticsService.getInstance();