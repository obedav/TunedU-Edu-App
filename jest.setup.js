import 'react-native-gesture-handler/jestSetup';
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// Mock React Native modules
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    Platform: {
      ...RN.Platform,
      OS: 'ios',
      select: jest.fn((dict) => dict.ios),
    },
    Dimensions: {
      get: jest.fn(() => ({ width: 375, height: 667 })),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    },
    NetInfo: {
      isConnected: {
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        fetch: jest.fn(() => Promise.resolve(true)),
      },
    },
  };
});

// Mock Firebase
jest.mock('@react-native-firebase/app', () => ({
  utils: () => ({
    FilePath: {
      MAIN_BUNDLE: 'MAIN_BUNDLE',
    },
  }),
}));

jest.mock('@react-native-firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
  currentUser: null,
}));

jest.mock('@react-native-firebase/firestore', () => ({
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      set: jest.fn(),
      get: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      onSnapshot: jest.fn(),
    })),
    add: jest.fn(),
    where: jest.fn(() => ({
      get: jest.fn(),
      onSnapshot: jest.fn(),
    })),
    orderBy: jest.fn(() => ({
      get: jest.fn(),
      limit: jest.fn(() => ({
        get: jest.fn(),
      })),
    })),
  })),
  FieldValue: {
    serverTimestamp: jest.fn(),
    increment: jest.fn(),
    arrayUnion: jest.fn(),
    arrayRemove: jest.fn(),
  },
}));

// Mock AdMob
jest.mock('react-native-google-mobile-ads', () => ({
  TestIds: {
    BANNER: 'test-banner',
    INTERSTITIAL: 'test-interstitial',
    REWARDED: 'test-rewarded',
  },
  BannerAd: 'BannerAd',
  InterstitialAd: {
    createForAdRequest: jest.fn(() => ({
      addAdEventListener: jest.fn(),
      load: jest.fn(),
      show: jest.fn(),
    })),
  },
  RewardedAd: {
    createForAdRequest: jest.fn(() => ({
      addAdEventListener: jest.fn(),
      load: jest.fn(),
      show: jest.fn(),
    })),
  },
  AdEventType: {
    LOADED: 'loaded',
    ERROR: 'error',
    OPENED: 'opened',
    CLOSED: 'closed',
    CLICKED: 'clicked',
    IMPRESSION: 'impression',
    REWARDED: 'rewarded',
  },
  BannerAdSize: {
    BANNER: 'BANNER',
    FULL_BANNER: 'FULL_BANNER',
    LARGE_BANNER: 'LARGE_BANNER',
    MEDIUM_RECTANGLE: 'MEDIUM_RECTANGLE',
    SMART_BANNER: 'SMART_BANNER',
  },
}));

// Mock Navigation
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      dispatch: jest.fn(),
      setOptions: jest.fn(),
      isFocused: jest.fn(() => true),
    }),
    useRoute: () => ({
      params: {},
      key: 'test-route',
      name: 'TestScreen',
    }),
    useNavigationState: jest.fn(),
    useFocusEffect: jest.fn(),
  };
});

// Mock Redux Persist
jest.mock('redux-persist', () => {
  const real = jest.requireActual('redux-persist');
  return {
    ...real,
    persistReducer: jest.fn().mockImplementation((config, reducers) => reducers),
    persistStore: jest.fn(() => ({
      purge: jest.fn(),
      flush: jest.fn(),
      pause: jest.fn(),
      persist: jest.fn(),
    })),
  };
});

// Global test helpers
global.testHelpers = {
  createMockUser: (overrides = {}) => ({
    uid: 'test-user-id',
    email: 'test@example.com',
    displayName: 'Test User',
    subscription: {
      tier: 'free',
      exams: ['JAMB'],
      features: ['basic_practice'],
    },
    preferences: {
      primaryExam: 'JAMB',
      subjects: ['Mathematics', 'English Language'],
    },
    progress: {
      totalSessions: 10,
      averageScore: 75,
      timeSpent: 3600,
    },
    ...overrides,
  }),

  createMockQuestion: (examType = 'JAMB', subject = 'Mathematics', overrides = {}) => ({
    id: `question-${Date.now()}`,
    examTypes: [examType],
    subject,
    topic: 'Algebra',
    difficulty: 'medium',
    format: 'multiple_choice',
    questionText: 'What is 2 + 2?',
    options: ['2', '3', '4', '5'],
    correctAnswer: '4',
    explanation: 'Basic addition: 2 + 2 = 4',
    year: 2023,
    tags: ['arithmetic', 'basic'],
    bloomsLevel: 'remember',
    estimatedTime: 60,
    marks: 1,
    lastUpdated: new Date(),
    version: 1,
    adaptations: {},
    ...overrides,
  }),

  createMockQuizSession: (examType = 'JAMB', overrides = {}) => ({
    id: `session-${Date.now()}`,
    examType,
    mode: 'practice',
    subject: 'Mathematics',
    questions: [global.testHelpers.createMockQuestion(examType)],
    startTime: new Date(),
    responses: [],
    status: 'active',
    duration: 3600,
    targetScore: 80,
    ...overrides,
  }),

  createMockSubscription: (tier = 'free', overrides = {}) => ({
    id: `sub-${Date.now()}`,
    tier,
    status: 'active',
    startDate: new Date(),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    features: tier === 'free' ? ['basic_practice'] : ['unlimited_practice', 'cross_exam'],
    examAccess: tier === 'free' ? ['JAMB'] : ['JAMB', 'WAEC', 'NECO'],
    payment: {
      provider: 'paystack',
      amount: tier === 'free' ? 0 : 2000,
      currency: 'NGN',
    },
    ...overrides,
  }),

  mockExamContent: {
    JAMB: {
      subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry'],
      totalQuestions: 180,
      duration: 180, // 3 hours
      format: 'multiple_choice',
    },
    WAEC: {
      subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology'],
      totalQuestions: 50,
      duration: 120, // 2 hours per subject
      format: 'multiple_choice_theory',
    },
    NECO: {
      subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology'],
      totalQuestions: 60,
      duration: 150, // 2.5 hours per subject
      format: 'multiple_choice_theory',
    },
  },

  waitFor: (condition, timeout = 5000) => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const check = () => {
        if (condition()) {
          resolve(true);
        } else if (Date.now() - startTime > timeout) {
          reject(new Error('Timeout waiting for condition'));
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  },
};

// Console error filtering for tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// Clear all mocks after each test
afterEach(() => {
  jest.clearAllMocks();
});