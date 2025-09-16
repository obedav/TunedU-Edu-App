import { ExamType, SubjectType } from './exam';
import { ContentQuestion } from './content';

export interface OfflinePackage {
  id: string;
  examType: ExamType;
  subject: SubjectType;
  topic?: string;
  packageType: 'essential' | 'complete' | 'practice' | 'mixed';
  questions: ContentQuestion[];
  totalSize: number; // Size in bytes
  downloadedAt: Date;
  lastUpdated: Date;
  version: number;
  priority: OfflinePriority;
  dependencies?: string[]; // Other package IDs this depends on
}

export type OfflinePriority = 'critical' | 'high' | 'medium' | 'low';

export interface DownloadStrategy {
  userPrimaryExam: ExamType;
  secondaryExams: ExamType[];
  prioritySubjects: SubjectType[];
  weakAreas: string[]; // Topic names
  bandwidth: 'high' | 'medium' | 'low';
  storageLimit: number; // MB
  autoDownload: boolean;
  wifiOnlyDownload: boolean;
}

export interface OfflineQuizConfig {
  examType: ExamType;
  mode: OfflineQuizMode;
  subject?: SubjectType;
  topics?: string[];
  difficulty?: string;
  questionCount: number;
  timeLimit?: number; // seconds
  allowReview: boolean;
  showExplanations: boolean;
}

export type OfflineQuizMode =
  | 'jamb_simulation'
  | 'waec_practice'
  | 'neco_preparation'
  | 'custom_practice'
  | 'cross_exam_review';

export interface OfflineQuizSession {
  id: string;
  config: OfflineQuizConfig;
  questions: ContentQuestion[];
  startTime: Date;
  endTime?: Date;
  responses: QuizResponse[];
  status: 'active' | 'completed' | 'paused';
  progress: number; // 0-100
  timeRemaining?: number; // seconds
}

export interface QuizResponse {
  questionId: string;
  answer: string | number | string[];
  timeSpent: number;
  isCorrect: boolean;
  timestamp: Date;
  flagged?: boolean;
}

export interface SyncData {
  lastSyncTime: Date;
  examProgress: Record<ExamType, ExamSyncData>;
  conflictResolution: ConflictResolution[];
  pendingUploads: SyncItem[];
  failedUploads: SyncItem[];
}

export interface ExamSyncData {
  examType: ExamType;
  totalSessions: number;
  totalQuestions: number;
  averageScore: number;
  timeSpent: number;
  lastActivity: Date;
  subjectProgress: Record<SubjectType, SubjectSyncData>;
}

export interface SubjectSyncData {
  subject: SubjectType;
  questionsAttempted: number;
  correctAnswers: number;
  averageTime: number;
  topicProgress: Record<string, TopicSyncData>;
}

export interface TopicSyncData {
  topic: string;
  questionsAttempted: number;
  correctAnswers: number;
  averageTime: number;
  difficulty: number;
  lastStudied: Date;
}

export interface ConflictResolution {
  type: 'progress' | 'settings' | 'profile';
  localData: any;
  serverData: any;
  resolvedWith: 'local' | 'server' | 'merged';
  resolvedAt: Date;
  autoResolved: boolean;
}

export interface SyncItem {
  id: string;
  type: 'quiz_result' | 'progress_update' | 'settings_change' | 'analytics_event';
  data: any;
  timestamp: Date;
  retryCount: number;
  priority: 'high' | 'medium' | 'low';
}

export interface OfflineStorage {
  totalSize: number; // bytes
  usedSize: number; // bytes
  availableSize: number; // bytes
  packages: OfflinePackage[];
  sessions: OfflineQuizSession[];
  cacheData: CacheData[];
}

export interface CacheData {
  key: string;
  data: any;
  size: number;
  createdAt: Date;
  expiresAt?: Date;
  accessCount: number;
  lastAccessed: Date;
}

export interface BandwidthOptimization {
  compressionLevel: 'none' | 'low' | 'medium' | 'high';
  incrementalSync: boolean;
  deltaUpdates: boolean;
  batchSize: number;
  retryStrategy: 'exponential' | 'linear' | 'immediate';
  priorityQueue: boolean;
}

export interface OfflineAnalytics {
  totalOfflineTime: number; // seconds
  offlineSessionsCount: number;
  questionsAnsweredOffline: number;
  syncSuccessRate: number;
  averageSyncTime: number;
  dataUsage: number; // bytes
  storageEfficiency: number; // percentage
  mostUsedPackages: string[];
}

export interface NetworkStatus {
  isConnected: boolean;
  connectionType: 'wifi' | 'cellular' | 'ethernet' | 'unknown';
  isInternetReachable: boolean;
  bandwidth: 'high' | 'medium' | 'low';
  isExpensive: boolean; // cellular data
}

export interface OfflineSettings {
  autoDownload: boolean;
  wifiOnlyDownload: boolean;
  maxStorageSize: number; // MB
  autoCleanup: boolean;
  cleanupThreshold: number; // percentage
  syncFrequency: 'immediate' | 'hourly' | 'daily' | 'manual';
  backgroundSync: boolean;
  priorityExam: ExamType;
  downloadNotifications: boolean;
  lowStorageWarning: boolean;
}

// Download Progress Events
export interface DownloadProgress {
  packageId: string;
  totalSize: number;
  downloadedSize: number;
  progress: number; // 0-100
  speed: number; // bytes per second
  estimatedTimeRemaining: number; // seconds
  status: 'queued' | 'downloading' | 'completed' | 'failed' | 'paused';
  error?: string;
}

export interface OfflineCapabilities {
  quiz: {
    jamb: {
      simulation: boolean;
      practice: boolean;
      review: boolean;
    };
    waec: {
      objective: boolean;
      theory: boolean;
      practical: boolean;
    };
    neco: {
      objective: boolean;
      theory: boolean;
      practical: boolean;
    };
  };
  content: {
    download: boolean;
    cache: boolean;
    search: boolean;
    filter: boolean;
  };
  sync: {
    progress: boolean;
    settings: boolean;
    analytics: boolean;
    conflicts: boolean;
  };
}