import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SyncData,
  ExamSyncData,
  SubjectSyncData,
  TopicSyncData,
  ConflictResolution,
  SyncItem,
  NetworkStatus,
  BandwidthOptimization,
  OfflineQuizSession
} from '../../types/offline';
import { ExamType, SubjectType } from '../../types/exam';

export interface SyncConfig {
  autoSync: boolean;
  syncFrequency: 'immediate' | 'hourly' | 'daily' | 'manual';
  wifiOnlySync: boolean;
  backgroundSync: boolean;
  conflictResolution: 'manual' | 'server_wins' | 'local_wins' | 'merge';
  batchSize: number;
  retryAttempts: number;
}

export interface SyncResult {
  success: boolean;
  uploadedItems: number;
  downloadedItems: number;
  conflicts: ConflictResolution[];
  errors: string[];
  syncTime: number;
  dataUsage: number;
}

export class OfflineSyncService {
  private static instance: OfflineSyncService;
  private syncConfig: SyncConfig;
  private syncInProgress = false;
  private lastSyncTime: Date | null = null;
  private networkStatus: NetworkStatus;
  private bandwidthOptimization: BandwidthOptimization;
  private syncQueue: SyncItem[] = [];
  private conflictQueue: ConflictResolution[] = [];

  private constructor() {
    this.initializeDefaultConfig();
    this.initializeBandwidthOptimization();
    this.initializeNetworkStatus();
    this.loadSyncData();
  }

  static getInstance(): OfflineSyncService {
    if (!OfflineSyncService.instance) {
      OfflineSyncService.instance = new OfflineSyncService();
    }
    return OfflineSyncService.instance;
  }

  /**
   * Initialize sync service with configuration
   */
  async initialize(config: Partial<SyncConfig>): Promise<void> {
    this.syncConfig = { ...this.syncConfig, ...config };
    await this.saveSyncConfig();

    if (this.syncConfig.autoSync) {
      this.startAutoSync();
    }
  }

  /**
   * Update network status and trigger sync if needed
   */
  updateNetworkStatus(status: NetworkStatus): void {
    const wasOffline = !this.networkStatus.isConnected;
    this.networkStatus = status;

    // Trigger sync when coming back online
    if (wasOffline && status.isConnected && this.syncConfig.autoSync) {
      this.syncAll();
    }

    // Adjust bandwidth optimization
    this.adjustBandwidthOptimization(status);
  }

  /**
   * Queue item for sync
   */
  async queueForSync(item: Omit<SyncItem, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const syncItem: SyncItem = {
      id: this.generateSyncItemId(),
      timestamp: new Date(),
      retryCount: 0,
      ...item
    };

    this.syncQueue.push(syncItem);
    await this.saveSyncQueue();

    // Trigger immediate sync for high priority items if auto-sync is enabled
    if (item.priority === 'high' && this.syncConfig.autoSync && this.canSync()) {
      this.syncAll();
    }
  }

