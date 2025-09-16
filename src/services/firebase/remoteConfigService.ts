// Firebase Remote Config Service for TunedU Multi-Exam Platform
import remoteConfig from '@react-native-firebase/remote-config';
import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';
import { ExamType, SubjectType } from '../../types/exam';

// Remote Config Parameter Types
export interface RemoteConfigParams {
  // App-wide settings
  app_maintenance_mode: boolean;
  min_app_version: string;
  force_update: boolean;
  feature_flags: string; // JSON string of feature flags

  // JAMB Configuration
  jamb_enabled: boolean;
  jamb_questions_per_subject: number;
  jamb_time_limit: number; // minutes
  jamb_passing_score: number;
  jamb_subjects_max: number;
  jamb_registration_fee: number; // NGN
  jamb_cut_off_scores: string; // JSON string
  jamb_subjects_available: string; // JSON array
  jamb_mock_exam_enabled: boolean;
  jamb_practice_limit_free: number;

  // WAEC Configuration
  waec_enabled: boolean;
  waec_questions_per_subject: number;
  waec_time_limit: number; // minutes per subject
  waec_passing_grade: string;
  waec_subjects_max: number;
  waec_registration_fee: number; // NGN
  waec_required_subjects: string; // JSON array
  waec_subjects_available: string; // JSON array
  waec_mock_exam_enabled: boolean;
  waec_practice_limit_free: number;

  // NECO Configuration
  neco_enabled: boolean;
  neco_questions_per_subject: number;
  neco_time_limit: number; // minutes per subject
  neco_passing_grade: string;
  neco_subjects_max: number;
  neco_registration_fee: number; // NGN
  neco_subjects_available: string; // JSON array
  neco_mock_exam_enabled: boolean;
  neco_practice_limit_free: number;

  // Pricing and Subscription
  premium_price_monthly: number; // NGN
  premium_price_yearly: number; // NGN
  premium_discount_yearly: number; // percentage
  free_questions_limit_daily: number;
  free_questions_limit_total: number;
  premium_trial_days: number;

  // Content and Questions
  question_cache_duration: number; // milliseconds
  batch_size_questions: number;
  max_offline_questions_free: number;
  max_offline_questions_premium: number;
  content_update_frequency: number; // hours

  // Analytics and Ads
  analytics_enabled: boolean;
  ad_frequency_questions: number; // Show ad every N questions
  ad_frequency_sessions: number; // Show ad every N sessions
  rewarded_ad_hints_enabled: boolean;
  banner_ad_enabled: boolean;
  interstitial_ad_enabled: boolean;

  // Nigerian Market Specific
  supported_languages: string; // JSON array
  supported_states: string; // JSON array
  universities_data_url: string;
  exam_calendar_url: string;
  cutoff_scores_update_url: string;
  nigerian_time_zone: string;

  // User Experience
  onboarding_flow_version: string;
  tutorial_enabled: boolean;
  dark_mode_available: boolean;
  offline_mode_enabled: boolean;
  push_notifications_enabled: boolean;
  in_app_rating_threshold: number; // sessions before asking

  // Performance and Optimization
  image_compression_quality: number; // 0-100
  max_concurrent_downloads: number;
  retry_attempts: number;
  timeout_duration: number; // seconds
  sync_interval: number; // minutes

  // Social Features
  leaderboard_enabled: boolean;
  achievement_sharing_enabled: boolean;
  referral_program_enabled: boolean;
  study_groups_enabled: boolean;

  // Security and Privacy
  data_encryption_enabled: boolean;
  biometric_auth_enabled: boolean;
  session_timeout: number; // minutes
  max_concurrent_sessions: number;

  // Emergency Controls
  emergency_message: string;
  emergency_contact_number: string;
  support_whatsapp_number: string;
  feedback_email: string;
}

// Feature Flags Interface
export interface FeatureFlags {
  newDashboardUI: boolean;
  advancedAnalytics: boolean;
  multiLanguageQuestions: boolean;
  aiBasedRecommendations: boolean;
  socialLogin: boolean;
  voiceQuestions: boolean;
  collaborativeStudy: boolean;
  gameification: boolean;
  adaptiveLearning: boolean;
  parentalControls: boolean;
}

