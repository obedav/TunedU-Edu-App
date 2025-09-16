# TunedU Firebase Setup Guide
Complete Firebase Configuration for Nigerian Multi-Exam Platform

## Overview
This guide provides step-by-step instructions for setting up Firebase services for TunedU, a comprehensive Nigerian exam preparation platform supporting JAMB, WAEC, and NECO examinations.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Firebase Project Setup](#firebase-project-setup)
3. [Authentication Configuration](#authentication-configuration)
4. [Firestore Database Setup](#firestore-database-setup)
5. [Firebase Analytics Setup](#firebase-analytics-setup)
6. [Remote Config Setup](#remote-config-setup)
7. [Cloud Functions Deployment](#cloud-functions-deployment)
8. [Security Rules Configuration](#security-rules-configuration)
9. [Nigerian Market Optimizations](#nigerian-market-optimizations)
10. [Testing and Validation](#testing-and-validation)
11. [Production Deployment](#production-deployment)

## Prerequisites

### Required Accounts
- Google/Firebase Account
- Nigerian Payment Provider Accounts:
  - Paystack (primary)
  - Flutterwave (secondary)
- SendGrid Account (for emails)
- Node.js 18+ installed locally

### Required Information
- App package name: `com.tunedu`
- Nigerian business registration details
- Bank account for payment processing
- SSL certificate for custom domain (optional)

## Firebase Project Setup

### 1. Create Firebase Project
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Create new project (or use existing: tunedu-nigeria)
firebase projects:create tunedu-nigeria

# Set project as default
firebase use tunedu-nigeria
```

### 2. Enable Required Services
In Firebase Console (https://console.firebase.google.com):

1. **Authentication**: Enable Email/Password and Anonymous providers
2. **Firestore Database**: Create in production mode
3. **Analytics**: Enable with enhanced data retention
4. **Remote Config**: Initialize with default values
5. **Cloud Functions**: Enable with Blaze plan
6. **Cloud Storage**: Enable for file uploads
7. **Crashlytics**: Enable for error reporting

### 3. Configure Android App
```bash
# Add Android app to Firebase project
# Package name: com.tunedu
# Download google-services.json to android/app/
```

## Authentication Configuration

### 1. Enable Authentication Providers
```javascript
// In Firebase Console > Authentication > Sign-in method
// Enable:
- Email/Password (primary for students)
- Anonymous (guest mode)
- Google (optional, for quick signup)
```

### 2. Configure Email Templates
```javascript
// Customize email templates in Firebase Console
// Templates to customize:
- Email verification
- Password reset
- Email address change
```

### 3. Nigerian-Specific Settings
```javascript
// In Authentication > Settings
{
  "authorized_domains": [
    "tunedu.ng",
    "app.tunedu.ng",
    "localhost" // for development
  ],
  "user_actions": {
    "email_verification_required": true,
    "password_reset_enabled": true
  }
}
```

## Firestore Database Setup

### 1. Database Structure
```javascript
// Collections to create:
/users/{userId}                    // User profiles
/questions/{questionId}            // Exam questions
/examSessions/{sessionId}          // User exam sessions
/userProgress/{userId}_{examType}  // Learning progress
/subscriptions/{userId}            // Premium subscriptions
/subscriptionEvents/{eventId}      // Subscription audit log
/contentMetadata/{examType}_{subject} // Question statistics
/analyticsEvents/{eventId}         // User behavior tracking
/feedback/{feedbackId}             // User feedback
/admins/{adminId}                  // Admin users
/leaderboards/{leaderboardId}      // Competition rankings
/achievements/{achievementId}      // User achievements
/studyGroups/{groupId}             // Collaborative learning
/notifications/{notificationId}    // Push notifications
```

### 2. Initial Data Population
```bash
# Create initial admin user
firebase firestore:set admins/YOUR_UID '{
  "email": "admin@tunedu.ng",
  "role": "super_admin",
  "permissions": ["read", "write", "delete", "analytics"],
  "createdAt": "2024-01-01T00:00:00Z"
}'

# Import sample questions (prepare JSON file)
firebase firestore:import sample-questions.json
```

### 3. Indexes Configuration
```javascript
// Create composite indexes in Firebase Console
// Required indexes:
- questions: examType, subject, isActive, difficulty
- examSessions: userId, status, startedAt
- userProgress: userId, examType, updatedAt
- analyticsEvents: userId, eventType, timestamp
```

## Firebase Analytics Setup

### 1. Enable Enhanced Analytics
```javascript
// In Firebase Console > Analytics
{
  "data_retention": "14_months",
  "google_signals": true,
  "enhanced_measurement": {
    "page_views": true,
    "scrolls": true,
    "outbound_clicks": true,
    "site_search": true,
    "video_engagement": true,
    "file_downloads": true
  }
}
```

### 2. Custom Events Configuration
```javascript
// Key events to track (already implemented in analyticsService.ts):
- exam_started
- question_answered
- exam_completed
- subscription_purchased
- university_goal_set
- weakness_identified
- language_changed
- ad_interaction
```

### 3. Nigerian Market Custom Dimensions
```javascript
// Create custom dimensions:
1. exam_type (JAMB, WAEC, NECO)
2. user_state (Nigerian state)
3. target_university
4. subscription_status
5. preferred_language
```

## Remote Config Setup

### 1. Initialize Remote Config
```bash
# Deploy remote config with default values
firebase deploy --only remoteconfig
```

### 2. Key Parameters (already configured in remoteConfigService.ts)
```javascript
// Nigerian Exam Configuration
{
  "jamb_enabled": true,
  "jamb_questions_per_subject": 45,
  "jamb_time_limit": 120,
  "jamb_passing_score": 180,
  "jamb_registration_fee": 4700,

  "waec_enabled": true,
  "waec_questions_per_subject": 50,
  "waec_time_limit": 45,
  "waec_registration_fee": 16500,

  "neco_enabled": true,
  "neco_questions_per_subject": 60,
  "neco_time_limit": 60,
  "neco_registration_fee": 14500,

  // Pricing in Nigerian Naira
  "premium_price_monthly": 2500,
  "premium_price_yearly": 25000,
  "premium_discount_yearly": 15,

  // Feature flags
  "feature_flags": {
    "multiLanguageQuestions": false,
    "aiBasedRecommendations": false,
    "socialLogin": true,
    "gameification": true
  }
}
```

### 3. Conditions and Targeting
```javascript
// Create conditions for:
- Nigerian users (country == NG)
- Beta testers (user in audience "beta_testers")
- Premium users (user property "subscription_status" == "premium")
- Different app versions
```

## Cloud Functions Deployment

### 1. Setup Functions Environment
```bash
cd firebase/functions
npm install

# Set environment variables
firebase functions:config:set paystack.secret_key="YOUR_PAYSTACK_SECRET"
firebase functions:config:set flutterwave.secret_key="YOUR_FLUTTERWAVE_SECRET"
firebase functions:config:set sendgrid.api_key="YOUR_SENDGRID_API_KEY"
```

### 2. Deploy Functions
```bash
# Deploy all functions
firebase deploy --only functions

# Deploy specific function
firebase deploy --only functions:subscription
```

### 3. Nigerian Payment Integration
```javascript
// Paystack Configuration (primary)
{
  "public_key": "pk_live_xxx", // Use test key for development
  "secret_key": "sk_live_xxx", // Store in Firebase config
  "webhook_url": "https://us-central1-tunedu-nigeria.cloudfunctions.net/handlePaymentWebhook?provider=paystack"
}

// Flutterwave Configuration (secondary)
{
  "public_key": "FLWPUBK_xxx",
  "secret_key": "FLWSECK_xxx", // Store in Firebase config
  "webhook_url": "https://us-central1-tunedu-nigeria.cloudfunctions.net/handlePaymentWebhook?provider=flutterwave"
}
```

## Security Rules Configuration

### 1. Deploy Security Rules
```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Test rules locally
firebase emulators:start --only firestore
```

### 2. Key Security Features
- **User Data Protection**: Users can only access their own data
- **Nigerian Validation**: State and language validation
- **Premium Content**: Subscription-based access control
- **Rate Limiting**: Prevent abuse and spam
- **Admin Controls**: Separate admin permissions

### 3. Testing Security Rules
```bash
# Install emulator suite
npm install -g @firebase/rules-unit-testing

# Run security rule tests
npm test
```

## Nigerian Market Optimizations

### 1. Network Optimization
```javascript
// Configure for Nigerian network conditions
{
  "firestore_offline_persistence": true,
  "analytics_collection_deferred": true,
  "remote_config_fetch_interval": 3600000, // 1 hour
  "image_compression_quality": 80,
  "batch_size_questions": 20,
  "max_concurrent_downloads": 3
}
```

### 2. Language Support
```javascript
// Supported Nigerian languages
{
  "supported_languages": ["en", "ha", "ig", "yo"],
  "default_language": "en",
  "fallback_language": "en"
}
```

### 3. Currency and Pricing
```javascript
// Nigerian Naira pricing
{
  "currency": "NGN",
  "payment_providers": ["paystack", "flutterwave"],
  "tax_rate": 0.075, // 7.5% VAT in Nigeria
  "student_discount": 0.15 // 15% student discount
}
```

### 4. Exam Calendar Integration
```javascript
// Nigerian academic calendar
{
  "jamb_schedule": {
    "registration": "January - February",
    "examination": "April - May",
    "results": "May - June"
  },
  "waec_schedule": {
    "registration": "December - February",
    "examination": "May - June",
    "results": "July - August"
  },
  "neco_schedule": {
    "registration": "February - March",
    "examination": "June - July",
    "results": "August - September"
  }
}
```

## Testing and Validation

### 1. Local Testing
```bash
# Start Firebase emulators
firebase emulators:start --import=./seed-data --export-on-exit

# Test authentication flow
# Test question fetching
# Test subscription flow
# Test analytics events
```

### 2. Nigerian User Testing
```javascript
// Test scenarios:
- Lagos user with poor network
- Kano user with Hausa language preference
- Student with limited data plan
- Premium user with offline access
- JAMB candidate preparing for UTME
```

### 3. Performance Testing
```bash
# Load testing for Nigerian traffic patterns
- Peak hours: 6-9 PM WAT
- Weekend study sessions
- Exam period traffic spikes
- Network interruption recovery
```

## Production Deployment

### 1. Environment Configuration
```bash
# Production project setup
firebase use tunedu-nigeria

# Set production environment variables
firebase functions:config:set environment="production"
firebase functions:config:set paystack.secret_key="LIVE_KEY"
firebase functions:config:set domain="tunedu.ng"
```

### 2. Monitoring Setup
```javascript
// Enable monitoring in Firebase Console:
- Performance Monitoring
- Crashlytics
- App Distribution
- Test Lab (for device testing)
```

### 3. Backup and Recovery
```bash
# Set up automated backups
firebase firestore:backup gs://tunedu-nigeria-backups

# Schedule daily backups
gcloud scheduler jobs create http daily-backup \
  --schedule="0 2 * * *" \
  --uri="https://us-central1-tunedu-nigeria.cloudfunctions.net/backup" \
  --time-zone="Africa/Lagos"
```

### 4. Nigerian Compliance
```javascript
// Ensure compliance with:
- Nigerian Data Protection Regulation (NDPR)
- Central Bank of Nigeria (CBN) guidelines
- Nigerian Communications Commission (NCC) requirements

// Required disclosures:
- Data collection and usage
- Payment processing terms
- Student privacy protection
- Parental consent for minors
```

## Maintenance and Updates

### 1. Regular Tasks
```bash
# Weekly maintenance (automated via Cloud Functions)
- Update user streaks
- Clean expired sessions
- Update content metadata
- Generate analytics reports

# Monthly tasks
- Review and update question banks
- Analyze user feedback
- Update university cut-off scores
- Review pricing and discounts
```

### 2. Content Management
```javascript
// Question bank management:
- Monthly content reviews
- Accuracy validation by subject matter experts
- Nigerian curriculum alignment updates
- Multi-language content expansion
```

### 3. Security Audits
```bash
# Quarterly security reviews
- Security rules validation
- Payment processing security
- User data protection compliance
- Penetration testing
```

## Support and Documentation

### 1. User Support
```javascript
// Support channels:
{
  "whatsapp": "+234-813-555-0123",
  "email": "support@tunedu.ng",
  "help_center": "https://help.tunedu.ng",
  "community_forum": "https://community.tunedu.ng"
}
```

### 2. Developer Resources
```bash
# Documentation:
- API documentation
- SDK integration guides
- Nigerian market best practices
- Performance optimization guides
```

### 3. Community Engagement
```javascript
// Nigerian education community:
- Teacher partnerships
- Student ambassador program
- University collaboration
- Ministry of Education alignment
```

## Conclusion

This Firebase setup provides a comprehensive foundation for TunedU's multi-exam platform, optimized specifically for the Nigerian education market. The configuration supports:

- **Scalable Architecture**: Handles millions of Nigerian students
- **Offline Capability**: Works with poor network conditions
- **Multi-Exam Support**: JAMB, WAEC, and NECO integration
- **Local Payment**: Paystack and Flutterwave integration
- **Cultural Adaptation**: Multi-language support and local preferences
- **Compliance**: Nigerian data protection and financial regulations

For questions or support, contact the TunedU technical team at dev@tunedu.ng.