  /**
   * Sync all pending data
   */
  async syncAll(): Promise<SyncResult> {
    if (this.syncInProgress || !this.canSync()) {
      return this.getFailedSyncResult('Sync already in progress or network not available');
    }

    this.syncInProgress = true;
    const startTime = Date.now();
    let dataUsage = 0;

    try {
      const result: SyncResult = {
        success: true,
        uploadedItems: 0,
        downloadedItems: 0,
        conflicts: [],
        errors: [],
        syncTime: 0,
        dataUsage: 0
      };

      // Sync progress data for each exam type
      for (const examType of ['JAMB', 'WAEC', 'NECO'] as ExamType[]) {
        const examResult = await this.syncExamData(examType);
        result.uploadedItems += examResult.uploadedItems;
        result.downloadedItems += examResult.downloadedItems;
        result.conflicts.push(...examResult.conflicts);
        result.errors.push(...examResult.errors);
        dataUsage += examResult.dataUsage;
      }

      // Sync quiz sessions
      const sessionResult = await this.syncQuizSessions();
      result.uploadedItems += sessionResult.uploadedItems;
      result.downloadedItems += sessionResult.downloadedItems;
      result.conflicts.push(...sessionResult.conflicts);
      result.errors.push(...sessionResult.errors);
      dataUsage += sessionResult.dataUsage;

      // Sync settings and preferences
      const settingsResult = await this.syncSettings();
      result.uploadedItems += settingsResult.uploadedItems;
      result.downloadedItems += settingsResult.downloadedItems;
      result.conflicts.push(...settingsResult.conflicts);
      result.errors.push(...settingsResult.errors);
      dataUsage += settingsResult.dataUsage;

      // Process sync queue
      const queueResult = await this.processSyncQueue();
      result.uploadedItems += queueResult.uploadedItems;
      result.errors.push(...queueResult.errors);
      dataUsage += queueResult.dataUsage;

      result.syncTime = Date.now() - startTime;
      result.dataUsage = dataUsage;
      result.success = result.errors.length === 0;

      this.lastSyncTime = new Date();
      await this.saveSyncResult(result);

      return result;

    } catch (error) {
      return this.getFailedSyncResult(error instanceof Error ? error.message : 'Unknown sync error');
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Sync exam-specific data
   */
  private async syncExamData(examType: ExamType): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      uploadedItems: 0,
      downloadedItems: 0,
      conflicts: [],
      errors: [],
      syncTime: 0,
      dataUsage: 0
    };

    try {
      // Get local exam data
      const localData = await this.getLocalExamData(examType);

      // Get server data
      const serverData = await this.getServerExamData(examType);

      // Compare and resolve conflicts
      const comparison = this.compareExamData(localData, serverData);

      if (comparison.hasConflicts) {
        const resolution = await this.resolveExamDataConflicts(
          examType,
          comparison.conflicts,
          localData,
          serverData
        );

        result.conflicts.push(...resolution.conflicts);

        // Apply resolved data
        if (resolution.resolvedData) {
          await this.saveLocalExamData(examType, resolution.resolvedData);
          await this.uploadExamData(examType, resolution.resolvedData);
          result.uploadedItems++;
        }
      } else {
        // No conflicts, determine what needs to be synced
        if (comparison.localNewer) {
          await this.uploadExamData(examType, localData);
          result.uploadedItems++;
        } else if (comparison.serverNewer) {
          await this.saveLocalExamData(examType, serverData);
          result.downloadedItems++;
        }
      }

      result.dataUsage = this.estimateDataUsage(localData) + this.estimateDataUsage(serverData);

    } catch (error) {
      result.errors.push(`Failed to sync ${examType} data: ${error}`);
      result.success = false;
    }

    return result;
  }