// University Cut-off Scores Interface
export interface UniversityCutoffScores {
  [universityName: string]: {
    [courseName: string]: {
      jamb: number;
      postUtme?: number;
      waecRequirements: string[];
      additionalRequirements?: string[];
    };
  };
}

class RemoteConfigService {
  private static instance: RemoteConfigService;
  private isInitialized = false;
  private configCache: Partial<RemoteConfigParams> = {};
  private lastFetchTime = 0;

  public static getInstance(): RemoteConfigService {
    if (!RemoteConfigService.instance) {
      RemoteConfigService.instance = new RemoteConfigService();
    }
    return RemoteConfigService.instance;
  }

  // Initialize Remote Config with defaults
  async initialize(): Promise<void> {
    try {
      // Set default values optimized for Nigerian network conditions
      const defaults: RemoteConfigParams = {
        // App-wide settings
        app_maintenance_mode: false,
        min_app_version: '1.0.0',
        force_update: false,
        feature_flags: JSON.stringify({
          newDashboardUI: false,
          advancedAnalytics: true,
          multiLanguageQuestions: false,
          aiBasedRecommendations: false,
          socialLogin: true,
          voiceQuestions: false,
          collaborativeStudy: false,
          gameification: true,
          adaptiveLearning: false,
          parentalControls: false
        }),

        // JAMB Configuration
        jamb_enabled: true,
        jamb_questions_per_subject: 45,
        jamb_time_limit: 120,
        jamb_passing_score: 180,
        jamb_subjects_max: 4,
        jamb_registration_fee: 4700,
        jamb_cut_off_scores: JSON.stringify({
          'University of Lagos': {
            Medicine: { jamb: 280, postUtme: 70 },
            Engineering: { jamb: 250, postUtme: 65 },
            Law: { jamb: 260, postUtme: 68 },
            Sciences: { jamb: 200, postUtme: 60 },
            Arts: { jamb: 180, postUtme: 55 }
          },
          'University of Ibadan': {
            Medicine: { jamb: 275, postUtme: 75 },
            Engineering: { jamb: 245, postUtme: 65 },
            Law: { jamb: 255, postUtme: 70 }
          }
        }),
        jamb_subjects_available: JSON.stringify([
          'Mathematics', 'English Language', 'Physics', 'Chemistry',
          'Biology', 'Economics', 'Government', 'Literature in English',
          'Geography', 'History'
        ]),
        jamb_mock_exam_enabled: true,
        jamb_practice_limit_free: 100,

        // WAEC Configuration
        waec_enabled: true,
        waec_questions_per_subject: 50,
        waec_time_limit: 45,
        waec_passing_grade: 'C6',
        waec_subjects_max: 9,
        waec_registration_fee: 16500,
        waec_required_subjects: JSON.stringify(['Mathematics', 'English Language']),
        waec_subjects_available: JSON.stringify([
          'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology',
          'Economics', 'Government', 'Literature in English', 'Geography',
          'History', 'Agricultural Science', 'Commerce', 'Accounting',
          'Further Mathematics', 'Computer Studies', 'Civic Education',
          'Technical Drawing', 'Food and Nutrition', 'Health Education',
          'Visual Arts', 'Music', 'French', 'Arabic', 'Hausa', 'Igbo', 'Yoruba'
        ]),
        waec_mock_exam_enabled: true,
        waec_practice_limit_free: 150,

        // NECO Configuration
        neco_enabled: true,
        neco_questions_per_subject: 60,
        neco_time_limit: 60,
        neco_passing_grade: 'Credit',
        neco_subjects_max: 9,
        neco_registration_fee: 14500,
        neco_subjects_available: JSON.stringify([
          'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology',
          'Economics', 'Government', 'Literature in English', 'Geography',
          'History', 'Agricultural Science', 'Commerce', 'Accounting',
          'Further Mathematics', 'Computer Studies', 'Civic Education',
          'Technical Drawing', 'Food and Nutrition', 'Health Education',
          'Visual Arts', 'Music', 'French', 'Arabic', 'Hausa', 'Igbo', 'Yoruba'
        ]),
        neco_mock_exam_enabled: true,
        neco_practice_limit_free: 150,

        // Pricing
        premium_price_monthly: 2500,
        premium_price_yearly: 25000,
        premium_discount_yearly: 15,
        free_questions_limit_daily: 50,
        free_questions_limit_total: 500,
        premium_trial_days: 7,

        // Content
        question_cache_duration: 86400000, // 24 hours
        batch_size_questions: 20,
        max_offline_questions_free: 100,
        max_offline_questions_premium: 1000,
        content_update_frequency: 24,

        // Analytics and Ads
        analytics_enabled: true,
        ad_frequency_questions: 5,
        ad_frequency_sessions: 2,
        rewarded_ad_hints_enabled: true,
        banner_ad_enabled: true,
        interstitial_ad_enabled: true,

        // Nigerian Market
        supported_languages: JSON.stringify(['en', 'ha', 'ig', 'yo']),
        supported_states: JSON.stringify([
          'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa',
          'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti',
          'Enugu', 'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
          'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
          'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
        ]),
        universities_data_url: 'https://api.tunedu.ng/universities',
        exam_calendar_url: 'https://api.tunedu.ng/exam-calendar',
        cutoff_scores_update_url: 'https://api.tunedu.ng/cutoff-scores',
        nigerian_time_zone: 'Africa/Lagos',

        // User Experience
        onboarding_flow_version: 'v2',
        tutorial_enabled: true,
        dark_mode_available: true,
        offline_mode_enabled: true,
        push_notifications_enabled: true,
        in_app_rating_threshold: 5,

        // Performance
        image_compression_quality: 80,
        max_concurrent_downloads: 3,
        retry_attempts: 3,
        timeout_duration: 30,
        sync_interval: 60,

        // Social Features
        leaderboard_enabled: false,
        achievement_sharing_enabled: true,
        referral_program_enabled: true,
        study_groups_enabled: false,

        // Security
        data_encryption_enabled: true,
        biometric_auth_enabled: true,
        session_timeout: 30,
        max_concurrent_sessions: 2,

        // Emergency
        emergency_message: '',
        emergency_contact_number: '+234-800-TUNEDU',
        support_whatsapp_number: '+234-813-555-0123',
        feedback_email: 'support@tunedu.ng'
      };

      await remoteConfig().setDefaults(defaults);

      // Configure settings for Nigerian network conditions
      await remoteConfig().setConfigSettings({
        minimumFetchIntervalMillis: 3600000, // 1 hour - conservative for data usage
      });

      // Initial fetch and activate
      await this.fetchAndActivate();

      this.isInitialized = true;
      console.log('Remote Config initialized successfully');

      // Track initialization
      await analytics().logEvent('remote_config_initialized', {
        initialization_time: Date.now()
      });

    } catch (error) {
      console.error('Remote Config initialization failed:', error);
      await crashlytics().recordError(error as Error);
      throw error;
    }
  }

