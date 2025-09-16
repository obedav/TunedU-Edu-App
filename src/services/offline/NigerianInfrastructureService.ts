import AsyncStorage from '@react-native-async-storage/async-storage';
import { BandwidthOptimizationService } from './BandwidthOptimizationService';
import { SmartDownloadService } from './SmartDownloadService';
import { OfflineManager } from './OfflineManager';
import {
  OfflinePackage,
  NetworkStatus,
  DownloadProgress,
  BandwidthOptimization
} from '../../types/offline';
import { ExamType, SubjectType } from '../../types/exam';

export interface NigerianInfrastructureMetrics {
  contentCompressionRatio: number;
  dataSavedFromCompression: number;
  progressiveDownloadEfficiency: number;
  networkAdaptationSuccess: number;
  offlineFirstUptime: number;
  lowEndDevicePerformance: number;
  batteryOptimizationGains: number;
  examSpecificCacheHitRate: Record<ExamType, number>;
}

export interface DataUsageBreakdown {
  examType: ExamType;
  totalUsage: number;
  downloadUsage: number;
  syncUsage: number;
  compressionSavings: number;
  period: 'daily' | 'weekly' | 'monthly';
  timestamp: Date;
}

export interface LowEndDeviceOptimization {
  memoryOptimization: boolean;
  cpuThrottling: boolean;
  reducedAnimations: boolean;
  lowQualityImages: boolean;
  minimalUI: boolean;
  backgroundTaskLimiting: boolean;
}

export interface BatteryOptimization {
  screenBrightness: 'auto' | 'low' | 'medium';
  backgroundSync: boolean;
  locationServices: boolean;
  pushNotifications: boolean;
  hapticFeedback: boolean;
  processorThrottling: boolean;
}

export interface ProgressiveDownloadConfig {
  primaryExam: ExamType;
  secondaryExams: ExamType[];
  prioritySubjects: SubjectType[];
  urgentTopics: string[];
  downloadStages: DownloadStage[];
}

