import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  OfflinePackage,
  OfflineQuizSession,
  NetworkStatus,
  OfflineSettings,
  DownloadProgress,
  SyncResult,
  OfflineAnalytics
} from '../../types/offline';
import { ExamType, SubjectType } from '../../types/exam';
import { OfflineManager } from '../../services/offline/OfflineManager';

interface OfflineState {
  // Network Status
  networkStatus: NetworkStatus;
  isInitialized: boolean;

  // Downloaded Content
  downloadedPackages: OfflinePackage[];
  downloadProgress: DownloadProgress[];
  totalStorageUsed: number;
  availableStorage: number;

  // Quiz Sessions
  activeSessions: OfflineQuizSession[];
  completedSessions: OfflineQuizSession[];

  // Sync Status
  lastSyncTime: string | null;
  syncInProgress: boolean;
  pendingSyncItems: number;
  lastSyncResult: SyncResult | null;

  // Settings
  settings: OfflineSettings;

  // Analytics
  analytics: OfflineAnalytics | null;

  // UI State
  showOfflineIndicator: boolean;
  downloadNotificationsEnabled: boolean;
  lowStorageWarning: boolean;

  // Error States
  error: string | null;
  downloadErrors: Record<string, string>;
  syncErrors: string[];
}

const initialState: OfflineState = {
  networkStatus: {
    isConnected: false,
    connectionType: 'unknown',
    isInternetReachable: false,
    bandwidth: 'medium',
    isExpensive: false
  },
  isInitialized: false,
  downloadedPackages: [],
  downloadProgress: [],
  totalStorageUsed: 0,
  availableStorage: 0,
  activeSessions: [],
  completedSessions: [],
  lastSyncTime: null,
  syncInProgress: false,
  pendingSyncItems: 0,
  lastSyncResult: null,
  settings: {
    autoDownload: true,
    wifiOnlyDownload: true,
    maxStorageSize: 2048,
    autoCleanup: true,
    cleanupThreshold: 80,
    syncFrequency: 'hourly',
    backgroundSync: false,
    priorityExam: 'JAMB',
    downloadNotifications: true,
    lowStorageWarning: true
  },
  analytics: null,
  showOfflineIndicator: false,
  downloadNotificationsEnabled: true,
  lowStorageWarning: false,
  error: null,
  downloadErrors: {},
  syncErrors: []
};

// Async Thunks

export const initializeOffline = createAsyncThunk(
  'offline/initialize',
  async (params: {
    primaryExam: ExamType;
    secondaryExams?: ExamType[];
    prioritySubjects?: SubjectType[];
    settings?: Partial<OfflineSettings>;
  }) => {
    const offlineManager = OfflineManager.getInstance();

    await offlineManager.initialize(
      params.primaryExam,
      params.secondaryExams || [],
      params.prioritySubjects || [],
      params.settings || {}
    );

    const status = await offlineManager.getOfflineStatus();
    return status;
  }
);

export const startSmartDownload = createAsyncThunk(
  'offline/startSmartDownload',
  async (_, { rejectWithValue }) => {
    try {
      const offlineManager = OfflineManager.getInstance();
      await offlineManager.initiateSmartDownload();

      const packages = await offlineManager.getDownloadedPackages();
      return packages;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Download failed');
    }
  }
);

export const startOfflineQuiz = createAsyncThunk(
  'offline/startOfflineQuiz',
  async (params: {
    examType: ExamType;
    mode?: 'simulation' | 'practice' | 'review';
    customConfig?: any;
  }) => {
    const offlineManager = OfflineManager.getInstance();
    const session = await offlineManager.startOfflineQuiz(
      params.examType,
      params.mode,
      params.customConfig
    );
    return session;
  }
);

export const performSync = createAsyncThunk(
  'offline/performSync',
  async (_, { rejectWithValue }) => {
    try {
      const offlineManager = OfflineManager.getInstance();
      const result = await offlineManager.performSync();
      return result;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Sync failed');
    }
  }
);