  // Fetch and activate remote config
  async fetchAndActivate(): Promise<boolean> {
    try {
      const now = Date.now();

      // Respect minimum fetch interval to save data
      if (now - this.lastFetchTime < 3600000) { // 1 hour
        console.log('Remote config fetch skipped - too soon');
        return false;
      }

      const fetchedRemotely = await remoteConfig().fetchAndActivate();
      this.lastFetchTime = now;

      if (fetchedRemotely) {
        console.log('Remote config fetched from backend');
        this.clearCache(); // Clear cache to force refresh

        await analytics().logEvent('remote_config_updated', {
          fetch_time: now,
          source: 'remote'
        });
      } else {
        console.log('Remote config loaded from cache');
      }

      return fetchedRemotely;
    } catch (error) {
      console.error('Remote config fetch failed:', error);
      await crashlytics().recordError(error as Error);
      return false;
    }
  }

  // Get configuration value with caching
  async getValue<K extends keyof RemoteConfigParams>(
    key: K,
    forceRefresh = false
  ): Promise<RemoteConfigParams[K]> {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Return cached value if available and not forcing refresh
      if (!forceRefresh && this.configCache[key] !== undefined) {
        return this.configCache[key] as RemoteConfigParams[K];
      }

      const value = remoteConfig().getValue(key);
      let parsedValue: any;

      // Parse based on expected type
      switch (typeof value.getSource()) {
        case 'boolean':
          parsedValue = value.asBoolean();
          break;
        case 'number':
          parsedValue = value.asNumber();
          break;
        default:
          parsedValue = value.asString();

          // Try to parse JSON strings
          if (key.includes('_scores') || key.includes('_available') ||
              key.includes('_subjects') || key.includes('_flags') ||
              key.includes('supported_')) {
            try {
              parsedValue = JSON.parse(parsedValue);
            } catch (e) {
              // Keep as string if JSON parsing fails
            }
          }
          break;
      }

      // Cache the value
      this.configCache[key] = parsedValue;

      return parsedValue;
    } catch (error) {
      console.error(`Failed to get remote config value for ${key}:`, error);
      throw error;
    }
  }

  // Get exam-specific configuration
  async getExamConfig(examType: ExamType): Promise<{
    enabled: boolean;
    questionsPerSubject: number;
    timeLimit: number;
    passingScore: number | string;
    subjectsMax: number;
    registrationFee: number;
    subjectsAvailable: SubjectType[];
    mockExamEnabled: boolean;
    practiceLimitFree: number;
  }> {
    const prefix = examType.toLowerCase();

    const [
      enabled,
      questionsPerSubject,
      timeLimit,
      passingScore,
      subjectsMax,
      registrationFee,
      subjectsAvailable,
      mockExamEnabled,
      practiceLimitFree
    ] = await Promise.all([
      this.getValue(`${prefix}_enabled` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_questions_per_subject` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_time_limit` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_passing_score` as keyof RemoteConfigParams) ||
      this.getValue(`${prefix}_passing_grade` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_subjects_max` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_registration_fee` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_subjects_available` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_mock_exam_enabled` as keyof RemoteConfigParams),
      this.getValue(`${prefix}_practice_limit_free` as keyof RemoteConfigParams)
    ]);

    return {
      enabled: enabled as boolean,
      questionsPerSubject: questionsPerSubject as number,
      timeLimit: timeLimit as number,
      passingScore: passingScore as number | string,
      subjectsMax: subjectsMax as number,
      registrationFee: registrationFee as number,
      subjectsAvailable: subjectsAvailable as SubjectType[],
      mockExamEnabled: mockExamEnabled as boolean,
      practiceLimitFree: practiceLimitFree as number
    };
  }

  // Get feature flags
  async getFeatureFlags(): Promise<FeatureFlags> {
    const flagsString = await this.getValue('feature_flags');

    try {
      return JSON.parse(flagsString as string);
    } catch (error) {
      console.error('Failed to parse feature flags:', error);
      return {
        newDashboardUI: false,
        advancedAnalytics: true,
        multiLanguageQuestions: false,
        aiBasedRecommendations: false,
        socialLogin: true,
        voiceQuestions: false,
        collaborativeStudy: false,
        gameification: true,
        adaptiveLearning: false,
        parentalControls: false
      };
    }
  }

  // Check if feature is enabled
  async isFeatureEnabled(feature: keyof FeatureFlags): Promise<boolean> {
    const flags = await this.getFeatureFlags();
    return flags[feature] || false;
  }

  // Get university cut-off scores
  async getUniversityCutoffScores(): Promise<UniversityCutoffScores> {
    const scoresString = await this.getValue('jamb_cut_off_scores');

    try {
      return JSON.parse(scoresString as string);
    } catch (error) {
      console.error('Failed to parse cutoff scores:', error);
      return {};
    }
  }

  // Get supported languages
  async getSupportedLanguages(): Promise<string[]> {
    const languages = await this.getValue('supported_languages');
    return Array.isArray(languages) ? languages : ['en'];
  }

  // Get supported states
  async getSupportedStates(): Promise<string[]> {
    const states = await this.getValue('supported_states');
    return Array.isArray(states) ? states : [];
  }

  // Check if app is in maintenance mode
  async isMaintenanceModeEnabled(): Promise<boolean> {
    return await this.getValue('app_maintenance_mode');
  }

  // Check if force update is required
  async isForceUpdateRequired(currentVersion: string): Promise<boolean> {
    const [forceUpdate, minVersion] = await Promise.all([
      this.getValue('force_update'),
      this.getValue('min_app_version')
    ]);

    if (!forceUpdate) return false;

    return this.compareVersions(currentVersion, minVersion as string) < 0;
  }

  // Get pricing configuration
  async getPricingConfig(): Promise<{
    monthlyPrice: number;
    yearlyPrice: number;
    yearlyDiscount: number;
    freeQuestionsDaily: number;
    freeQuestionsTotal: number;
    trialDays: number;
  }> {
    const [
      monthlyPrice,
      yearlyPrice,
      yearlyDiscount,
      freeQuestionsDaily,
      freeQuestionsTotal,
      trialDays
    ] = await Promise.all([
      this.getValue('premium_price_monthly'),
      this.getValue('premium_price_yearly'),
      this.getValue('premium_discount_yearly'),
      this.getValue('free_questions_limit_daily'),
      this.getValue('free_questions_limit_total'),
      this.getValue('premium_trial_days')
    ]);

    return {
      monthlyPrice: monthlyPrice as number,
      yearlyPrice: yearlyPrice as number,
      yearlyDiscount: yearlyDiscount as number,
      freeQuestionsDaily: freeQuestionsDaily as number,
      freeQuestionsTotal: freeQuestionsTotal as number,
      trialDays: trialDays as number
    };
  }

  // Get ad configuration
  async getAdConfig(): Promise<{
    enabled: boolean;
    questionFrequency: number;
    sessionFrequency: number;
    rewardedHintsEnabled: boolean;
    bannerEnabled: boolean;
    interstitialEnabled: boolean;
  }> {
    const [
      questionFrequency,
      sessionFrequency,
      rewardedHintsEnabled,
      bannerEnabled,
      interstitialEnabled
    ] = await Promise.all([
      this.getValue('ad_frequency_questions'),
      this.getValue('ad_frequency_sessions'),
      this.getValue('rewarded_ad_hints_enabled'),
      this.getValue('banner_ad_enabled'),
      this.getValue('interstitial_ad_enabled')
    ]);

    return {
      enabled: bannerEnabled || interstitialEnabled,
      questionFrequency: questionFrequency as number,
      sessionFrequency: sessionFrequency as number,
      rewardedHintsEnabled: rewardedHintsEnabled as boolean,
      bannerEnabled: bannerEnabled as boolean,
      interstitialEnabled: interstitialEnabled as boolean
    };
  }

  // Clear cache
  private clearCache(): void {
    this.configCache = {};
  }

  // Compare version strings
  private compareVersions(version1: string, version2: string): number {
    const v1parts = version1.split('.').map(Number);
    const v2parts = version2.split('.').map(Number);
    const maxLength = Math.max(v1parts.length, v2parts.length);

    for (let i = 0; i < maxLength; i++) {
      const v1part = v1parts[i] || 0;
      const v2part = v2parts[i] || 0;

      if (v1part < v2part) return -1;
      if (v1part > v2part) return 1;
    }

    return 0;
  }

  // Set up real-time config updates
  onConfigUpdated(callback: () => void): () => void {
    // Unfortunately, React Native Firebase doesn't support real-time config updates
    // We'll implement a polling mechanism instead
    const interval = setInterval(async () => {
      const updated = await this.fetchAndActivate();
      if (updated) {
        callback();
      }
    }, 3600000); // Check every hour

    // Return cleanup function
    return () => clearInterval(interval);
  }

  // Get all values (for debugging)
  async getAllValues(): Promise<Record<string, any>> {
    const values: Record<string, any> = {};

    // This would need to be implemented based on known keys
    // For debugging purposes only

    return values;
  }
}

export default RemoteConfigService.getInstance();