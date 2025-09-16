import { SmartDownloadService } from './SmartDownloadService';
import { OfflineQuizService } from './OfflineQuizService';
import { OfflineSyncService } from './OfflineSyncService';
import { BandwidthOptimizationService } from './BandwidthOptimizationService';
import { NigerianInfrastructureService } from './NigerianInfrastructureService';
import {
  OfflinePackage,
  OfflineQuizSession,
  NetworkStatus,
  OfflineSettings,
  OfflineAnalytics,
  DownloadProgress,
  SyncResult
} from '../../types/offline';
import { ExamType, SubjectType } from '../../types/exam';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OfflineManagerStatus {
  isOnline: boolean;
  downloadedPackages: number;
  totalStorage: number;
  usedStorage: number;
  activeSessions: number;
  lastSyncTime: Date | null;
  pendingSyncItems: number;
}

export class OfflineManager {
  private static instance: OfflineManager;
  private downloadService: SmartDownloadService;
  private quizService: OfflineQuizService;
  private syncService: OfflineSyncService;
  private bandwidthService: BandwidthOptimizationService;
  private nigerianInfrastructureService: NigerianInfrastructureService;
  private settings: OfflineSettings;
  private networkStatus: NetworkStatus;
  private isInitialized = false;

  private constructor() {
    this.downloadService = SmartDownloadService.getInstance();
    this.quizService = OfflineQuizService.getInstance();
    this.syncService = OfflineSyncService.getInstance();
    this.bandwidthService = BandwidthOptimizationService.getInstance();
    this.nigerianInfrastructureService = NigerianInfrastructureService.getInstance();
    this.initializeDefaultSettings();
    this.initializeNetworkStatus();
  }

  static getInstance(): OfflineManager {
    if (!OfflineManager.instance) {
      OfflineManager.instance = new OfflineManager();
    }
    return OfflineManager.instance;
  }

  /**
   * Initialize offline functionality for multi-exam preparation
   */
  async initialize(
    primaryExam: ExamType,
    secondaryExams: ExamType[] = [],
    prioritySubjects: SubjectType[] = [],
    userSettings: Partial<OfflineSettings> = {}
  ): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load existing settings
      await this.loadSettings();

      // Apply user settings
      this.settings = { ...this.settings, ...userSettings };

      // Initialize download strategy
      await this.downloadService.initializeStrategy(
        primaryExam,
        secondaryExams,
        prioritySubjects,
        {
          userPrimaryExam: primaryExam,
          secondaryExams,
          prioritySubjects,
          bandwidth: 'medium',
          storageLimit: this.settings.maxStorageSize,
          autoDownload: this.settings.autoDownload,
          wifiOnlyDownload: this.settings.wifiOnlyDownload
        }
      );

      // Initialize sync service
      await this.syncService.initialize({
        autoSync: this.settings.syncFrequency !== 'manual',
        syncFrequency: this.settings.syncFrequency,
        wifiOnlySync: this.settings.wifiOnlyDownload,
        backgroundSync: this.settings.backgroundSync,
        conflictResolution: 'merge',
        batchSize: 50,
        retryAttempts: 3
      });

      // Initialize bandwidth optimization for multi-exam users
      await this.bandwidthService.initializeForMultiExamUser(
        primaryExam,
        secondaryExams,
        prioritySubjects
      );

      // Initialize Nigerian infrastructure optimization
      await this.nigerianInfrastructureService.initialize(
        [primaryExam, ...secondaryExams],
        primaryExam,
        {
          ram: 3000, // Default device specs - would be detected in real app
          storage: this.settings.maxStorageSize * 1024 * 1024,
          processorScore: 600,
          networkQuality: this.networkStatus.bandwidth === 'low' ? 'poor' :
                          this.networkStatus.bandwidth === 'medium' ? 'fair' : 'good'
        }
      );

      await this.saveSettings();
      this.isInitialized = true;

