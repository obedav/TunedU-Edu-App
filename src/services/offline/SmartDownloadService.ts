import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  OfflinePackage,
  DownloadStrategy,
  OfflinePriority,
  DownloadProgress,
  NetworkStatus,
  BandwidthOptimization
} from '../../types/offline';
import { ExamType, SubjectType } from '../../types/exam';
import { ContentQuestion } from '../../types/content';

export class SmartDownloadService {
  private static instance: SmartDownloadService;
  private downloadQueue: OfflinePackage[] = [];
  private activeDownloads: Map<string, DownloadProgress> = new Map();
  private networkStatus: NetworkStatus = {
    isConnected: false,
    connectionType: 'unknown',
    isInternetReachable: false,
    bandwidth: 'medium',
    isExpensive: false
  };
  private downloadStrategy: DownloadStrategy;
  private bandwidthOptimization: BandwidthOptimization;

  constructor() {
    this.initializeDefaultStrategy();
    this.initializeBandwidthOptimization();
  }

  static getInstance(): SmartDownloadService {
    if (!SmartDownloadService.instance) {
      SmartDownloadService.instance = new SmartDownloadService();
    }
    return SmartDownloadService.instance;
  }

  /**
   * Initialize smart download strategy based on user preferences
   */
  async initializeStrategy(
    primaryExam: ExamType,
    secondaryExams: ExamType[] = [],
    prioritySubjects: SubjectType[] = [],
    userPreferences: Partial<DownloadStrategy> = {}
  ): Promise<void> {
    this.downloadStrategy = {
      userPrimaryExam: primaryExam,
      secondaryExams,
      prioritySubjects,
      weakAreas: [],
      bandwidth: 'medium',
      storageLimit: 2048, // 2GB default
      autoDownload: true,
      wifiOnlyDownload: true,
      ...userPreferences
    };

    await this.saveStrategy();
    await this.generateSmartPackages();
  }

  /**
   * Update network status and adjust download behavior
   */
  updateNetworkStatus(status: NetworkStatus): void {
    const wasOffline = !this.networkStatus.isConnected;
    this.networkStatus = status;

    // Resume downloads when coming back online
    if (wasOffline && status.isConnected) {
      this.resumeDownloads();
    }

    // Pause downloads if connection becomes expensive and wifi-only is enabled
    if (status.isExpensive && this.downloadStrategy.wifiOnlyDownload) {
      this.pauseActiveDownloads();
    }

    // Adjust bandwidth optimization based on connection quality
    this.adjustBandwidthOptimization(status);
  }

  /**
   * Generate intelligent download packages based on user's exam priorities
   */
  private async generateSmartPackages(): Promise<OfflinePackage[]> {
    const packages: OfflinePackage[] = [];

    // Primary exam packages (highest priority)
    const primaryPackages = await this.createExamPackages(
      this.downloadStrategy.userPrimaryExam,
      'critical'
    );
    packages.push(...primaryPackages);

    // Secondary exam packages (medium priority)
    for (const examType of this.downloadStrategy.secondaryExams) {
      const secondaryPackages = await this.createExamPackages(examType, 'medium');
      packages.push(...secondaryPackages);
    }

    // Cross-exam shared content (high priority for efficiency)
    const sharedPackages = await this.createSharedContentPackages();
    packages.push(...sharedPackages);

    // Weak areas reinforcement packages (high priority)
    const weakAreaPackages = await this.createWeakAreaPackages();
    packages.push(...weakAreaPackages);

    return this.optimizePackages(packages);
  }

  /**
   * Create exam-specific packages with priority subjects
   */
  private async createExamPackages(
    examType: ExamType,
    basePriority: OfflinePriority
  ): Promise<OfflinePackage[]> {
    const packages: OfflinePackage[] = [];

    // Essential package for primary subjects
    const essentialSubjects = this.getEssentialSubjects(examType);
    for (const subject of essentialSubjects) {
      const isPriority = this.downloadStrategy.prioritySubjects.includes(subject);
      const priority = isPriority && basePriority === 'critical' ? 'critical' : basePriority;

      packages.push({
        id: `${examType.toLowerCase()}_${subject.toLowerCase().replace(/\s+/g, '_')}_essential`,
        examType,
        subject,
        packageType: 'essential',
        questions: await this.getEssentialQuestions(examType, subject),
        totalSize: 0, // Will be calculated
        downloadedAt: new Date(),
        lastUpdated: new Date(),
        version: 1,
        priority,
        dependencies: []
      });
    }

    // Complete packages for comprehensive study
    if (basePriority === 'critical') {
      for (const subject of this.downloadStrategy.prioritySubjects) {
        if (essentialSubjects.includes(subject)) {
          packages.push({
            id: `${examType.toLowerCase()}_${subject.toLowerCase().replace(/\s+/g, '_')}_complete`,
            examType,
            subject,
            packageType: 'complete',
            questions: await this.getCompleteQuestions(examType, subject),
            totalSize: 0,
            downloadedAt: new Date(),
            lastUpdated: new Date(),
            version: 1,
            priority: 'high',
            dependencies: [`${examType.toLowerCase()}_${subject.toLowerCase().replace(/\s+/g, '_')}_essential`]
          });
        }
      }
    }

    // Calculate package sizes
    packages.forEach(pkg => {
      pkg.totalSize = this.calculatePackageSize(pkg.questions);
    });

    return packages;
  }

