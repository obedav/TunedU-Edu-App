// Main ad services exports
export { AdMobService, adMobService } from './AdMobService';
export { AdFrequencyManager, adFrequencyManager } from './AdFrequencyManager';
export { RevenueOptimizationService, revenueOptimizationService } from './RevenueOptimizationService';
export { EducationalComplianceService, educationalComplianceService } from './EducationalComplianceService';
export { ExamAwareAdManager, examAwareAdManager } from './ExamAwareAdManager';

// Re-export types for convenience
export type {
  AdType,
  AdPlacement,
  AdCategory,
  AdContext,
  AdPlacementRule,
  ContextualAdRequest,
  AdMetrics,
  ExamSeasonConfig,
  AdFrequencyState,
  RewardedAdReward,
  AdComplianceFilter,
  AdRevenueSplit,
  AdAnalytics,
} from '../../types/ads';