      // Start initial download if auto-download is enabled
      if (this.settings.autoDownload && this.canPerformNetworkOperations()) {
        this.initiateSmartDownload();
      }

    } catch (error) {
      console.error('Failed to initialize offline manager:', error);
      throw error;
    }
  }

  /**
   * Update network status and trigger appropriate actions
   */
  updateNetworkStatus(status: NetworkStatus): void {
    const wasOffline = !this.networkStatus.isConnected;
    this.networkStatus = status;

    // Notify all services of network change
    this.downloadService.updateNetworkStatus(status);
    this.syncService.updateNetworkStatus(status);

    // Handle coming back online
    if (wasOffline && status.isConnected) {
      this.handleBackOnline();
    }

    // Handle going offline
    if (!wasOffline && !status.isConnected) {
      this.handleGoingOffline();
    }
  }

  /**
   * Smart download with exam priorities and bandwidth optimization
   */
  async initiateSmartDownload(): Promise<void> {
    if (!this.canPerformNetworkOperations()) {
      throw new Error('Network conditions not suitable for download');
    }

    try {
      // Get current storage status
      const storageStatus = await this.getStorageStatus();

      if (storageStatus.usedStorage / storageStatus.totalStorage > 0.9) {
        await this.performCleanup();
      }

      // Generate smart packages based on user's exam preparation needs
      const packages = await this.generateSmartPackages();

      // Apply Nigerian-optimized compression
      const { compressedPackages, compressionStats } = await this.nigerianInfrastructureService.compressMultiExamContent(
        packages,
        this.networkStatus
      );

      // Optimize packages for current network conditions
      const optimizedPackages = await this.bandwidthService.optimizeDownloadStrategy(
        compressedPackages,
        this.networkStatus,
        {
          primaryExam: this.settings.priorityExam,
          urgentSubjects: [], // This would come from user's weak areas
          timeConstraints: true
        }
      );

      // Start progressive download
      await this.downloadService.downloadPackages(optimizedPackages);

      // Track data usage
      const totalDataUsage = optimizedPackages.reduce((sum, pkg) => sum + pkg.totalSize, 0);
      await this.nigerianInfrastructureService.trackDataUsage(
        this.settings.priorityExam,
        'download',
        totalDataUsage
      );

    } catch (error) {
      console.error('Smart download failed:', error);
      throw error;
    }
  }

  /**
   * Start offline quiz session with intelligent mode selection
   */
  async startOfflineQuiz(
    examType: ExamType,
    mode?: 'simulation' | 'practice' | 'review',
    customConfig?: Partial<any>
  ): Promise<OfflineQuizSession> {
    let config;

    // Auto-select appropriate mode based on exam type
    switch (examType) {
      case 'JAMB':
        config = mode === 'simulation' ?
          await this.quizService.createJambSimulation(['Mathematics', 'English Language', 'Physics', 'Chemistry']) :
          await this.quizService.createCustomPractice(examType, 'Mathematics', [], 'medium', 45);
        break;

      case 'WAEC':
        config = await this.quizService.createWaecPractice('Mathematics', mode === 'practice');
        break;

      case 'NECO':
        config = await this.quizService.createNecoPreparation('Mathematics');
        break;

      default:
        throw new Error(`Unsupported exam type: ${examType}`);
    }

    // Apply custom configuration if provided
    if (customConfig) {
      config = { ...config, ...customConfig };
    }

    return await this.quizService.startQuizSession(config);
  }

  /**
   * Sync all offline data with intelligent conflict resolution
   */
  async performSync(): Promise<SyncResult> {
    if (!this.networkStatus.isConnected) {
      throw new Error('Cannot sync while offline');
    }

    try {
      // Optimize sync operations for multi-exam users
      const syncOptimization = await this.bandwidthService.optimizeSyncOperations(
        {
          lastSyncTime: new Date(),
          examProgress: {},
          conflictResolution: [],
          pendingUploads: [],
          failedUploads: []
        },
        [this.settings.priorityExam, 'WAEC', 'NECO']
      );

      // Perform the actual sync
      const result = await this.syncService.syncAll();

      // Record bandwidth usage
      await this.bandwidthService.recordBandwidthUsage(
        'sync',
        result.dataUsage,
        result.syncTime
      );

      return result;

    } catch (error) {
      console.error('Sync failed:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive offline status
   */
  async getOfflineStatus(): Promise<OfflineManagerStatus> {
    const packages = await this.downloadService.getDownloadedPackages();
    const sessions = this.quizService.getActiveSessions();
    const storageStatus = await this.getStorageStatus();

    return {
      isOnline: this.networkStatus.isConnected,
      downloadedPackages: packages.length,
      totalStorage: storageStatus.totalStorage,
      usedStorage: storageStatus.usedStorage,
      activeSessions: sessions.length,
      lastSyncTime: null, // Would get from sync service
      pendingSyncItems: 0 // Would get from sync service
    };
  }

  /**
   * Get download progress for active downloads
   */
  getDownloadProgress(): DownloadProgress[] {
    return this.downloadService.getDownloadProgress();
  }

  /**
   * Get offline analytics
   */
  async getOfflineAnalytics(): Promise<OfflineAnalytics> {
    const bandwidthAnalytics = this.bandwidthService.getBandwidthAnalytics();
    const quizStats = await this.quizService.getQuizStatistics();

    return {
      totalOfflineTime: 0, // Track offline usage time
      offlineSessionsCount: quizStats.totalSessions,
      questionsAnsweredOffline: quizStats.totalQuestions,
      syncSuccessRate: 0.95, // Calculate from sync history
      averageSyncTime: 30, // Average in seconds
      dataUsage: bandwidthAnalytics.totalUsage,
      storageEfficiency: bandwidthAnalytics.efficiency,
      mostUsedPackages: [] // Track most frequently accessed packages
    };
  }

  /**
   * Manage storage with intelligent cleanup
   */
  async performCleanup(): Promise<{
    freedSpace: number;
    removedPackages: string[];
    errors: string[];
  }> {
    const packages = await this.downloadService.getDownloadedPackages();
    const storageThreshold = this.settings.cleanupThreshold / 100;
    const storageStatus = await this.getStorageStatus();

    let freedSpace = 0;
    const removedPackages: string[] = [];
    const errors: string[] = [];

    // Only cleanup if above threshold
    if (storageStatus.usedStorage / storageStatus.totalStorage > storageThreshold) {
      // Remove low priority packages first
      const lowPriorityPackages = packages
        .filter(pkg => pkg.priority === 'low')
        .sort((a, b) => a.downloadedAt.getTime() - b.downloadedAt.getTime()); // Oldest first

      for (const pkg of lowPriorityPackages) {
        try {
          await this.downloadService.deletePackage(pkg.id);
          freedSpace += pkg.totalSize;
          removedPackages.push(pkg.id);

          // Stop if we've freed enough space
          const newUsage = (storageStatus.usedStorage - freedSpace) / storageStatus.totalStorage;
          if (newUsage < storageThreshold * 0.8) break;

        } catch (error) {
          errors.push(`Failed to remove package ${pkg.id}: ${error}`);
        }
      }

      // Clean up old quiz sessions
      await this.quizService.cleanupOldSessions(30);
    }

    return { freedSpace, removedPackages, errors };
  }

  /**
   * Update offline settings
   */
  async updateSettings(newSettings: Partial<OfflineSettings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await this.saveSettings();

    // Reinitialize services if needed
    if (newSettings.priorityExam || newSettings.autoDownload || newSettings.syncFrequency) {
      // Update download strategy
      if (newSettings.priorityExam) {
        await this.downloadService.initializeStrategy(
          newSettings.priorityExam,
          [],
          [],
          {
            userPrimaryExam: newSettings.priorityExam,
            secondaryExams: [],
            prioritySubjects: [],
            autoDownload: this.settings.autoDownload,
            wifiOnlyDownload: this.settings.wifiOnlyDownload
          }
        );
      }

      // Update sync configuration
      await this.syncService.initialize({
        autoSync: this.settings.syncFrequency !== 'manual',
        syncFrequency: this.settings.syncFrequency,
        wifiOnlySync: this.settings.wifiOnlyDownload,
        backgroundSync: this.settings.backgroundSync,
        conflictResolution: 'merge',
        batchSize: 50,
        retryAttempts: 3
      });
    }
  }

  /**
   * Handle weak areas update for targeted downloads
   */
  async updateWeakAreas(weakAreas: string[]): Promise<void> {
    await this.downloadService.updateWeakAreas(weakAreas);
  }

  /**
   * Emergency offline mode - download essential content quickly
   */
  async activateEmergencyMode(examDate: Date): Promise<void> {
    const daysUntilExam = Math.ceil(
      (examDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    if (daysUntilExam <= 7) {
      // Download only critical content for exam in next 7 days
      const emergencySettings: Partial<OfflineSettings> = {
        autoDownload: true,
        wifiOnlyDownload: false, // Allow cellular for emergency
        maxStorageSize: this.settings.maxStorageSize * 0.5, // Use only half storage
        autoCleanup: true
      };

      await this.updateSettings(emergencySettings);
      await this.initiateSmartDownload();
    }
  }

  // Private helper methods

  private async handleBackOnline(): Promise<void> {
    console.log('Back online - initiating sync and downloads');

    // Sync pending data
    if (this.settings.syncFrequency !== 'manual') {
      try {
        await this.performSync();
      } catch (error) {
        console.error('Auto-sync failed:', error);
      }
    }

    // Resume downloads if auto-download is enabled
    if (this.settings.autoDownload) {
      try {
        await this.initiateSmartDownload();
      } catch (error) {
        console.error('Auto-download failed:', error);
      }
    }
  }

  private handleGoingOffline(): void {
    console.log('Going offline - preparing for offline mode');
    // Pause any active downloads
    // Save current state
    // Notify user of offline capabilities
  }

  private canPerformNetworkOperations(): boolean {
    if (!this.networkStatus.isConnected) return false;
    if (this.settings.wifiOnlyDownload && this.networkStatus.isExpensive) return false;
    return true;
  }

  private async generateSmartPackages(): Promise<OfflinePackage[]> {
    // This would integrate with content services to generate packages
    // For now, return empty array
    return [];
  }

  private async getStorageStatus(): Promise<{
    totalStorage: number;
    usedStorage: number;
    availableStorage: number;
  }> {
    // In a real implementation, this would check actual device storage
    const totalStorage = this.settings.maxStorageSize * 1024 * 1024; // Convert MB to bytes
    const packages = await this.downloadService.getDownloadedPackages();
    const usedStorage = packages.reduce((sum, pkg) => sum + pkg.totalSize, 0);

    return {
      totalStorage,
      usedStorage,
      availableStorage: totalStorage - usedStorage
    };
  }

  private initializeDefaultSettings(): void {
    this.settings = {
      autoDownload: true,
      wifiOnlyDownload: true,
      maxStorageSize: 2048, // 2GB
      autoCleanup: true,
      cleanupThreshold: 80, // 80%
      syncFrequency: 'hourly',
      backgroundSync: false,
      priorityExam: 'JAMB',
      downloadNotifications: true,
      lowStorageWarning: true
    };
  }

  private initializeNetworkStatus(): void {
    this.networkStatus = {
      isConnected: false,
      connectionType: 'unknown',
      isInternetReachable: false,
      bandwidth: 'medium',
      isExpensive: false
    };
  }

  private async loadSettings(): Promise<void> {
    try {
      const settingsJson = await AsyncStorage.getItem('offline_settings');
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
    } catch (error) {
      console.error('Failed to load offline settings:', error);
    }
  }

  private async saveSettings(): Promise<void> {
    try {
      await AsyncStorage.setItem('offline_settings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Failed to save offline settings:', error);
    }
  }
}