  /**
   * Create shared content packages for cross-exam efficiency
   */
  private async createSharedContentPackages(): Promise<OfflinePackage[]> {
    const packages: OfflinePackage[] = [];
    const sharedSubjects = this.getSharedSubjects();

    for (const subject of sharedSubjects) {
      // Only create if user is preparing for multiple exams
      if (this.downloadStrategy.secondaryExams.length > 0) {
        const sharedQuestions = await this.getSharedQuestions(subject);

        if (sharedQuestions.length > 10) { // Only create if sufficient shared content
          packages.push({
            id: `shared_${subject.toLowerCase().replace(/\s+/g, '_')}`,
            examType: this.downloadStrategy.userPrimaryExam, // Primary exam as reference
            subject,
            packageType: 'mixed',
            questions: sharedQuestions,
            totalSize: this.calculatePackageSize(sharedQuestions),
            downloadedAt: new Date(),
            lastUpdated: new Date(),
            version: 1,
            priority: 'high',
            dependencies: []
          });
        }
      }
    }

    return packages;
  }

  /**
   * Create packages targeting weak areas for reinforcement
   */
  private async createWeakAreaPackages(): Promise<OfflinePackage[]> {
    const packages: OfflinePackage[] = [];

    for (const weakArea of this.downloadStrategy.weakAreas) {
      const reinforcementQuestions = await this.getReinforcementQuestions(weakArea);

      if (reinforcementQuestions.length > 0) {
        packages.push({
          id: `weak_area_${weakArea.toLowerCase().replace(/\s+/g, '_')}`,
          examType: this.downloadStrategy.userPrimaryExam,
          subject: this.inferSubjectFromTopic(weakArea),
          topic: weakArea,
          packageType: 'practice',
          questions: reinforcementQuestions,
          totalSize: this.calculatePackageSize(reinforcementQuestions),
          downloadedAt: new Date(),
          lastUpdated: new Date(),
          version: 1,
          priority: 'high',
          dependencies: []
        });
      }
    }

    return packages;
  }

  /**
   * Optimize packages to reduce redundancy and maximize efficiency
   */
  private optimizePackages(packages: OfflinePackage[]): OfflinePackage[] {
    // Remove duplicate questions across packages
    const optimized: OfflinePackage[] = [];
    const seenQuestions = new Set<string>();

    // Sort by priority to process critical packages first
    const sortedPackages = packages.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    for (const pkg of sortedPackages) {
      const uniqueQuestions = pkg.questions.filter(q => {
        if (seenQuestions.has(q.id)) {
          return false;
        }
        seenQuestions.add(q.id);
        return true;
      });

      if (uniqueQuestions.length > 0) {
        optimized.push({
          ...pkg,
          questions: uniqueQuestions,
          totalSize: this.calculatePackageSize(uniqueQuestions)
        });
      }
    }

    return this.respectStorageLimit(optimized);
  }

  /**
   * Respect storage limits by prioritizing packages
   */
  private respectStorageLimit(packages: OfflinePackage[]): OfflinePackage[] {
    const storageLimit = this.downloadStrategy.storageLimit * 1024 * 1024; // Convert MB to bytes
    let totalSize = 0;
    const selectedPackages: OfflinePackage[] = [];

    for (const pkg of packages) {
      if (totalSize + pkg.totalSize <= storageLimit) {
        selectedPackages.push(pkg);
        totalSize += pkg.totalSize;
      } else if (pkg.priority === 'critical') {
        // For critical packages, try to make room
        const removedSize = this.makeRoomForCriticalPackage(selectedPackages, pkg.totalSize);
        if (removedSize >= pkg.totalSize) {
          selectedPackages.push(pkg);
          totalSize = totalSize - removedSize + pkg.totalSize;
        }
      }
    }

    return selectedPackages;
  }

  /**
   * Download packages with intelligent queueing
   */
  async downloadPackages(packages: OfflinePackage[]): Promise<void> {
    // Add to download queue
    this.downloadQueue.push(...packages);

    // Sort queue by priority
    this.downloadQueue.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    await this.processDownloadQueue();
  }

