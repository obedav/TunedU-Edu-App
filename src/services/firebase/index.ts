// Firebase initialization and core services
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import analytics from '@react-native-firebase/analytics';
// import remoteConfig from '@react-native-firebase/remote-config';
import crashlytics from '@react-native-firebase/crashlytics';

// React Native Firebase automatically initializes from google-services.json
// No manual initialization required for React Native Firebase
console.log('Firebase services imported successfully');

// Configure Remote Config defaults for Nigerian exam system
const remoteConfigDefaults = {
  // JAMB Configuration
  jamb_enabled: true,
  jamb_questions_per_subject: 45,
  jamb_time_limit: 120, // minutes
  jamb_passing_score: 180,
  jamb_subjects_max: 4,
  jamb_registration_fee: 4700, // NGN
  jamb_cut_off_scores: JSON.stringify({
    medicine: 280,
    engineering: 250,
    law: 260,
    sciences: 200,
    arts: 180,
    social_sciences: 180
  }),

  // WAEC Configuration
  waec_enabled: true,
  waec_questions_per_subject: 50,
  waec_time_limit: 45, // minutes per subject
  waec_passing_grade: 'C6',
  waec_subjects_max: 9,
  waec_registration_fee: 16500, // NGN
  waec_required_subjects: JSON.stringify(['Mathematics', 'English Language']),

  // NECO Configuration
  neco_enabled: true,
  neco_questions_per_subject: 60,
  neco_time_limit: 60, // minutes per subject
  neco_passing_grade: 'Credit',
  neco_subjects_max: 9,
  neco_registration_fee: 14500, // NGN

  // App Configuration
  maintenance_mode: false,
  min_app_version: '1.0.0',
  force_update: false,
  premium_price: 2500, // NGN per month
  free_questions_limit: 100,
  ad_frequency: 3, // Show ad every 3 questions
  offline_sync_enabled: true,
  analytics_enabled: true,

  // Nigerian Market Specific
  supported_languages: JSON.stringify(['en', 'ha', 'ig', 'yo']),
  supported_states: JSON.stringify([
    'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa',
    'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti',
    'Enugu', 'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
    'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
    'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
  ]),

  // Content Management
  question_cache_duration: 86400000, // 24 hours in milliseconds
  batch_size_questions: 20,
  max_offline_questions: 1000,
  sync_interval: 3600000, // 1 hour in milliseconds
};

// Initialize Remote Config
export const initializeRemoteConfig = async () => {
  try {
    // await remoteConfig().setDefaults(remoteConfigDefaults);

    // Set config settings for Nigerian network conditions
    // await remoteConfig().setConfigSettings({
    //   minimumFetchIntervalMillis: 3600000, // 1 hour - optimized for data usage
    // });

    // Fetch and activate config
    // await remoteConfig().fetchAndActivate();
    console.log('Remote config temporarily disabled');
  } catch (error) {
    console.error('Remote config initialization failed:', error);
    crashlytics().recordError(error as Error);
  }
};

// Initialize Analytics with Nigerian market focus
export const initializeAnalytics = async () => {
  try {
    await analytics().setAnalyticsCollectionEnabled(true);

    // Set default parameters for all events
    await analytics().setDefaultEventParameters({
      market: 'nigeria',
      app_version: '1.0.0',
      platform: 'react-native'
    });

    console.log('Analytics initialized successfully');
  } catch (error) {
    console.error('Analytics initialization failed:', error);
  }
};

// Initialize Crashlytics
export const initializeCrashlytics = async () => {
  try {
    await crashlytics().setCrashlyticsCollectionEnabled(true);
    console.log('Crashlytics initialized successfully');
  } catch (error) {
    console.error('Crashlytics initialization failed:', error);
  }
};

// Main Firebase initialization function
export const initializeFirebase = async () => {
  try {
    await Promise.all([
      initializeRemoteConfig(),
      initializeAnalytics(),
      initializeCrashlytics()
    ]);

    console.log('Firebase services initialized successfully');
    return true;
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    return false;
  }
};

// Export Firebase services
export {
  auth,
  firestore,
  analytics,
  // remoteConfig,
  crashlytics
};

// Export types
export type { FirebaseAuthTypes };