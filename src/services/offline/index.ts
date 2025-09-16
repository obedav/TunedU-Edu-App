// Offline Services Export
export { SmartDownloadService } from './SmartDownloadService';
export { OfflineQuizService } from './OfflineQuizService';
export { OfflineSyncService } from './OfflineSyncService';
export { BandwidthOptimizationService } from './BandwidthOptimizationService';
export { NigerianInfrastructureService } from './NigerianInfrastructureService';
export { OfflineManager } from './OfflineManager';

// Types
export * from '../../types/offline';

// Redux
export {
  default as offlineSlice,
  initializeOffline,
  startSmartDownload,
  startOfflineQuiz,
  performSync,
  updateOfflineSettings,
  performCleanup,
  loadOfflineAnalytics,
  activateEmergencyMode,
  updateNetworkStatus,
  updateDownloadProgress,
  selectNetworkStatus,
  selectIsOnline,
  selectIsOfflineInitialized,
  selectDownloadedPackages,
  selectActiveSessions,
  selectOfflineSettings,
  selectOfflineCapabilities,
  selectStorageInfo
} from '../../store/slices/offlineSlice';

// Utility functions for offline functionality

/**
 * Check if device can run offline quizzes
 */
export const canRunOfflineQuiz = (examType: string, packages: any[]): boolean => {
  return packages.some(pkg => pkg.examType === examType && pkg.questions.length > 0);
};

/**
 * Calculate storage efficiency
 */
export const calculateStorageEfficiency = (packages: any[]): number => {
  if (packages.length === 0) return 0;

  const totalQuestions = packages.reduce((sum, pkg) => sum + pkg.questions.length, 0);
  const totalSize = packages.reduce((sum, pkg) => sum + pkg.totalSize, 0);

  return totalQuestions / (totalSize / (1024 * 1024)); // Questions per MB
};

/**
 * Get recommended download packages based on exam priorities
 */
export const getRecommendedPackages = (
  primaryExam: string,
  secondaryExams: string[],
  prioritySubjects: string[],
  availablePackages: any[]
): any[] => {
  return availablePackages
    .filter(pkg => {
      // Include primary exam packages
      if (pkg.examType === primaryExam) return true;

      // Include secondary exam packages for priority subjects
      if (secondaryExams.includes(pkg.examType) && prioritySubjects.includes(pkg.subject)) {
        return true;
      }

      return false;
    })
    .sort((a, b) => {
      // Sort by priority: primary exam first, then by priority level
      if (a.examType === primaryExam && b.examType !== primaryExam) return -1;
      if (b.examType === primaryExam && a.examType !== primaryExam) return 1;

      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
};

/**
 * Format bandwidth usage for display
 */
export const formatBandwidthUsage = (bytes: number): string => {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
};

/**
 * Get network quality description
 */
export const getNetworkQualityDescription = (bandwidth: string): string => {
  switch (bandwidth) {
    case 'high':
      return 'Excellent connection - All features available';
    case 'medium':
      return 'Good connection - Recommended for downloads';
    case 'low':
      return 'Slow connection - Use offline mode';
    default:
      return 'Unknown connection quality';
  }
};

/**
 * Estimate download time
 */
export const estimateDownloadTime = (
  totalSize: number,
  bandwidth: string,
  networkType: string
): number => {
  // Bandwidth estimates in bytes per second
  const bandwidthSpeeds = {
    high: 5 * 1024 * 1024, // 5 Mbps
    medium: 1 * 1024 * 1024, // 1 Mbps
    low: 256 * 1024 // 256 Kbps
  };

  // Network overhead factors
  const networkOverhead = {
    wifi: 1.1,
    cellular: 1.3,
    ethernet: 1.05,
    unknown: 1.2
  };

  const speed = bandwidthSpeeds[bandwidth] || bandwidthSpeeds.medium;
  const overhead = networkOverhead[networkType] || networkOverhead.unknown;

  return Math.ceil((totalSize * overhead) / speed);
};

/**
 * Check if download should be allowed based on current conditions
 */
export const shouldAllowDownload = (
  isConnected: boolean,
  isExpensive: boolean,
  wifiOnlyMode: boolean,
  lowBattery: boolean = false
): {
  allowed: boolean;
  reason?: string;
} => {
  if (!isConnected) {
    return { allowed: false, reason: 'No internet connection' };
  }

  if (wifiOnlyMode && isExpensive) {
    return { allowed: false, reason: 'WiFi-only mode enabled and using cellular data' };
  }

  if (lowBattery) {
    return { allowed: false, reason: 'Low battery - downloads disabled' };
  }

  return { allowed: true };
};

/**
 * Generate offline quiz recommendations
 */
export const generateQuizRecommendations = (
  examType: string,
  userProgress: any,
  availableContent: any[]
): {
  recommendedMode: string;
  suggestedDuration: number;
  focusAreas: string[];
  confidenceLevel: number;
} => {
  const weakSubjects = Object.entries(userProgress.subjects || {})
    .filter(([_, progress]: [string, any]) => progress.averageScore < 60)
    .map(([subject]) => subject);

  const strongSubjects = Object.entries(userProgress.subjects || {})
    .filter(([_, progress]: [string, any]) => progress.averageScore >= 80)
    .map(([subject]) => subject);

  // Determine recommended mode
  let recommendedMode = 'practice';
  if (strongSubjects.length >= 3) {
    recommendedMode = 'simulation';
  } else if (weakSubjects.length > 0) {
    recommendedMode = 'targeted_practice';
  }

  // Calculate confidence level
  const overallScore = Object.values(userProgress.subjects || {})
    .reduce((sum: number, progress: any) => sum + (progress.averageScore || 0), 0) /
    Object.keys(userProgress.subjects || {}).length;

  const confidenceLevel = Math.min(overallScore / 100, 1);

  return {
    recommendedMode,
    suggestedDuration: recommendedMode === 'simulation' ? 180 : 45, // minutes
    focusAreas: weakSubjects.slice(0, 3),
    confidenceLevel
  };
};

/**
 * Validate offline package integrity
 */
export const validatePackageIntegrity = (pkg: any): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields validation
  if (!pkg.id) errors.push('Package ID is missing');
  if (!pkg.examType) errors.push('Exam type is missing');
  if (!pkg.subject) errors.push('Subject is missing');
  if (!Array.isArray(pkg.questions)) errors.push('Questions array is missing or invalid');

  // Questions validation
  if (pkg.questions.length === 0) {
    warnings.push('Package contains no questions');
  } else {
    const invalidQuestions = pkg.questions.filter((q: any) =>
      !q.id || !q.questionText || !q.correctAnswer
    );

    if (invalidQuestions.length > 0) {
      errors.push(`${invalidQuestions.length} questions are missing required fields`);
    }
  }

  // Size validation
  if (pkg.totalSize <= 0) {
    warnings.push('Package size is not calculated');
  }

  // Date validation
  if (!pkg.downloadedAt || isNaN(new Date(pkg.downloadedAt).getTime())) {
    warnings.push('Invalid download date');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

// Default export for convenience
export default {
  OfflineManager,
  SmartDownloadService,
  OfflineQuizService,
  OfflineSyncService,
  BandwidthOptimizationService,
  NigerianInfrastructureService,
  canRunOfflineQuiz,
  calculateStorageEfficiency,
  getRecommendedPackages,
  formatBandwidthUsage,
  estimateDownloadTime,
  shouldAllowDownload,
  generateQuizRecommendations,
  validatePackageIntegrity
};