  /**
   * Sync quiz sessions
   */
  private async syncQuizSessions(): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      uploadedItems: 0,
      downloadedItems: 0,
      conflicts: [],
      errors: [],
      syncTime: 0,
      dataUsage: 0
    };

    try {
      // Get unsynced local sessions
      const unsyncedSessions = await this.getUnsyncedSessions();

      for (const session of unsyncedSessions) {
        try {
          await this.uploadQuizSession(session);
          await this.markSessionAsSynced(session.id);
          result.uploadedItems++;
          result.dataUsage += this.estimateSessionDataUsage(session);
        } catch (error) {
          result.errors.push(`Failed to sync session ${session.id}: ${error}`);
        }
      }

      // Download new server sessions if needed
      const lastSyncTime = this.lastSyncTime || new Date(0);
      const serverSessions = await this.getServerSessionsSince(lastSyncTime);

      for (const session of serverSessions) {
        try {
          await this.saveLocalSession(session);
          result.downloadedItems++;
          result.dataUsage += this.estimateSessionDataUsage(session);
        } catch (error) {
          result.errors.push(`Failed to save server session ${session.id}: ${error}`);
        }
      }

    } catch (error) {
      result.errors.push(`Failed to sync quiz sessions: ${error}`);
      result.success = false;
    }

    return result;
  }

  /**
   * Sync settings and preferences
   */
  private async syncSettings(): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      uploadedItems: 0,
      downloadedItems: 0,
      conflicts: [],
      errors: [],
      syncTime: 0,
      dataUsage: 0
    };

    try {
      const localSettings = await this.getLocalSettings();
      const serverSettings = await this.getServerSettings();

      const comparison = this.compareSettings(localSettings, serverSettings);

      if (comparison.hasConflicts) {
        const resolution = await this.resolveSettingsConflicts(
          comparison.conflicts,
          localSettings,
          serverSettings
        );

        result.conflicts.push(...resolution.conflicts);

        if (resolution.resolvedData) {
          await this.saveLocalSettings(resolution.resolvedData);
          await this.uploadSettings(resolution.resolvedData);
          result.uploadedItems++;
        }
      } else {
        if (comparison.localNewer) {
          await this.uploadSettings(localSettings);
          result.uploadedItems++;
        } else if (comparison.serverNewer) {
          await this.saveLocalSettings(serverSettings);
          result.downloadedItems++;
        }
      }

      result.dataUsage = this.estimateDataUsage(localSettings) + this.estimateDataUsage(serverSettings);

    } catch (error) {
      result.errors.push(`Failed to sync settings: ${error}`);
      result.success = false;
    }

    return result;
  }

  /**
   * Process sync queue items
   */
  private async processSyncQueue(): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      uploadedItems: 0,
      downloadedItems: 0,
      conflicts: [],
      errors: [],
      syncTime: 0,
      dataUsage: 0
    };

    // Sort by priority and timestamp
    const sortedQueue = [...this.syncQueue].sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      }
      return a.timestamp.getTime() - b.timestamp.getTime();
    });

    const batchSize = this.getBatchSize();
    const batches = this.chunkArray(sortedQueue, batchSize);

    for (const batch of batches) {
      try {
        const batchResult = await this.processSyncBatch(batch);
        result.uploadedItems += batchResult.uploadedItems;
        result.errors.push(...batchResult.errors);
        result.dataUsage += batchResult.dataUsage;

        // Remove successfully synced items from queue
        this.syncQueue = this.syncQueue.filter(item =>
          !batch.some(batchItem => batchItem.id === item.id) ||
          batchResult.errors.some(error => error.includes(item.id))
        );

      } catch (error) {
        result.errors.push(`Failed to process sync batch: ${error}`);

        // Increment retry count for failed items
        batch.forEach(item => {
          item.retryCount++;
          if (item.retryCount >= this.syncConfig.retryAttempts) {
            // Remove items that have exceeded retry limit
            this.syncQueue = this.syncQueue.filter(queueItem => queueItem.id !== item.id);
          }
        });
      }
    }

    await this.saveSyncQueue();
    return result;
  }

  /**
   * Compare exam data between local and server
   */
  private compareExamData(local: ExamSyncData, server: ExamSyncData): {
    hasConflicts: boolean;
    localNewer: boolean;
    serverNewer: boolean;
    conflicts: any[];
  } {
    const conflicts: any[] = [];

    // Compare last activity times
    const localTime = local.lastActivity.getTime();
    const serverTime = server.lastActivity.getTime();

    // Check for data conflicts
    if (Math.abs(localTime - serverTime) < 60000) { // Within 1 minute
      // Potential conflict - check specific data points
      if (local.totalSessions !== server.totalSessions) {
        conflicts.push({
          field: 'totalSessions',
          localValue: local.totalSessions,
          serverValue: server.totalSessions
        });
      }

      if (Math.abs(local.averageScore - server.averageScore) > 5) {
        conflicts.push({
          field: 'averageScore',
          localValue: local.averageScore,
          serverValue: server.averageScore
        });
      }
    }

    return {
      hasConflicts: conflicts.length > 0,
      localNewer: localTime > serverTime,
      serverNewer: serverTime > localTime,
      conflicts
    };
  }

  /**
   * Resolve exam data conflicts
   */
  private async resolveExamDataConflicts(
    examType: ExamType,
    conflicts: any[],
    localData: ExamSyncData,
    serverData: ExamSyncData
  ): Promise<{
    conflicts: ConflictResolution[];
    resolvedData: ExamSyncData | null;
  }> {
    const resolutions: ConflictResolution[] = [];
    let resolvedData: ExamSyncData;

    switch (this.syncConfig.conflictResolution) {
      case 'server_wins':
        resolvedData = serverData;
        resolutions.push({
          type: 'progress',
          localData,
          serverData,
          resolvedWith: 'server',
          resolvedAt: new Date(),
          autoResolved: true
        });
        break;

      case 'local_wins':
        resolvedData = localData;
        resolutions.push({
          type: 'progress',
          localData,
          serverData,
          resolvedWith: 'local',
          resolvedAt: new Date(),
          autoResolved: true
        });
        break;

      case 'merge':
        resolvedData = this.mergeExamData(localData, serverData);
        resolutions.push({
          type: 'progress',
          localData,
          serverData,
          resolvedWith: 'merged',
          resolvedAt: new Date(),
          autoResolved: true
        });
        break;

      case 'manual':
      default:
        // Queue for manual resolution
        this.conflictQueue.push({
          type: 'progress',
          localData,
          serverData,
          resolvedWith: 'local', // Temporary
          resolvedAt: new Date(),
          autoResolved: false
        });
        return { conflicts: [], resolvedData: null };
    }

    return { conflicts: resolutions, resolvedData };
  }

  /**
   * Merge exam data intelligently
   */
  private mergeExamData(local: ExamSyncData, server: ExamSyncData): ExamSyncData {
    return {
      examType: local.examType,
      totalSessions: Math.max(local.totalSessions, server.totalSessions),
      totalQuestions: Math.max(local.totalQuestions, server.totalQuestions),
      averageScore: (local.averageScore + server.averageScore) / 2,
      timeSpent: Math.max(local.timeSpent, server.timeSpent),
      lastActivity: local.lastActivity > server.lastActivity ? local.lastActivity : server.lastActivity,
      subjectProgress: this.mergeSubjectProgress(local.subjectProgress, server.subjectProgress)
    };
  }

  /**
   * Merge subject progress data
   */
  private mergeSubjectProgress(
    local: Record<SubjectType, SubjectSyncData>,
    server: Record<SubjectType, SubjectSyncData>
  ): Record<SubjectType, SubjectSyncData> {
    const merged: Record<SubjectType, SubjectSyncData> = { ...local };

    Object.keys(server).forEach(subject => {
      const subjectKey = subject as SubjectType;
      if (merged[subjectKey]) {
        merged[subjectKey] = {
          subject: subjectKey,
          questionsAttempted: Math.max(
            merged[subjectKey].questionsAttempted,
            server[subjectKey].questionsAttempted
          ),
          correctAnswers: Math.max(
            merged[subjectKey].correctAnswers,
            server[subjectKey].correctAnswers
          ),
          averageTime: (merged[subjectKey].averageTime + server[subjectKey].averageTime) / 2,
          topicProgress: this.mergeTopicProgress(
            merged[subjectKey].topicProgress,
            server[subjectKey].topicProgress
          )
        };
      } else {
        merged[subjectKey] = server[subjectKey];
      }
    });

    return merged;
  }

  /**
   * Merge topic progress data
   */
  private mergeTopicProgress(
    local: Record<string, TopicSyncData>,
    server: Record<string, TopicSyncData>
  ): Record<string, TopicSyncData> {
    const merged: Record<string, TopicSyncData> = { ...local };

    Object.keys(server).forEach(topic => {
      if (merged[topic]) {
        merged[topic] = {
          topic,
          questionsAttempted: Math.max(
            merged[topic].questionsAttempted,
            server[topic].questionsAttempted
          ),
          correctAnswers: Math.max(
            merged[topic].correctAnswers,
            server[topic].correctAnswers
          ),
          averageTime: (merged[topic].averageTime + server[topic].averageTime) / 2,
          difficulty: (merged[topic].difficulty + server[topic].difficulty) / 2,
          lastStudied: merged[topic].lastStudied > server[topic].lastStudied ?
            merged[topic].lastStudied : server[topic].lastStudied
        };
      } else {
        merged[topic] = server[topic];
      }
    });

    return merged;
  }

  /**
   * Start automatic sync based on configuration
   */
  private startAutoSync(): void {
    if (this.syncConfig.syncFrequency === 'immediate') {
      // Sync whenever there's new data
      return;
    }

    const intervals = {
      hourly: 60 * 60 * 1000,
      daily: 24 * 60 * 60 * 1000
    };

    const interval = intervals[this.syncConfig.syncFrequency];
    if (interval) {
      setInterval(() => {
        if (this.canSync()) {
          this.syncAll();
        }
      }, interval);
    }
  }

  /**
   * Check if sync is possible
   */
  private canSync(): boolean {
    if (!this.networkStatus.isConnected) return false;
    if (this.syncConfig.wifiOnlySync && this.networkStatus.isExpensive) return false;
    return true;
  }

  /**
   * Get batch size based on network conditions
   */
  private getBatchSize(): number {
    if (this.networkStatus.bandwidth === 'high') {
      return this.syncConfig.batchSize * 2;
    } else if (this.networkStatus.bandwidth === 'low') {
      return Math.floor(this.syncConfig.batchSize / 2);
    }
    return this.syncConfig.batchSize;
  }

  /**
   * Adjust bandwidth optimization based on network status
   */
  private adjustBandwidthOptimization(status: NetworkStatus): void {
    switch (status.bandwidth) {
      case 'high':
        this.bandwidthOptimization.compressionLevel = 'low';
        this.bandwidthOptimization.batchSize = 100;
        break;
      case 'medium':
        this.bandwidthOptimization.compressionLevel = 'medium';
        this.bandwidthOptimization.batchSize = 50;
        break;
      case 'low':
        this.bandwidthOptimization.compressionLevel = 'high';
        this.bandwidthOptimization.batchSize = 20;
        break;
    }
  }

  // Helper methods for data operations

  private async getLocalExamData(examType: ExamType): Promise<ExamSyncData> {
    const dataJson = await AsyncStorage.getItem(`exam_data_${examType}`);
    return dataJson ? JSON.parse(dataJson) : this.getDefaultExamData(examType);
  }

  private async saveLocalExamData(examType: ExamType, data: ExamSyncData): Promise<void> {
    await AsyncStorage.setItem(`exam_data_${examType}`, JSON.stringify(data));
  }

  private async getServerExamData(examType: ExamType): Promise<ExamSyncData> {
    // Simulate server call
    return this.getDefaultExamData(examType);
  }

  private async uploadExamData(examType: ExamType, data: ExamSyncData): Promise<void> {
    // Simulate upload
    console.log(`Uploading ${examType} data:`, data);
  }

  private getDefaultExamData(examType: ExamType): ExamSyncData {
    return {
      examType,
      totalSessions: 0,
      totalQuestions: 0,
      averageScore: 0,
      timeSpent: 0,
      lastActivity: new Date(),
      subjectProgress: {}
    };
  }

  // Additional helper methods...

  private initializeDefaultConfig(): void {
    this.syncConfig = {
      autoSync: true,
      syncFrequency: 'hourly',
      wifiOnlySync: true,
      backgroundSync: false,
      conflictResolution: 'merge',
      batchSize: 50,
      retryAttempts: 3
    };
  }

  private initializeBandwidthOptimization(): void {
    this.bandwidthOptimization = {
      compressionLevel: 'medium',
      incrementalSync: true,
      deltaUpdates: true,
      batchSize: 50,
      retryStrategy: 'exponential',
      priorityQueue: true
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

  private async loadSyncData(): Promise<void> {
    const configJson = await AsyncStorage.getItem('sync_config');
    if (configJson) {
      this.syncConfig = { ...this.syncConfig, ...JSON.parse(configJson) };
    }

    const queueJson = await AsyncStorage.getItem('sync_queue');
    if (queueJson) {
      this.syncQueue = JSON.parse(queueJson);
    }

    const lastSyncJson = await AsyncStorage.getItem('last_sync_time');
    if (lastSyncJson) {
      this.lastSyncTime = new Date(JSON.parse(lastSyncJson));
    }
  }

  private async saveSyncConfig(): Promise<void> {
    await AsyncStorage.setItem('sync_config', JSON.stringify(this.syncConfig));
  }

  private async saveSyncQueue(): Promise<void> {
    await AsyncStorage.setItem('sync_queue', JSON.stringify(this.syncQueue));
  }

  private async saveSyncResult(result: SyncResult): Promise<void> {
    await AsyncStorage.setItem('last_sync_time', JSON.stringify(new Date()));
    await AsyncStorage.setItem('last_sync_result', JSON.stringify(result));
  }

  private generateSyncItemId(): string {
    return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  private getFailedSyncResult(error: string): SyncResult {
    return {
      success: false,
      uploadedItems: 0,
      downloadedItems: 0,
      conflicts: [],
      errors: [error],
      syncTime: 0,
      dataUsage: 0
    };
  }

  private estimateDataUsage(data: any): number {
    return JSON.stringify(data).length; // Simple estimation
  }

  private estimateSessionDataUsage(session: OfflineQuizSession): number {
    return JSON.stringify(session).length;
  }

  // Placeholder methods for actual implementation
  private async getUnsyncedSessions(): Promise<OfflineQuizSession[]> { return []; }
  private async uploadQuizSession(session: OfflineQuizSession): Promise<void> { }
  private async markSessionAsSynced(sessionId: string): Promise<void> { }
  private async getServerSessionsSince(date: Date): Promise<OfflineQuizSession[]> { return []; }
  private async saveLocalSession(session: OfflineQuizSession): Promise<void> { }
  private async getLocalSettings(): Promise<any> { return {}; }
  private async getServerSettings(): Promise<any> { return {}; }
  private async saveLocalSettings(settings: any): Promise<void> { }
  private async uploadSettings(settings: any): Promise<void> { }
  private compareSettings(local: any, server: any): any { return { hasConflicts: false }; }
  private async resolveSettingsConflicts(conflicts: any[], local: any, server: any): Promise<any> {
    return { conflicts: [], resolvedData: local };
  }
  private async processSyncBatch(batch: SyncItem[]): Promise<SyncResult> {
    return {
      success: true,
      uploadedItems: batch.length,
      downloadedItems: 0,
      conflicts: [],
      errors: [],
      syncTime: 0,
      dataUsage: 0
    };
  }
}