export const updateOfflineSettings = createAsyncThunk(
  'offline/updateSettings',
  async (newSettings: Partial<OfflineSettings>) => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.updateSettings(newSettings);
    return newSettings;
  }
);

export const performCleanup = createAsyncThunk(
  'offline/performCleanup',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    const result = await offlineManager.performCleanup();
    return result;
  }
);

export const loadOfflineAnalytics = createAsyncThunk(
  'offline/loadAnalytics',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    const analytics = await offlineManager.getOfflineAnalytics();
    return analytics;
  }
);

export const activateEmergencyMode = createAsyncThunk(
  'offline/activateEmergencyMode',
  async (examDate: Date) => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.activateEmergencyMode(examDate);
    return examDate;
  }
);

// Slice

const offlineSlice = createSlice({
  name: 'offline',
  initialState,
  reducers: {
    updateNetworkStatus: (state, action: PayloadAction<NetworkStatus>) => {
      const wasOffline = !state.networkStatus.isConnected;
      const isNowOnline = action.payload.isConnected;

      state.networkStatus = action.payload;
      state.showOfflineIndicator = !isNowOnline;

      // Clear errors when coming back online
      if (wasOffline && isNowOnline) {
        state.error = null;
        state.downloadErrors = {};
        state.syncErrors = [];
      }
    },

    updateDownloadProgress: (state, action: PayloadAction<DownloadProgress[]>) => {
      state.downloadProgress = action.payload;
    },

    addDownloadError: (state, action: PayloadAction<{ packageId: string; error: string }>) => {
      state.downloadErrors[action.payload.packageId] = action.payload.error;
    },

    removeDownloadError: (state, action: PayloadAction<string>) => {
      delete state.downloadErrors[action.payload];
    },

    addSyncError: (state, action: PayloadAction<string>) => {
      state.syncErrors.push(action.payload);
    },

    clearSyncErrors: (state) => {
      state.syncErrors = [];
    },

    updateActiveSession: (state, action: PayloadAction<OfflineQuizSession>) => {
      const sessionIndex = state.activeSessions.findIndex(
        session => session.id === action.payload.id
      );

      if (sessionIndex >= 0) {
        state.activeSessions[sessionIndex] = action.payload;
      } else {
        state.activeSessions.push(action.payload);
      }
    },

    completeSession: (state, action: PayloadAction<string>) => {
      const sessionIndex = state.activeSessions.findIndex(
        session => session.id === action.payload
      );

      if (sessionIndex >= 0) {
        const completedSession = { ...state.activeSessions[sessionIndex] };
        completedSession.status = 'completed';
        completedSession.endTime = new Date();

        state.completedSessions.push(completedSession);
        state.activeSessions.splice(sessionIndex, 1);
      }
    },

    removeActiveSession: (state, action: PayloadAction<string>) => {
      state.activeSessions = state.activeSessions.filter(
        session => session.id !== action.payload
      );
    },

    updateStorageInfo: (state, action: PayloadAction<{
      totalUsed: number;
      available: number;
    }>) => {
      state.totalStorageUsed = action.payload.totalUsed;
      state.availableStorage = action.payload.available;

      // Check for low storage warning
      const usagePercentage = state.totalStorageUsed /
        (state.totalStorageUsed + state.availableStorage);

      state.lowStorageWarning = usagePercentage > (state.settings.cleanupThreshold / 100);
    },

    setDownloadNotificationsEnabled: (state, action: PayloadAction<boolean>) => {
      state.downloadNotificationsEnabled = action.payload;
    },

    clearError: (state) => {
      state.error = null;
    },

    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },

    updateWeakAreas: (state, action: PayloadAction<string[]>) => {
      // This would trigger a weak areas update in the offline manager
      // For now, we just store it in state
      state.error = null; // Clear any previous errors
    },

    markPackageAsDownloaded: (state, action: PayloadAction<OfflinePackage>) => {
      const existingIndex = state.downloadedPackages.findIndex(
        pkg => pkg.id === action.payload.id
      );

      if (existingIndex >= 0) {
        state.downloadedPackages[existingIndex] = action.payload;
      } else {
        state.downloadedPackages.push(action.payload);
      }

      // Update storage info
      state.totalStorageUsed = state.downloadedPackages.reduce(
        (sum, pkg) => sum + pkg.totalSize, 0
      );
    },

    removePackage: (state, action: PayloadAction<string>) => {
      const packageIndex = state.downloadedPackages.findIndex(
        pkg => pkg.id === action.payload
      );

      if (packageIndex >= 0) {
        const removedPackage = state.downloadedPackages[packageIndex];
        state.downloadedPackages.splice(packageIndex, 1);
        state.totalStorageUsed -= removedPackage.totalSize;
      }
    },

    resetOfflineState: () => {
      return initialState;
    }
  },

  extraReducers: (builder) => {
    // Initialize Offline
    builder
      .addCase(initializeOffline.pending, (state) => {
        state.error = null;
      })
      .addCase(initializeOffline.fulfilled, (state, action) => {
        state.isInitialized = true;
        state.error = null;
        // Update state with initialization results
      })
      .addCase(initializeOffline.rejected, (state, action) => {
        state.error = action.payload as string || 'Failed to initialize offline mode';
        state.isInitialized = false;
      });

    // Smart Download
    builder
      .addCase(startSmartDownload.pending, (state) => {
        state.error = null;
      })
      .addCase(startSmartDownload.fulfilled, (state, action) => {
        state.downloadedPackages = action.payload;
        state.error = null;
      })
      .addCase(startSmartDownload.rejected, (state, action) => {
        state.error = action.payload as string || 'Smart download failed';
      });

    // Start Offline Quiz
    builder
      .addCase(startOfflineQuiz.pending, (state) => {
        state.error = null;
      })
      .addCase(startOfflineQuiz.fulfilled, (state, action) => {
        state.activeSessions.push(action.payload);
        state.error = null;
      })
      .addCase(startOfflineQuiz.rejected, (state, action) => {
        state.error = action.payload as string || 'Failed to start offline quiz';
      });

    // Perform Sync
    builder
      .addCase(performSync.pending, (state) => {
        state.syncInProgress = true;
        state.error = null;
      })
      .addCase(performSync.fulfilled, (state, action) => {
        state.syncInProgress = false;
        state.lastSyncResult = action.payload;
        state.lastSyncTime = new Date().toISOString();
        state.error = null;

        if (action.payload.errors.length > 0) {
          state.syncErrors = action.payload.errors;
        }
      })
      .addCase(performSync.rejected, (state, action) => {
        state.syncInProgress = false;
        state.error = action.payload as string || 'Sync failed';
      });

    // Update Settings
    builder
      .addCase(updateOfflineSettings.fulfilled, (state, action) => {
        state.settings = { ...state.settings, ...action.payload };
        state.error = null;
      })
      .addCase(updateOfflineSettings.rejected, (state, action) => {
        state.error = action.payload as string || 'Failed to update settings';
      });

    // Perform Cleanup
    builder
      .addCase(performCleanup.fulfilled, (state, action) => {
        // Remove cleaned up packages from state
        action.payload.removedPackages.forEach(packageId => {
          const index = state.downloadedPackages.findIndex(pkg => pkg.id === packageId);
          if (index >= 0) {
            state.downloadedPackages.splice(index, 1);
          }
        });

        // Update storage info
        state.totalStorageUsed -= action.payload.freedSpace;
        state.error = null;
      })
      .addCase(performCleanup.rejected, (state, action) => {
        state.error = action.payload as string || 'Cleanup failed';
      });

    // Load Analytics
    builder
      .addCase(loadOfflineAnalytics.fulfilled, (state, action) => {
        state.analytics = action.payload;
        state.error = null;
      })
      .addCase(loadOfflineAnalytics.rejected, (state, action) => {
        state.error = action.payload as string || 'Failed to load analytics';
      });

    // Emergency Mode
    builder
      .addCase(activateEmergencyMode.fulfilled, (state) => {
        // Emergency mode activated - update settings
        state.settings.autoDownload = true;
        state.settings.wifiOnlyDownload = false;
        state.error = null;
      })
      .addCase(activateEmergencyMode.rejected, (state, action) => {
        state.error = action.payload as string || 'Failed to activate emergency mode';
      });
  }
});

