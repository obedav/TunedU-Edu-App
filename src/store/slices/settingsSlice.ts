import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface SettingsState {
  theme: 'light' | 'dark' | 'auto';
  language: 'en' | 'ha' | 'ig' | 'yo'; // English, Hausa, Igbo, Yoruba
  notifications: {
    studyReminders: boolean;
    examUpdates: boolean;
    achievements: boolean;
    marketing: boolean;
  };
  accessibility: {
    fontSize: 'small' | 'medium' | 'large' | 'xlarge';
    highContrast: boolean;
    reduceMotion: boolean;
    voiceOver: boolean;
  };
  exam: {
    showExplanations: boolean;
    autoSubmit: boolean;
    soundEffects: boolean;
    vibration: boolean;
    reviewMode: 'immediate' | 'end' | 'never';
  };
  dataUsage: {
    downloadOnWifiOnly: boolean;
    compressImages: boolean;
    offlineMode: boolean;
  };
  privacy: {
    shareAnalytics: boolean;
    personalizedAds: boolean;
    dataCollection: boolean;
  };
}

const initialState: SettingsState = {
  theme: 'auto',
  language: 'en',
  notifications: {
    studyReminders: true,
    examUpdates: true,
    achievements: true,
    marketing: false,
  },
  accessibility: {
    fontSize: 'medium',
    highContrast: false,
    reduceMotion: false,
    voiceOver: false,
  },
  exam: {
    showExplanations: true,
    autoSubmit: false,
    soundEffects: true,
    vibration: true,
    reviewMode: 'end',
  },
  dataUsage: {
    downloadOnWifiOnly: true,
    compressImages: true,
    offlineMode: false,
  },
  privacy: {
    shareAnalytics: true,
    personalizedAds: false,
    dataCollection: true,
  },
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateTheme: (state, action: PayloadAction<SettingsState['theme']>) => {
      state.theme = action.payload;
    },

    updateLanguage: (state, action: PayloadAction<SettingsState['language']>) => {
      state.language = action.payload;
    },

    updateNotifications: (state, action: PayloadAction<Partial<SettingsState['notifications']>>) => {
      state.notifications = { ...state.notifications, ...action.payload };
    },

    updateAccessibility: (state, action: PayloadAction<Partial<SettingsState['accessibility']>>) => {
      state.accessibility = { ...state.accessibility, ...action.payload };
    },

    updateExamSettings: (state, action: PayloadAction<Partial<SettingsState['exam']>>) => {
      state.exam = { ...state.exam, ...action.payload };
    },

    updateDataUsage: (state, action: PayloadAction<Partial<SettingsState['dataUsage']>>) => {
      state.dataUsage = { ...state.dataUsage, ...action.payload };
    },

    updatePrivacy: (state, action: PayloadAction<Partial<SettingsState['privacy']>>) => {
      state.privacy = { ...state.privacy, ...action.payload };
    },

    resetSettings: () => initialState,
  },
});

export const {
  updateTheme,
  updateLanguage,
  updateNotifications,
  updateAccessibility,
  updateExamSettings,
  updateDataUsage,
  updatePrivacy,
  resetSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;