export interface DownloadStage {
  stage: number;
  description: string;
  examTypes: ExamType[];
  subjects: SubjectType[];
  contentTypes: ('essential' | 'practice' | 'complete' | 'advanced')[];
  estimatedSize: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export class NigerianInfrastructureService {
  private static instance: NigerianInfrastructureService;
  private bandwidthService: BandwidthOptimizationService;
  private downloadService: SmartDownloadService;
  private offlineManager: OfflineManager;
  private metrics: NigerianInfrastructureMetrics;
  private dataUsageHistory: DataUsageBreakdown[] = [];
  private deviceOptimization: LowEndDeviceOptimization;
  private batteryOptimization: BatteryOptimization;

  private constructor() {
    this.bandwidthService = BandwidthOptimizationService.getInstance();
    this.downloadService = SmartDownloadService.getInstance();
    this.offlineManager = OfflineManager.getInstance();
    this.initializeMetrics();
    this.initializeDeviceOptimization();
    this.initializeBatteryOptimization();
  }

  static getInstance(): NigerianInfrastructureService {
    if (!NigerianInfrastructureService.instance) {
      NigerianInfrastructureService.instance = new NigerianInfrastructureService();
    }
    return NigerianInfrastructureService.instance;
  }

  /**
   * Initialize Nigerian infrastructure optimization
   */
  async initialize(
    userExams: ExamType[],
    primaryExam: ExamType,
    deviceSpecs: {
      ram: number;
      storage: number;
      processorScore: number;
      networkQuality: 'poor' | 'fair' | 'good' | 'excellent';
    }
  ): Promise<void> {
    // Configure progressive download based on user exams
    await this.configureProgressiveDownload({
      primaryExam,
      secondaryExams: userExams.filter(exam => exam !== primaryExam),
      prioritySubjects: this.getEssentialSubjects(primaryExam),
      urgentTopics: [], // Would come from user's weak areas
      downloadStages: this.generateDownloadStages(userExams, primaryExam)
    });

    // Optimize for device capabilities
    await this.optimizeForDevice(deviceSpecs);

    // Configure intelligent caching
    await this.configureIntelligentCaching(userExams);

    // Setup network-aware quality adjustment
    await this.setupNetworkAwareQuality(deviceSpecs.networkQuality);

    // Initialize data usage tracking
    await this.initializeDataUsageTracking();

    await this.saveConfiguration();
  }

  /**
   * Multi-exam content compression with Nigerian network optimization
   */
  async compressMultiExamContent(
    packages: OfflinePackage[],
    networkConditions: NetworkStatus
  ): Promise<{
    compressedPackages: OfflinePackage[];
    compressionStats: {
      originalSize: number;
      compressedSize: number;
      compressionRatio: number;
      timeSaved: number;
      examBreakdown: Record<ExamType, { original: number; compressed: number }>;
    };
  }> {
    const compressionStats = {
      originalSize: 0,
      compressedSize: 0,
      compressionRatio: 0,
      timeSaved: 0,
      examBreakdown: {} as Record<ExamType, { original: number; compressed: number }>
    };

    const compressedPackages: OfflinePackage[] = [];

    // Group packages by exam type for optimized compression
    const examGroups = this.groupPackagesByExam(packages);

    for (const [examType, examPackages] of Object.entries(examGroups)) {
      const exam = examType as ExamType;
      let examOriginalSize = 0;
      let examCompressedSize = 0;

      for (const pkg of examPackages) {
        const originalSize = this.calculatePackageSize(pkg);
        examOriginalSize += originalSize;

        // Apply Nigerian-optimized compression
        const compressed = await this.applyNigerianOptimizedCompression(
          pkg,
          networkConditions,
          exam
        );

        const compressedSize = this.calculatePackageSize(compressed);
        examCompressedSize += compressedSize;

        compressedPackages.push(compressed);
      }

      compressionStats.examBreakdown[exam] = {
        original: examOriginalSize,
        compressed: examCompressedSize
      };

      compressionStats.originalSize += examOriginalSize;
      compressionStats.compressedSize += examCompressedSize;
    }

    compressionStats.compressionRatio = compressionStats.compressedSize / compressionStats.originalSize;
    compressionStats.timeSaved = this.calculateTimeSaved(
      compressionStats.originalSize,
      compressionStats.compressedSize,
      networkConditions
    );

    // Update metrics
    this.metrics.contentCompressionRatio = compressionStats.compressionRatio;
    this.metrics.dataSavedFromCompression += (compressionStats.originalSize - compressionStats.compressedSize);

    return { compressedPackages, compressionStats };
  }

  /**
   * Progressive download system (JAMB first, then others)
   */
  async executeProgressiveDownload(
    config: ProgressiveDownloadConfig,
    networkStatus: NetworkStatus
  ): Promise<{
    downloadPlan: DownloadStage[];
    estimatedTotalTime: number;
    estimatedDataUsage: number;
    currentStage: number;
  }> {
    const downloadPlan = config.downloadStages.sort((a, b) => a.stage - b.stage);
    let estimatedTotalTime = 0;
    let estimatedDataUsage = 0;

    for (const stage of downloadPlan) {
      const stagePackages = await this.generateStagePackages(stage);
      const { compressedPackages } = await this.compressMultiExamContent(stagePackages, networkStatus);

      const stageTime = this.estimateDownloadTime(compressedPackages, networkStatus);
      const stageData = compressedPackages.reduce((sum, pkg) => sum + pkg.totalSize, 0);

      estimatedTotalTime += stageTime;
      estimatedDataUsage += stageData;
    }

    // Execute stage 1 (Primary exam critical content)
    const firstStage = downloadPlan[0];
    await this.executeDownloadStage(firstStage, networkStatus);

    // Update metrics
    this.metrics.progressiveDownloadEfficiency = this.calculateProgressiveEfficiency(downloadPlan);

    return {
      downloadPlan,
      estimatedTotalTime,
      estimatedDataUsage,
      currentStage: 1
    };
  }

  /**
   * Intelligent caching across exam types
   */
  async buildIntelligentCache(
    examTypes: ExamType[],
    usagePatterns: Record<ExamType, { frequency: number; recency: Date }>,
    availableStorage: number
  ): Promise<{
    cacheStrategy: {
      examPriorities: Array<{ exam: ExamType; priority: number; allocatedStorage: number }>;
      sharedContent: { size: number; subjects: SubjectType[] };
      redundancyElimination: { duplicatesRemoved: number; spaceSaved: number };
    };
    cacheHitPrediction: Record<ExamType, number>;
  }> {
    // Calculate exam priorities based on usage patterns and user preferences
    const examPriorities = examTypes.map(exam => ({
      exam,
      priority: this.calculateExamCachePriority(exam, usagePatterns[exam]),
      allocatedStorage: 0
    })).sort((a, b) => b.priority - a.priority);

    // Allocate storage based on priorities
    const totalPriority = examPriorities.reduce((sum, ep) => sum + ep.priority, 0);
    examPriorities.forEach(ep => {
      ep.allocatedStorage = (ep.priority / totalPriority) * availableStorage * 0.8; // 80% for exam-specific, 20% for shared
    });

    // Identify shared content across exams
    const sharedContent = await this.identifySharedContent(examTypes);

    // Eliminate redundancy
    const redundancyElimination = await this.eliminateRedundancy(examTypes);

    // Predict cache hit rates
    const cacheHitPrediction: Record<ExamType, number> = {};
    examTypes.forEach(exam => {
      cacheHitPrediction[exam] = this.predictCacheHitRate(exam, usagePatterns[exam]);
      this.metrics.examSpecificCacheHitRate[exam] = cacheHitPrediction[exam];
    });

    return {
      cacheStrategy: {
        examPriorities,
        sharedContent,
        redundancyElimination
      },
      cacheHitPrediction
    };
  }

  /**
   * Network-aware quality adjustment for Nigerian conditions
   */
  async adjustQualityForNetwork(
    networkStatus: NetworkStatus,
    contentType: 'questions' | 'explanations' | 'media' | 'simulations'
  ): Promise<{
    qualityLevel: 'high' | 'medium' | 'low' | 'minimal';
    adjustments: {
      imageCompression: number; // 0-100
      textCompression: boolean;
      mediaOptimization: boolean;
      animationReduction: boolean;
    };
    estimatedImprovment: {
      loadTimeReduction: number; // percentage
      dataSavings: number; // bytes
    };
  }> {
    let qualityLevel: 'high' | 'medium' | 'low' | 'minimal';
    let adjustments = {
      imageCompression: 0,
      textCompression: false,
      mediaOptimization: false,
      animationReduction: false
    };

    // Adjust based on Nigerian network conditions
    switch (networkStatus.bandwidth) {
      case 'high':
        qualityLevel = 'high';
        adjustments.imageCompression = 10;
        break;
      case 'medium':
        qualityLevel = 'medium';
        adjustments.imageCompression = 30;
        adjustments.textCompression = true;
        break;
      case 'low':
        qualityLevel = 'low';
        adjustments.imageCompression = 60;
        adjustments.textCompression = true;
        adjustments.mediaOptimization = true;
        adjustments.animationReduction = true;
        break;
    }

    // Additional adjustments for expensive cellular connections
    if (networkStatus.isExpensive) {
      qualityLevel = qualityLevel === 'high' ? 'medium' : 'low';
      adjustments.imageCompression = Math.max(adjustments.imageCompression, 50);
      adjustments.textCompression = true;
      adjustments.mediaOptimization = true;
    }

    const estimatedImprovment = this.calculateQualityAdjustmentImpact(adjustments, contentType);

    // Update metrics
    this.metrics.networkAdaptationSuccess = this.calculateNetworkAdaptationSuccess();

    return { qualityLevel, adjustments, estimatedImprovment };
  }

  /**
   * Data usage tracking with exam-specific breakdowns
   */
  async trackDataUsage(
    examType: ExamType,
    operation: 'download' | 'sync' | 'quiz' | 'content_view',
    dataSize: number
  ): Promise<void> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Find or create today's usage record for this exam
    let todayUsage = this.dataUsageHistory.find(
      usage => usage.examType === examType &&
               usage.period === 'daily' &&
               usage.timestamp.getTime() === today.getTime()
    );

    if (!todayUsage) {
      todayUsage = {
        examType,
        totalUsage: 0,
        downloadUsage: 0,
        syncUsage: 0,
        compressionSavings: 0,
        period: 'daily',
        timestamp: today
      };
      this.dataUsageHistory.push(todayUsage);
    }

    // Update usage based on operation type
    todayUsage.totalUsage += dataSize;

    switch (operation) {
      case 'download':
        todayUsage.downloadUsage += dataSize;
        break;
      case 'sync':
        todayUsage.syncUsage += dataSize;
        break;
    }

    // Calculate compression savings
    const compressionRatio = this.metrics.contentCompressionRatio || 0.7;
    const originalSize = dataSize / compressionRatio;
    todayUsage.compressionSavings += (originalSize - dataSize);

    // Clean up old usage data (keep last 90 days)
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 90);
    this.dataUsageHistory = this.dataUsageHistory.filter(
      usage => usage.timestamp >= cutoffDate
    );

