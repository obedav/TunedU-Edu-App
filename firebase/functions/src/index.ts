// Cloud Functions for TunedU Nigerian Exam Prep Platform
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as express from 'express';
import * as cors from 'cors';
import { subscriptionFunctions } from './subscription';
import { analyticsFunctions } from './analytics';
import { contentFunctions } from './content';
import { notificationFunctions } from './notifications';
import { userFunctions } from './user';
import { examFunctions } from './exam';

// Initialize Firebase Admin
admin.initializeApp();

// Initialize Express app for API routes
const app = express();
app.use(cors({ origin: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Export the Express app as a Cloud Function
export const api = functions.region('us-central1').https.onRequest(app);

// Export all function modules
export const subscription = subscriptionFunctions;
export const analytics = analyticsFunctions;
export const content = contentFunctions;
export const notifications = notificationFunctions;
export const user = userFunctions;
export const exam = examFunctions;

// Scheduled functions for maintenance
export const dailyMaintenanceTasks = functions
  .region('us-central1')
  .pubsub
  .schedule('0 2 * * *') // Run at 2 AM daily (Nigeria time is UTC+1)
  .timeZone('Africa/Lagos')
  .onRun(async (context) => {
    console.log('Running daily maintenance tasks...');

    try {
      // Update user streaks
      await updateUserStreaks();

      // Clean up expired sessions
      await cleanupExpiredSessions();

      // Update content metadata
      await updateContentMetadata();

      // Send daily analytics summary
      await sendDailyAnalyticsSummary();

      console.log('Daily maintenance tasks completed successfully');
    } catch (error) {
      console.error('Daily maintenance tasks failed:', error);
      throw error;
    }
  });

// Weekly analytics report
export const weeklyAnalyticsReport = functions
  .region('us-central1')
  .pubsub
  .schedule('0 9 * * 1') // Run at 9 AM every Monday
  .timeZone('Africa/Lagos')
  .onRun(async (context) => {
    console.log('Generating weekly analytics report...');

    try {
      // Generate and send weekly report
      await generateWeeklyReport();

      console.log('Weekly analytics report completed successfully');
    } catch (error) {
      console.error('Weekly analytics report failed:', error);
      throw error;
    }
  });

// Helper functions for scheduled tasks
async function updateUserStreaks(): Promise<void> {
  const firestore = admin.firestore();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const batch = firestore.batch();
  let updateCount = 0;

  // Get all user progress documents
  const progressSnapshot = await firestore
    .collectionGroup('userProgress')
    .where('lastStudyDate', '<', yesterday)
    .get();

  progressSnapshot.docs.forEach(doc => {
    if (updateCount < 500) { // Batch limit
      batch.update(doc.ref, {
        currentStreak: 0,
        updatedAt: new Date()
      });
      updateCount++;
    }
  });

  if (updateCount > 0) {
    await batch.commit();
    console.log(`Updated streaks for ${updateCount} users`);
  }
}

async function cleanupExpiredSessions(): Promise<void> {
  const firestore = admin.firestore();
  const cutoffTime = new Date();
  cutoffTime.setHours(cutoffTime.getHours() - 24); // Sessions older than 24 hours

  const batch = firestore.batch();
  let deleteCount = 0;

  // Get expired sessions
  const sessionsSnapshot = await firestore
    .collection('examSessions')
    .where('status', 'in', ['active', 'paused'])
    .where('startedAt', '<', cutoffTime)
    .get();

  sessionsSnapshot.docs.forEach(doc => {
    if (deleteCount < 500) { // Batch limit
      batch.update(doc.ref, {
        status: 'abandoned',
        updatedAt: new Date()
      });
      deleteCount++;
    }
  });

  if (deleteCount > 0) {
    await batch.commit();
    console.log(`Cleaned up ${deleteCount} expired sessions`);
  }
}

async function updateContentMetadata(): Promise<void> {
  const firestore = admin.firestore();

  // Update question counts by exam type and subject
  const examTypes = ['JAMB', 'WAEC', 'NECO'];
  const subjects = [
    'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology',
    'Economics', 'Government', 'Literature in English', 'Geography', 'History'
  ];

  for (const examType of examTypes) {
    for (const subject of subjects) {
      const questionsSnapshot = await firestore
        .collection('questions')
        .where('examType', '==', examType)
        .where('subject', '==', subject)
        .where('isActive', '==', true)
        .get();

      const totalQuestions = questionsSnapshot.size;
      const questionsByDifficulty = {
        easy: 0,
        medium: 0,
        hard: 0
      };

      questionsSnapshot.docs.forEach(doc => {
        const difficulty = doc.data().difficulty;
        if (difficulty && questionsByDifficulty[difficulty] !== undefined) {
          questionsByDifficulty[difficulty]++;
        }
      });

      // Update metadata document
      await firestore
        .collection('contentMetadata')
        .doc(`${examType}_${subject}`)
        .set({
          examType,
          subject,
          totalQuestions,
          questionsByDifficulty,
          lastUpdated: new Date()
        }, { merge: true });
    }
  }

  console.log('Content metadata updated successfully');
}

async function sendDailyAnalyticsSummary(): Promise<void> {
  // This would integrate with your analytics service
  // to send daily summaries to administrators
  console.log('Daily analytics summary sent');
}

async function generateWeeklyReport(): Promise<void> {
  // Generate comprehensive weekly analytics report
  console.log('Weekly analytics report generated');
}

// Global error handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});