// Actions
export const {
  updateNetworkStatus,
  updateDownloadProgress,
  addDownloadError,
  removeDownloadError,
  addSyncError,
  clearSyncErrors,
  updateActiveSession,
  completeSession,
  removeActiveSession,
  updateStorageInfo,
  setDownloadNotificationsEnabled,
  clearError,
  setError,
  updateWeakAreas,
  markPackageAsDownloaded,
  removePackage,
  resetOfflineState
} = offlineSlice.actions;

// Selectors
export const selectNetworkStatus = (state: { offline: OfflineState }) => state.offline.networkStatus;
export const selectIsOnline = (state: { offline: OfflineState }) => state.offline.networkStatus.isConnected;
export const selectIsOfflineInitialized = (state: { offline: OfflineState }) => state.offline.isInitialized;
export const selectDownloadedPackages = (state: { offline: OfflineState }) => state.offline.downloadedPackages;
export const selectDownloadProgress = (state: { offline: OfflineState }) => state.offline.downloadProgress;
export const selectActiveSessions = (state: { offline: OfflineState }) => state.offline.activeSessions;
export const selectOfflineSettings = (state: { offline: OfflineState }) => state.offline.settings;
export const selectSyncInProgress = (state: { offline: OfflineState }) => state.offline.syncInProgress;
export const selectLastSyncTime = (state: { offline: OfflineState }) => state.offline.lastSyncTime;
export const selectOfflineAnalytics = (state: { offline: OfflineState }) => state.offline.analytics;
export const selectStorageInfo = (state: { offline: OfflineState }) => ({
  used: state.offline.totalStorageUsed,
  available: state.offline.availableStorage,
  total: state.offline.totalStorageUsed + state.offline.availableStorage
});
export const selectShowOfflineIndicator = (state: { offline: OfflineState }) => state.offline.showOfflineIndicator;
export const selectLowStorageWarning = (state: { offline: OfflineState }) => state.offline.lowStorageWarning;
export const selectOfflineError = (state: { offline: OfflineState }) => state.offline.error;
export const selectDownloadErrors = (state: { offline: OfflineState }) => state.offline.downloadErrors;
export const selectSyncErrors = (state: { offline: OfflineState }) => state.offline.syncErrors;