    await this.saveDataUsageHistory();
  }

  /**
   * Get data usage analytics with exam breakdowns
   */
  getDataUsageAnalytics(): {
    totalUsage: number;
    examBreakdown: Record<ExamType, {
      totalUsage: number;
      downloadUsage: number;
      syncUsage: number;
      compressionSavings: number;
      percentage: number;
    }>;
    trendAnalysis: {
      dailyAverage: number;
      weeklyTrend: 'increasing' | 'decreasing' | 'stable';
      peakUsageDays: string[];
    };
    recommendations: string[];
  } {
    const totalUsage = this.dataUsageHistory.reduce((sum, usage) => sum + usage.totalUsage, 0);
    const examBreakdown: any = {};

    // Calculate per-exam breakdowns
    const examTypes = [...new Set(this.dataUsageHistory.map(usage => usage.examType))];

    examTypes.forEach(examType => {
      const examUsage = this.dataUsageHistory.filter(usage => usage.examType === examType);
      const examTotal = examUsage.reduce((sum, usage) => sum + usage.totalUsage, 0);

      examBreakdown[examType] = {
        totalUsage: examTotal,
        downloadUsage: examUsage.reduce((sum, usage) => sum + usage.downloadUsage, 0),
        syncUsage: examUsage.reduce((sum, usage) => sum + usage.syncUsage, 0),
        compressionSavings: examUsage.reduce((sum, usage) => sum + usage.compressionSavings, 0),
        percentage: totalUsage > 0 ? (examTotal / totalUsage) * 100 : 0
      };
    });

    // Trend analysis
    const last7Days = this.dataUsageHistory.filter(
      usage => usage.timestamp >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    const dailyAverage = last7Days.reduce((sum, usage) => sum + usage.totalUsage, 0) / 7;

    const trendAnalysis = {
      dailyAverage,
      weeklyTrend: this.calculateUsageTrend() as 'increasing' | 'decreasing' | 'stable',
      peakUsageDays: this.identifyPeakUsageDays()
    };

    // Generate recommendations
    const recommendations = this.generateDataUsageRecommendations(examBreakdown, trendAnalysis);

    return { totalUsage, examBreakdown, trendAnalysis, recommendations };
  }

  /**
   * Low-end device optimization
   */
  async optimizeForLowEndDevice(
    deviceSpecs: {
      ram: number;
      storage: number;
      processorScore: number;
    }
  ): Promise<LowEndDeviceOptimization> {
    const optimization: LowEndDeviceOptimization = {
      memoryOptimization: deviceSpecs.ram < 3000, // Less than 3GB RAM
      cpuThrottling: deviceSpecs.processorScore < 500,
      reducedAnimations: deviceSpecs.ram < 2000 || deviceSpecs.processorScore < 300,
      lowQualityImages: deviceSpecs.ram < 2000,
      minimalUI: deviceSpecs.ram < 1500,
      backgroundTaskLimiting: deviceSpecs.ram < 2000
    };

    // Apply optimizations
    if (optimization.memoryOptimization) {
      await this.enableMemoryOptimization();
    }

    if (optimization.cpuThrottling) {
      await this.enableCPUThrottling();
    }

    if (optimization.reducedAnimations) {
      await this.reduceAnimations();
    }

    // Update metrics
    this.metrics.lowEndDevicePerformance = this.calculateDevicePerformanceScore(optimization);

    this.deviceOptimization = optimization;
    await this.saveConfiguration();

    return optimization;
  }

  /**
   * Battery-conscious exam simulations
   */
  async optimizeForBattery(
    batteryLevel: number,
    examDuration: number // minutes
  ): Promise<BatteryOptimization> {
    const optimization: BatteryOptimization = {
      screenBrightness: batteryLevel < 30 ? 'low' : batteryLevel < 60 ? 'medium' : 'auto',
      backgroundSync: batteryLevel > 50,
      locationServices: false, // Disable for exams
      pushNotifications: batteryLevel > 30,
      hapticFeedback: batteryLevel > 40,
      processorThrottling: batteryLevel < 40 || examDuration > 180 // 3+ hour exams
    };

    // Apply battery optimizations
    await this.applyBatteryOptimizations(optimization);

    // Update metrics
    this.metrics.batteryOptimizationGains = this.calculateBatteryGains(optimization);

    this.batteryOptimization = optimization;
    await this.saveConfiguration();

    return optimization;
  }

  /**
   * Enhanced offline-first design with smart sync
   */
  async enhanceOfflineFirstDesign(): Promise<{
    offlineCapabilities: {
      fullFunctionality: boolean;
      examSimulations: ExamType[];
      contentAccess: number; // percentage
      syncStrategy: 'aggressive' | 'balanced' | 'conservative';
    };
    smartSyncConfig: {
      prioritySync: ExamType[];
      backgroundSync: boolean;
      conflictResolution: 'local_first' | 'server_first' | 'user_choice';
      batchSize: number;
    };
    uptimeMetrics: {
      offlineAvailability: number; // percentage
      syncSuccessRate: number;
      conflictRate: number;
    };
  }> {
    // Configure offline capabilities
    const offlineCapabilities = {
      fullFunctionality: true,
      examSimulations: ['JAMB', 'WAEC', 'NECO'] as ExamType[],
      contentAccess: 95, // 95% content available offline
      syncStrategy: this.determineSyncStrategy() as 'aggressive' | 'balanced' | 'conservative'
    };

    // Configure smart sync
    const smartSyncConfig = {
      prioritySync: this.getPriorityExamsForSync(),
      backgroundSync: this.batteryOptimization.backgroundSync,
      conflictResolution: 'local_first' as const, // Prefer local changes in offline-first
      batchSize: this.calculateOptimalSyncBatchSize()
    };

    // Calculate uptime metrics
    const uptimeMetrics = {
      offlineAvailability: this.metrics.offlineFirstUptime,
      syncSuccessRate: 0.95, // Would be calculated from actual sync history
      conflictRate: 0.02 // 2% conflict rate
    };

    // Update offline-first uptime
    this.metrics.offlineFirstUptime = Math.min(this.metrics.offlineFirstUptime + 5, 99.9);

    return { offlineCapabilities, smartSyncConfig, uptimeMetrics };
  }

  /**
   * Get comprehensive infrastructure metrics
   */
  getInfrastructureMetrics(): NigerianInfrastructureMetrics & {
    summary: {
      overallEfficiency: number;
      dataOptimizationScore: number;
      userExperienceScore: number;
      networkAdaptationScore: number;
    };
  } {
    const summary = {
      overallEfficiency: this.calculateOverallEfficiency(),
      dataOptimizationScore: this.calculateDataOptimizationScore(),
      userExperienceScore: this.calculateUserExperienceScore(),
      networkAdaptationScore: this.metrics.networkAdaptationSuccess
    };

    return { ...this.metrics, summary };
  }

  // Private helper methods

  private initializeMetrics(): void {
    this.metrics = {
      contentCompressionRatio: 0.7,
      dataSavedFromCompression: 0,
      progressiveDownloadEfficiency: 0,
      networkAdaptationSuccess: 0,
      offlineFirstUptime: 95.0,
      lowEndDevicePerformance: 80,
      batteryOptimizationGains: 0,
      examSpecificCacheHitRate: {
        JAMB: 0.85,
        WAEC: 0.80,
        NECO: 0.82
      }
    };
  }

  private initializeDeviceOptimization(): void {
    this.deviceOptimization = {
      memoryOptimization: false,
      cpuThrottling: false,
      reducedAnimations: false,
      lowQualityImages: false,
      minimalUI: false,
      backgroundTaskLimiting: false
    };
  }

  private initializeBatteryOptimization(): void {
    this.batteryOptimization = {
      screenBrightness: 'auto',
      backgroundSync: true,
      locationServices: false,
      pushNotifications: true,
      hapticFeedback: true,
      processorThrottling: false
    };
  }

  private getEssentialSubjects(examType: ExamType): SubjectType[] {
    const essentials: Record<ExamType, SubjectType[]> = {
      JAMB: ['Mathematics', 'English Language', 'Physics', 'Chemistry'],
      WAEC: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology'],
      NECO: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology']
    };
    return essentials[examType] || [];
  }

  private generateDownloadStages(userExams: ExamType[], primaryExam: ExamType): DownloadStage[] {
    const stages: DownloadStage[] = [
      {
        stage: 1,
        description: `${primaryExam} Critical Content`,
        examTypes: [primaryExam],
        subjects: this.getEssentialSubjects(primaryExam).slice(0, 2), // Math & English first
        contentTypes: ['essential'],
        estimatedSize: 50 * 1024 * 1024, // 50MB
        priority: 'critical'
      },
      {
        stage: 2,
        description: `${primaryExam} Complete Essential`,
        examTypes: [primaryExam],
        subjects: this.getEssentialSubjects(primaryExam),
        contentTypes: ['essential', 'practice'],
        estimatedSize: 150 * 1024 * 1024, // 150MB
        priority: 'high'
      }
    ];

    // Add secondary exams if any
    const secondaryExams = userExams.filter(exam => exam !== primaryExam);
    if (secondaryExams.length > 0) {
      stages.push({
        stage: 3,
        description: 'Secondary Exams Essential',
        examTypes: secondaryExams,
        subjects: ['Mathematics', 'English Language'],
        contentTypes: ['essential'],
        estimatedSize: 100 * 1024 * 1024, // 100MB
        priority: 'medium'
      });
    }

    return stages;
  }

  private async applyNigerianOptimizedCompression(
    pkg: OfflinePackage,
    networkConditions: NetworkStatus,
    examType: ExamType
  ): Promise<OfflinePackage> {
    // Apply exam-specific compression algorithms optimized for Nigerian conditions
    const compressionLevel = this.determineCompressionLevel(networkConditions, examType);

    // Simulate compression by reducing question data size
    const compressedQuestions = pkg.questions.map(question => ({
      ...question,
      explanation: compressionLevel === 'high' ?
        question.explanation?.substring(0, 200) + '...' :
        question.explanation,
      // Remove some optional fields for high compression
      ...(compressionLevel === 'high' && {
        tags: question.tags?.slice(0, 3) || [],
        adaptations: {}
      })
    }));

    return {
      ...pkg,
      questions: compressedQuestions,
      totalSize: Math.floor(pkg.totalSize * this.getCompressionRatio(compressionLevel))
    };
  }

  private determineCompressionLevel(
    networkConditions: NetworkStatus,
    examType: ExamType
  ): 'low' | 'medium' | 'high' {
    if (networkConditions.bandwidth === 'low' || networkConditions.isExpensive) {
      return 'high';
    }
    if (networkConditions.bandwidth === 'medium') {
      return 'medium';
    }
    return 'low';
  }

  private getCompressionRatio(level: 'low' | 'medium' | 'high'): number {
    const ratios = { low: 0.8, medium: 0.6, high: 0.4 };
    return ratios[level];
  }

  private groupPackagesByExam(packages: OfflinePackage[]): Record<string, OfflinePackage[]> {
    return packages.reduce((groups, pkg) => {
      const exam = pkg.examType;
      if (!groups[exam]) groups[exam] = [];
      groups[exam].push(pkg);
      return groups;
    }, {} as Record<string, OfflinePackage[]>);
  }

  private calculatePackageSize(pkg: OfflinePackage): number {
    return pkg.questions.length * 2048; // 2KB per question average
  }

  private calculateTimeSaved(originalSize: number, compressedSize: number, network: NetworkStatus): number {
    const bandwidthSpeeds = { low: 128 * 1024, medium: 512 * 1024, high: 2 * 1024 * 1024 }; // bytes/sec
    const speed = bandwidthSpeeds[network.bandwidth];
    return (originalSize - compressedSize) / speed; // seconds saved
  }

  private calculateProgressiveEfficiency(stages: DownloadStage[]): number {
    const criticalStages = stages.filter(s => s.priority === 'critical' || s.priority === 'high');
    return (criticalStages.length / stages.length) * 100;
  }

  private async generateStagePackages(stage: DownloadStage): Promise<OfflinePackage[]> {
    // Mock implementation - would generate actual packages
    return [];
  }

  private async executeDownloadStage(stage: DownloadStage, network: NetworkStatus): Promise<void> {
    // Mock implementation - would execute actual download
    console.log(`Executing download stage ${stage.stage}: ${stage.description}`);
  }

  private estimateDownloadTime(packages: OfflinePackage[], network: NetworkStatus): number {
    const totalSize = packages.reduce((sum, pkg) => sum + pkg.totalSize, 0);
    const speeds = { low: 128 * 1024, medium: 512 * 1024, high: 2 * 1024 * 1024 };
    return totalSize / speeds[network.bandwidth];
  }

  private calculateExamCachePriority(exam: ExamType, usage?: { frequency: number; recency: Date }): number {
    let priority = 50; // Base priority

    if (usage) {
      priority += usage.frequency * 10; // Usage frequency bonus
      const daysSinceLastUse = Math.floor((Date.now() - usage.recency.getTime()) / (1000 * 60 * 60 * 24));
      priority += Math.max(0, 20 - daysSinceLastUse); // Recency bonus
    }

    // Exam-specific priorities
    if (exam === 'JAMB') priority += 20; // JAMB is usually primary
    if (exam === 'WAEC') priority += 15;
    if (exam === 'NECO') priority += 10;

    return priority;
  }

  private async identifySharedContent(examTypes: ExamType[]): Promise<{ size: number; subjects: SubjectType[] }> {
    const sharedSubjects = ['Mathematics', 'English Language', 'Physics', 'Chemistry'];
    const estimatedSize = sharedSubjects.length * 20 * 1024 * 1024; // 20MB per shared subject
    return { size: estimatedSize, subjects: sharedSubjects };
  }

  private async eliminateRedundancy(examTypes: ExamType[]): Promise<{ duplicatesRemoved: number; spaceSaved: number }> {
    // Mock calculation - would analyze actual content overlap
    const duplicatesRemoved = examTypes.length * 500; // 500 duplicate questions per exam
    const spaceSaved = duplicatesRemoved * 2048; // 2KB per question
    return { duplicatesRemoved, spaceSaved };
  }

  private predictCacheHitRate(exam: ExamType, usage?: { frequency: number; recency: Date }): number {
    let hitRate = 0.7; // Base 70% hit rate

    if (usage) {
      hitRate += Math.min(usage.frequency * 0.05, 0.2); // Up to 20% bonus for frequency
      const daysSinceLastUse = Math.floor((Date.now() - usage.recency.getTime()) / (1000 * 60 * 60 * 24));
      hitRate += Math.max(0, (30 - daysSinceLastUse) * 0.005); // Recency bonus
    }

    return Math.min(hitRate, 0.95); // Cap at 95%
  }

  private calculateQualityAdjustmentImpact(
    adjustments: any,
    contentType: string
  ): { loadTimeReduction: number; dataSavings: number } {
    let loadTimeReduction = 0;
    let dataSavings = 0;

    if (adjustments.imageCompression > 0) {
      loadTimeReduction += adjustments.imageCompression * 0.5; // 0.5% per compression point
      dataSavings += adjustments.imageCompression * 1024; // 1KB savings per compression point
    }

    if (adjustments.textCompression) {
      loadTimeReduction += 10;
      dataSavings += 5 * 1024; // 5KB savings
    }

    return { loadTimeReduction, dataSavings };
  }

  private calculateNetworkAdaptationSuccess(): number {
    // Mock calculation - would be based on actual adaptation metrics
    return Math.min(this.metrics.networkAdaptationSuccess + 2, 95);
  }

  private calculateUsageTrend(): string {
    if (this.dataUsageHistory.length < 7) return 'stable';

    const recent = this.dataUsageHistory.slice(-7);
    const older = this.dataUsageHistory.slice(-14, -7);

    const recentAvg = recent.reduce((sum, u) => sum + u.totalUsage, 0) / recent.length;
    const olderAvg = older.reduce((sum, u) => sum + u.totalUsage, 0) / older.length;

    const change = (recentAvg - olderAvg) / olderAvg;

    if (change > 0.1) return 'increasing';
    if (change < -0.1) return 'decreasing';
    return 'stable';
  }

  private identifyPeakUsageDays(): string[] {
    const usageByDay: Record<string, number> = {};

    this.dataUsageHistory.forEach(usage => {
      const day = usage.timestamp.toLocaleDateString();
      usageByDay[day] = (usageByDay[day] || 0) + usage.totalUsage;
    });

    const avgUsage = Object.values(usageByDay).reduce((sum, usage) => sum + usage, 0) / Object.keys(usageByDay).length;

    return Object.entries(usageByDay)
      .filter(([_, usage]) => usage > avgUsage * 1.5)
      .map(([day]) => day);
  }

  private generateDataUsageRecommendations(examBreakdown: any, trendAnalysis: any): string[] {
    const recommendations: string[] = [];

    if (trendAnalysis.dailyAverage > 100 * 1024 * 1024) { // > 100MB daily
      recommendations.push('Consider downloading content during off-peak hours to reduce data costs');
    }

    if (trendAnalysis.weeklyTrend === 'increasing') {
      recommendations.push('Enable higher compression levels to manage increasing data usage');
    }

    const highestUsageExam = Object.entries(examBreakdown)
      .sort(([,a], [,b]) => (b as any).totalUsage - (a as any).totalUsage)[0];

    if (highestUsageExam) {
      recommendations.push(`${highestUsageExam[0]} accounts for most data usage - consider prioritizing offline content for this exam`);
    }

    return recommendations;
  }

  private async enableMemoryOptimization(): Promise<void> {
    // Mock implementation - would apply actual memory optimizations
    console.log('Enabling memory optimization for low-end device');
  }

  private async enableCPUThrottling(): Promise<void> {
    // Mock implementation - would apply CPU throttling
    console.log('Enabling CPU throttling for low-end device');
  }

  private async reduceAnimations(): Promise<void> {
    // Mock implementation - would reduce animations
    console.log('Reducing animations for low-end device');
  }

  private calculateDevicePerformanceScore(optimization: LowEndDeviceOptimization): number {
    let score = 100;
    if (optimization.memoryOptimization) score -= 10;
    if (optimization.cpuThrottling) score -= 15;
    if (optimization.reducedAnimations) score -= 5;
    if (optimization.lowQualityImages) score -= 5;
    if (optimization.minimalUI) score -= 10;
    if (optimization.backgroundTaskLimiting) score -= 5;
    return Math.max(score, 50); // Minimum 50% performance
  }

  private async applyBatteryOptimizations(optimization: BatteryOptimization): Promise<void> {
    // Mock implementation - would apply actual battery optimizations
    console.log('Applying battery optimizations:', optimization);
  }

  private calculateBatteryGains(optimization: BatteryOptimization): number {
    let gains = 0;
    if (optimization.screenBrightness === 'low') gains += 15;
    if (!optimization.backgroundSync) gains += 10;
    if (!optimization.locationServices) gains += 5;
    if (!optimization.pushNotifications) gains += 5;
    if (!optimization.hapticFeedback) gains += 3;
    if (optimization.processorThrottling) gains += 12;
    return gains; // Percentage battery life extension
  }

  private determineSyncStrategy(): string {
    // Determine based on device capabilities and network conditions
    if (this.deviceOptimization.memoryOptimization) return 'conservative';
    if (this.batteryOptimization.backgroundSync) return 'aggressive';
    return 'balanced';
  }

  private getPriorityExamsForSync(): ExamType[] {
    // Return exams that should be synced first
    return ['JAMB', 'WAEC', 'NECO'];
  }

  private calculateOptimalSyncBatchSize(): number {
    if (this.deviceOptimization.memoryOptimization) return 20;
    if (this.deviceOptimization.cpuThrottling) return 30;
    return 50;
  }

  private calculateOverallEfficiency(): number {
    const metrics = [
      this.metrics.contentCompressionRatio * 100,
      this.metrics.progressiveDownloadEfficiency,
      this.metrics.networkAdaptationSuccess,
      this.metrics.offlineFirstUptime,
      this.metrics.lowEndDevicePerformance
    ];
    return metrics.reduce((sum, metric) => sum + metric, 0) / metrics.length;
  }

  private calculateDataOptimizationScore(): number {
    return (this.metrics.contentCompressionRatio * 50) +
           (this.metrics.dataSavedFromCompression > 0 ? 30 : 0) +
           (this.metrics.progressiveDownloadEfficiency * 0.2);
  }

  private calculateUserExperienceScore(): number {
    const cacheHitAvg = Object.values(this.metrics.examSpecificCacheHitRate)
      .reduce((sum, rate) => sum + rate, 0) / Object.keys(this.metrics.examSpecificCacheHitRate).length;

    return (cacheHitAvg * 40) + (this.metrics.offlineFirstUptime * 0.4) + (this.metrics.lowEndDevicePerformance * 0.2);
  }

  private async configureProgressiveDownload(config: ProgressiveDownloadConfig): Promise<void> {
    await AsyncStorage.setItem('progressive_download_config', JSON.stringify(config));
  }

  private async optimizeForDevice(deviceSpecs: any): Promise<void> {
    await this.optimizeForLowEndDevice(deviceSpecs);
  }

  private async configureIntelligentCaching(examTypes: ExamType[]): Promise<void> {
    const usagePatterns: Record<ExamType, { frequency: number; recency: Date }> = {};
    examTypes.forEach(exam => {
      usagePatterns[exam] = { frequency: 5, recency: new Date() };
    });

    await this.buildIntelligentCache(examTypes, usagePatterns, 2048 * 1024 * 1024); // 2GB
  }

  private async setupNetworkAwareQuality(networkQuality: string): Promise<void> {
    const networkStatus: NetworkStatus = {
      isConnected: true,
      connectionType: 'cellular',
      isInternetReachable: true,
      bandwidth: networkQuality === 'poor' ? 'low' : networkQuality === 'fair' ? 'medium' : 'high',
      isExpensive: true
    };

    await this.adjustQualityForNetwork(networkStatus, 'questions');
  }

  private async initializeDataUsageTracking(): Promise<void> {
    const stored = await AsyncStorage.getItem('data_usage_history');
    if (stored) {
      this.dataUsageHistory = JSON.parse(stored);
    }
  }

  private async saveConfiguration(): Promise<void> {
    await AsyncStorage.setItem('nigerian_infrastructure_metrics', JSON.stringify(this.metrics));
    await AsyncStorage.setItem('device_optimization', JSON.stringify(this.deviceOptimization));
    await AsyncStorage.setItem('battery_optimization', JSON.stringify(this.batteryOptimization));
  }

  private async saveDataUsageHistory(): Promise<void> {
    await AsyncStorage.setItem('data_usage_history', JSON.stringify(this.dataUsageHistory));
  }
}

export const nigerianInfrastructureService = NigerianInfrastructureService.getInstance();