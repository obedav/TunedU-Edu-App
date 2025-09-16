# TunedU - Nigerian Exam Prep App Setup Guide

## Project Overview
TunedU is a comprehensive Nigerian exam preparation app covering JAMB, WAEC, and NECO examinations. The app is built with React Native and TypeScript, optimized for Android-first development targeting the Nigerian market.

## Architecture
- **Frontend**: React Native with TypeScript
- **State Management**: Redux Toolkit with Redux Persist
- **Navigation**: React Navigation v7
- **Backend Services**: Firebase (Auth, Firestore, Analytics, Crashlytics)
- **Offline Storage**: AsyncStorage
- **Monetization**: Google AdMob
- **Target Platform**: Android-first (with iOS support)

## Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── common/         # Generic components
│   └── exam/           # Exam-specific components
├── screens/            # Screen components
│   ├── auth/           # Authentication screens
│   ├── dashboard/      # Dashboard screens
│   ├── exams/          # Exam-related screens
│   │   ├── jamb/       # JAMB-specific screens
│   │   ├── waec/       # WAEC-specific screens
│   │   ├── neco/       # NECO-specific screens
│   │   └── shared/     # Shared exam screens
│   ├── profile/        # User profile screens
│   ├── results/        # Results and analytics
│   └── settings/       # App settings
├── navigation/         # Navigation configuration
├── services/           # External services
│   ├── firebase/       # Firebase services
│   ├── storage/        # Local storage utilities
│   ├── analytics/      # Analytics services
│   └── admob/          # AdMob integration
├── store/              # Redux store configuration
│   ├── slices/         # Redux slices
│   └── middleware/     # Custom middleware
├── utils/              # Utility functions
├── types/              # TypeScript type definitions
├── constants/          # App constants
└── hooks/              # Custom React hooks

assets/
├── images/             # Image assets
├── icons/              # Icon assets
└── fonts/              # Custom fonts

data/
├── questions/          # Exam questions database
└── syllabus/           # Exam syllabi
```

## Nigerian Market Optimizations

### 1. Localization Support
- Multi-language support: English, Hausa, Igbo, Yoruba
- Nigerian phone number validation and formatting
- Local currency formatting (NGN)
- Nigerian states and universities database

### 2. Educational Content
- **JAMB**: 180 questions, 2 hours, 4 subjects
- **WAEC**: 50 questions per subject, 45 minutes
- **NECO**: 60 questions per subject, 1 hour
- Complete subject coverage including Nigerian languages

### 3. Performance Optimizations
- International JSC variant for better localization support
- Offline-first architecture for poor network conditions
- Data compression and WiFi-only downloads
- Reduced APK size for low-storage devices

## Setup Instructions

### 1. Prerequisites
- Node.js >= 20.19.4
- React Native CLI
- Android Studio
- Java JDK 11+
- Android SDK

### 2. Firebase Configuration
1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication, Firestore, Analytics, and Crashlytics
3. Download `google-services.json` for Android
4. Place it in `android/app/google-services.json`
5. Update `src/services/firebase/config.ts` with your Firebase config

### 3. AdMob Setup
1. Create AdMob account and app
2. Update `src/services/firebase/config.ts` with your AdMob IDs
3. Use test IDs during development

### 4. Installation
```bash
# Install dependencies
npm install

# Install iOS pods (if targeting iOS)
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### 5. Android Configuration
The project is optimized for Android with:
- International JSC variant for better i18n support
- Nigerian market-specific permissions
- Optimized build configuration

## Development Workflow

### 1. State Management
- Use Redux Toolkit for global state
- Redux Persist for offline capability
- Separate slices for auth, exams, progress, and settings

### 2. Exam Flow
1. Select exam type (JAMB/WAEC/NECO)
2. Choose subjects
3. Start exam session
4. Answer questions with timer
5. Submit and view results
6. Track progress over time

### 3. Nigerian Features
- Academic year calculation
- Exam calendar integration
- Nigerian greetings by time of day
- Local university recommendations

## Key Features

### Authentication
- Email/password authentication
- Google Sign-In integration
- User profile management

### Exam Features
- Timed practice tests
- Subject-wise practice
- Progress tracking
- Performance analytics
- Offline question access

### Nigerian Market Features
- Multi-language support
- Local currency and phone formatting
- Nigerian academic calendar
- State and university data

### Monetization
- Banner ads between questions
- Interstitial ads after exam completion
- Rewarded ads for hints/explanations
- Premium subscription for ad-free experience

## Next Steps

1. **Content Creation**
   - Add exam questions to Firestore
   - Create subject-wise question banks
   - Add explanations and references

2. **UI/UX Development**
   - Implement material design components
   - Add loading states and error handling
   - Create responsive layouts

3. **Testing**
   - Unit tests for utilities and services
   - Integration tests for exam flow
   - E2E tests for critical paths

4. **Deployment**
   - Set up CI/CD pipeline
   - Configure code signing for releases
   - Submit to Google Play Store

5. **Marketing**
   - Nigerian educational influencer partnerships
   - Social media integration
   - Referral program implementation

## Firebase Collections Structure

### Users
```javascript
{
  uid: string,
  email: string,
  displayName: string,
  phoneNumber: string,
  state: string,
  targetUniversity: string,
  examTypes: ['JAMB', 'WAEC', 'NECO'],
  createdAt: timestamp,
  lastActiveAt: timestamp
}
```

### Questions
```javascript
{
  id: string,
  examType: 'JAMB' | 'WAEC' | 'NECO',
  subject: string,
  question: string,
  options: string[],
  correctAnswer: number,
  explanation: string,
  year: number,
  difficulty: 'easy' | 'medium' | 'hard',
  topic: string,
  createdAt: timestamp
}
```

### ExamResults
```javascript
{
  id: string,
  userId: string,
  examType: string,
  subjects: string[],
  score: number,
  totalQuestions: number,
  timeSpent: number,
  answers: UserAnswer[],
  completedAt: timestamp
}
```

## Contributing
1. Follow TypeScript strict mode
2. Use conventional commit messages
3. Add tests for new features
4. Update documentation
5. Consider Nigerian user experience