// Complex selectors
export const selectOfflineCapabilities = (state: { offline: OfflineState }) => {
  const packages = state.offline.downloadedPackages;
  const hasJambContent = packages.some(pkg => pkg.examType === 'JAMB');
  const hasWaecContent = packages.some(pkg => pkg.examType === 'WAEC');
  const hasNecoContent = packages.some(pkg => pkg.examType === 'NECO');

  return {
    canTakeJambQuiz: hasJambContent,
    canTakeWaecQuiz: hasWaecContent,
    canTakeNecoQuiz: hasNecoContent,
    totalOfflineQuestions: packages.reduce((sum, pkg) => sum + pkg.questions.length, 0),
    availableSubjects: [...new Set(packages.map(pkg => pkg.subject))]
  };
};

export const selectDownloadStatistics = (state: { offline: OfflineState }) => {
  const packages = state.offline.downloadedPackages;
  const progress = state.offline.downloadProgress;

  return {
    totalPackages: packages.length,
    downloadingPackages: progress.filter(p => p.status === 'downloading').length,
    completedPackages: progress.filter(p => p.status === 'completed').length,
    failedPackages: progress.filter(p => p.status === 'failed').length,
    totalDownloadProgress: progress.length > 0
      ? progress.reduce((sum, p) => sum + p.progress, 0) / progress.length
      : 0
  };
};

export default offlineSlice.reducer;