  /**
   * Process download queue with respect to network conditions
   */
  private async processDownloadQueue(): Promise<void> {
    if (!this.canDownload()) {
      return;
    }

    const maxConcurrentDownloads = this.getMaxConcurrentDownloads();
    const activeCount = this.activeDownloads.size;

    if (activeCount >= maxConcurrentDownloads) {
      return;
    }

    const packagestoDownload = this.downloadQueue.splice(0, maxConcurrentDownloads - activeCount);

    for (const pkg of packagestoDownload) {
      this.downloadPackage(pkg);
    }
  }

  /**
   * Download individual package with progress tracking
   */
  private async downloadPackage(pkg: OfflinePackage): Promise<void> {
    const progress: DownloadProgress = {
      packageId: pkg.id,
      totalSize: pkg.totalSize,
      downloadedSize: 0,
      progress: 0,
      speed: 0,
      estimatedTimeRemaining: 0,
      status: 'downloading'
    };

    this.activeDownloads.set(pkg.id, progress);

    try {
      // Simulate download with progress updates
      await this.simulateDownload(pkg, progress);

      // Save package to local storage
      await this.savePackage(pkg);

      progress.status = 'completed';
      progress.progress = 100;

      // Remove from active downloads
      this.activeDownloads.delete(pkg.id);

      // Continue with next packages in queue
      await this.processDownloadQueue();

    } catch (error) {
      progress.status = 'failed';
      progress.error = error instanceof Error ? error.message : 'Download failed';
      this.activeDownloads.delete(pkg.id);

      // Add back to queue for retry if it's a critical package
      if (pkg.priority === 'critical') {
        this.downloadQueue.unshift(pkg);
      }
    }
  }

  /**
   * Get download progress for all active downloads
   */
  getDownloadProgress(): DownloadProgress[] {
    return Array.from(this.activeDownloads.values());
  }

  /**
   * Pause all active downloads
   */
  pauseActiveDownloads(): void {
    for (const progress of this.activeDownloads.values()) {
      if (progress.status === 'downloading') {
        progress.status = 'paused';
      }
    }
  }

  /**
   * Resume paused downloads
   */
  resumeDownloads(): void {
    for (const progress of this.activeDownloads.values()) {
      if (progress.status === 'paused') {
        progress.status = 'downloading';
      }
    }
    this.processDownloadQueue();
  }

  /**
   * Get downloaded packages
   */
  async getDownloadedPackages(): Promise<OfflinePackage[]> {
    const packagesJson = await AsyncStorage.getItem('offline_packages');
    return packagesJson ? JSON.parse(packagesJson) : [];
  }

  /**
   * Delete package to free up space
   */
  async deletePackage(packageId: string): Promise<void> {
    const packages = await this.getDownloadedPackages();
    const updatedPackages = packages.filter(pkg => pkg.id !== packageId);
    await AsyncStorage.setItem('offline_packages', JSON.stringify(updatedPackages));
    await AsyncStorage.removeItem(`package_${packageId}`);
  }

  /**
   * Update weak areas to adjust download strategy
   */
  async updateWeakAreas(weakAreas: string[]): Promise<void> {
    this.downloadStrategy.weakAreas = weakAreas;
    await this.saveStrategy();

    // Generate new packages for weak areas
    const weakAreaPackages = await this.createWeakAreaPackages();
    if (weakAreaPackages.length > 0) {
      await this.downloadPackages(weakAreaPackages);
    }
  }

  // Helper methods

  private initializeDefaultStrategy(): void {
    this.downloadStrategy = {
      userPrimaryExam: 'JAMB',
      secondaryExams: [],
      prioritySubjects: ['Mathematics', 'English Language'],
      weakAreas: [],
      bandwidth: 'medium',
      storageLimit: 2048,
      autoDownload: true,
      wifiOnlyDownload: true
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

  private canDownload(): boolean {
    if (!this.networkStatus.isConnected) return false;
    if (this.downloadStrategy.wifiOnlyDownload && this.networkStatus.isExpensive) return false;
    return true;
  }

  private getMaxConcurrentDownloads(): number {
    switch (this.networkStatus.bandwidth) {
      case 'high': return 3;
      case 'medium': return 2;
      case 'low': return 1;
      default: return 1;
    }
  }

  private getEssentialSubjects(examType: ExamType): SubjectType[] {
    const essentials: Record<ExamType, SubjectType[]> = {
      JAMB: ['Mathematics', 'English Language', 'Physics', 'Chemistry'],
      WAEC: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology'],
      NECO: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology']
    };
    return essentials[examType] || [];
  }

  private getSharedSubjects(): SubjectType[] {
    return ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology'];
  }

  private async getEssentialQuestions(examType: ExamType, subject: SubjectType): Promise<ContentQuestion[]> {
    // In a real implementation, this would fetch from the content service
    // For now, return mock data
    return this.generateMockQuestions(examType, subject, 50);
  }

  private async getCompleteQuestions(examType: ExamType, subject: SubjectType): Promise<ContentQuestion[]> {
    return this.generateMockQuestions(examType, subject, 200);
  }

  private async getSharedQuestions(subject: SubjectType): Promise<ContentQuestion[]> {
    return this.generateMockQuestions('JAMB', subject, 100);
  }

  private async getReinforcementQuestions(topic: string): Promise<ContentQuestion[]> {
    return this.generateMockQuestions('JAMB', 'Mathematics', 30);
  }

  private generateMockQuestions(examType: ExamType, subject: SubjectType, count: number): ContentQuestion[] {
    const questions: ContentQuestion[] = [];
    for (let i = 0; i < count; i++) {
      questions.push({
        id: `${examType}_${subject}_q${i}`,
        examTypes: [examType],
        subject,
        topic: 'General',
        difficulty: 'medium',
        format: 'multiple_choice',
        tags: [],
        bloomsLevel: 'understand',
        estimatedTime: 90,
        marks: 1,
        lastUpdated: new Date(),
        version: 1,
        questionText: `Sample question ${i + 1} for ${subject}`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'Option A',
        explanation: `This is the explanation for question ${i + 1}`,
        adaptations: {}
      });
    }
    return questions;
  }

  private calculatePackageSize(questions: ContentQuestion[]): number {
    // Rough estimation: 2KB per question on average
    return questions.length * 2048;
  }

  private inferSubjectFromTopic(topic: string): SubjectType {
    // Simple mapping - in reality this would be more sophisticated
    const topicSubjectMap: Record<string, SubjectType> = {
      algebra: 'Mathematics',
      geometry: 'Mathematics',
      mechanics: 'Physics',
      'organic chemistry': 'Chemistry',
      genetics: 'Biology'
    };

    return topicSubjectMap[topic.toLowerCase()] || 'Mathematics';
  }

  private makeRoomForCriticalPackage(packages: OfflinePackage[], requiredSize: number): number {
    let removedSize = 0;
    const packagesToRemove: number[] = [];

    // Remove low priority packages first
    for (let i = packages.length - 1; i >= 0; i--) {
      if (packages[i].priority === 'low') {
        removedSize += packages[i].totalSize;
        packagesToRemove.push(i);
        if (removedSize >= requiredSize) break;
      }
    }

    // Remove medium priority if needed
    if (removedSize < requiredSize) {
      for (let i = packages.length - 1; i >= 0; i--) {
        if (packages[i].priority === 'medium' && !packagesToRemove.includes(i)) {
          removedSize += packages[i].totalSize;
          packagesToRemove.push(i);
          if (removedSize >= requiredSize) break;
        }
      }
    }

    // Actually remove the packages
    packagesToRemove.sort((a, b) => b - a);
    for (const index of packagesToRemove) {
      packages.splice(index, 1);
    }

    return removedSize;
  }

  private async simulateDownload(pkg: OfflinePackage, progress: DownloadProgress): Promise<void> {
    const chunkSize = Math.max(pkg.totalSize / 20, 1024); // 20 chunks minimum
    let downloaded = 0;

    while (downloaded < pkg.totalSize) {
      if (progress.status === 'paused') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      const chunk = Math.min(chunkSize, pkg.totalSize - downloaded);
      downloaded += chunk;

      progress.downloadedSize = downloaded;
      progress.progress = (downloaded / pkg.totalSize) * 100;

      // Simulate network speed
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  private async savePackage(pkg: OfflinePackage): Promise<void> {
    const packages = await this.getDownloadedPackages();
    const existingIndex = packages.findIndex(p => p.id === pkg.id);

    if (existingIndex >= 0) {
      packages[existingIndex] = pkg;
    } else {
      packages.push(pkg);
    }

    await AsyncStorage.setItem('offline_packages', JSON.stringify(packages));
    await AsyncStorage.setItem(`package_${pkg.id}`, JSON.stringify(pkg.questions));
  }

  private async saveStrategy(): Promise<void> {
    await AsyncStorage.setItem('download_strategy', JSON.stringify(this.downloadStrategy));
  }

  private async loadStrategy(): Promise<void> {
    const strategyJson = await AsyncStorage.getItem('download_strategy');
    if (strategyJson) {
      this.downloadStrategy = JSON.parse(strategyJson);
    }
  }
}