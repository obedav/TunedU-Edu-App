// Subscription Management Cloud Functions for TunedU
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Nigerian Payment Providers Integration
interface PaymentProvider {
  name: 'paystack' | 'flutterwave' | 'google_play';
  webhookSecret: string;
  apiKey: string;
}

interface SubscriptionData {
  userId: string;
  plan: 'premium_monthly' | 'premium_yearly';
  status: 'active' | 'cancelled' | 'expired' | 'trial';
  amount: number;
  currency: 'NGN';
  paymentMethod: string;
  startDate: Date;
  endDate: Date;
  autoRenew: boolean;
  transactionId?: string;
}

// Create subscription after successful payment
export const createSubscription = functions
  .region('us-central1')
  .https
  .onCall(async (data, context) => {
    // Verify user authentication
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
    }

    const { plan, paymentProvider, transactionId, amount } = data;
    const userId = context.auth.uid;

    try {
      const firestore = admin.firestore();

      // Verify payment with provider
      const paymentVerified = await verifyPaymentWithProvider(
        paymentProvider,
        transactionId,
        amount
      );

      if (!paymentVerified) {
        throw new functions.https.HttpsError(
          'invalid-argument',
          'Payment verification failed'
        );
      }

      // Calculate subscription dates
      const startDate = new Date();
      const endDate = new Date();

      if (plan === 'premium_monthly') {
        endDate.setMonth(endDate.getMonth() + 1);
      } else if (plan === 'premium_yearly') {
        endDate.setFullYear(endDate.getFullYear() + 1);
      }

      // Create subscription document
      const subscriptionData: SubscriptionData = {
        userId,
        plan,
        status: 'active',
        amount,
        currency: 'NGN',
        paymentMethod: paymentProvider,
        startDate,
        endDate,
        autoRenew: true,
        transactionId
      };

      // Start transaction
      await firestore.runTransaction(async (transaction) => {
        const userRef = firestore.collection('users').doc(userId);
        const subscriptionRef = firestore.collection('subscriptions').doc(userId);

        // Update user document
        transaction.update(userRef, {
          isPremium: true,
          premiumExpiresAt: endDate,
          subscriptionPlan: plan,
          updatedAt: new Date()
        });

        // Create/update subscription document
        transaction.set(subscriptionRef, {
          ...subscriptionData,
          questionsRemaining: plan === 'premium_yearly' ? -1 : 10000, // Unlimited for yearly
          examAccess: ['JAMB', 'WAEC', 'NECO'],
          adFree: true,
          offlineAccess: true,
          detailedAnalytics: true,
          prioritySupport: true,
          createdAt: new Date(),
          updatedAt: new Date()
        });

        // Log subscription event
        transaction.create(firestore.collection('subscriptionEvents').doc(), {
          userId,
          eventType: 'subscription_created',
          plan,
          amount,
          transactionId,
          timestamp: new Date(),
          metadata: {
            paymentProvider,
            userAgent: context.rawRequest?.headers['user-agent'] || 'unknown'
          }
        });
      });

      // Send confirmation email/SMS
      await sendSubscriptionConfirmation(userId, plan, endDate);

      // Track analytics
      await trackSubscriptionEvent('subscription_created', userId, {
        plan,
        amount,
        paymentMethod: paymentProvider
      });

      return {
        success: true,
        subscriptionId: userId,
        expiresAt: endDate.toISOString()
      };

    } catch (error) {
      console.error('Subscription creation failed:', error);
      throw new functions.https.HttpsError(
        'internal',
        'Failed to create subscription'
      );
    }
  });

// Handle subscription cancellation
export const cancelSubscription = functions
  .region('us-central1')
  .https
  .onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated'
      );
    }

    const userId = context.auth.uid;
    const { reason, feedback } = data;

    try {
      const firestore = admin.firestore();

      await firestore.runTransaction(async (transaction) => {
        const subscriptionRef = firestore.collection('subscriptions').doc(userId);
        const subscriptionDoc = await transaction.get(subscriptionRef);

        if (!subscriptionDoc.exists) {
          throw new functions.https.HttpsError(
            'not-found',
            'No active subscription found'
          );
        }

        const subscriptionData = subscriptionDoc.data() as SubscriptionData;

        // Update subscription status
        transaction.update(subscriptionRef, {
          status: 'cancelled',
          autoRenew: false,
          cancelledAt: new Date(),
          cancellationReason: reason,
          cancellationFeedback: feedback,
          updatedAt: new Date()
        });

        // Note: Keep premium access until expiration date
        // Don't immediately revoke access to avoid user frustration

        // Log cancellation event
        transaction.create(firestore.collection('subscriptionEvents').doc(), {
          userId,
          eventType: 'subscription_cancelled',
          plan: subscriptionData.plan,
          reason,
          feedback,
          timestamp: new Date(),
          remainingDays: Math.ceil(
            (subscriptionData.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
          )
        });
      });

      // Send cancellation confirmation
      await sendCancellationConfirmation(userId, reason);

      // Track analytics
      await trackSubscriptionEvent('subscription_cancelled', userId, {
        reason,
        feedback: feedback || 'none'
      });

      return { success: true };

    } catch (error) {
      console.error('Subscription cancellation failed:', error);
      throw new functions.https.HttpsError(
        'internal',
        'Failed to cancel subscription'
      );
    }
  });

// Check and update expired subscriptions (scheduled function)
export const processExpiredSubscriptions = functions
  .region('us-central1')
  .pubsub
  .schedule('0 1 * * *') // Run at 1 AM daily
  .timeZone('Africa/Lagos')
  .onRun(async (context) => {
    const firestore = admin.firestore();
    const now = new Date();

    try {
      // Get all expired subscriptions
      const expiredSubscriptions = await firestore
        .collection('subscriptions')
        .where('endDate', '<=', now)
        .where('status', '==', 'active')
        .get();

      const batch = firestore.batch();
      let processedCount = 0;

      for (const doc of expiredSubscriptions.docs) {
        const subscriptionData = doc.data() as SubscriptionData;
        const subscriptionRef = doc.ref;
        const userRef = firestore.collection('users').doc(subscriptionData.userId);

        // Update subscription status
        batch.update(subscriptionRef, {
          status: 'expired',
          updatedAt: now
        });

        // Update user premium status
        batch.update(userRef, {
          isPremium: false,
          premiumExpiresAt: null,
          subscriptionPlan: null,
          updatedAt: now
        });

        // Log expiration event
        batch.create(firestore.collection('subscriptionEvents').doc(), {
          userId: subscriptionData.userId,
          eventType: 'subscription_expired',
          plan: subscriptionData.plan,
          timestamp: now
        });

        processedCount++;

        // Send expiration notification
        await sendExpirationNotification(subscriptionData.userId, subscriptionData.plan);

        // Commit batch every 500 operations
        if (processedCount % 500 === 0) {
          await batch.commit();
        }
      }

      // Commit remaining operations
      if (processedCount % 500 !== 0) {
        await batch.commit();
      }

      console.log(`Processed ${processedCount} expired subscriptions`);

    } catch (error) {
      console.error('Failed to process expired subscriptions:', error);
      throw error;
    }
  });

// Handle payment webhook from Nigerian payment providers
export const handlePaymentWebhook = functions
  .region('us-central1')
  .https
  .onRequest(async (req, res) => {
    const provider = req.query.provider as 'paystack' | 'flutterwave';

    if (!provider || !['paystack', 'flutterwave'].includes(provider)) {
      return res.status(400).json({ error: 'Invalid payment provider' });
    }

    try {
      // Verify webhook signature
      const isValid = await verifyWebhookSignature(req, provider);

      if (!isValid) {
        console.error('Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }

      const event = req.body;

      // Process based on event type
      switch (event.event) {
        case 'charge.success':
        case 'transaction.success':
          await handleSuccessfulPayment(event.data, provider);
          break;

        case 'charge.failed':
        case 'transaction.failed':
          await handleFailedPayment(event.data, provider);
          break;

        case 'subscription.create':
          await handleSubscriptionWebhook(event.data, 'created', provider);
          break;

        case 'subscription.cancel':
          await handleSubscriptionWebhook(event.data, 'cancelled', provider);
          break;

        default:
          console.log(`Unhandled webhook event: ${event.event}`);
      }

      res.status(200).json({ success: true });

    } catch (error) {
      console.error('Webhook processing failed:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

// Helper functions
async function verifyPaymentWithProvider(
  provider: string,
  transactionId: string,
  amount: number
): Promise<boolean> {
  // Implementation would depend on the specific payment provider
  // For now, return true for demo purposes
  console.log(`Verifying payment with ${provider}: ${transactionId} - ${amount} NGN`);
  return true;
}

async function verifyWebhookSignature(
  req: functions.Request,
  provider: 'paystack' | 'flutterwave'
): Promise<boolean> {
  // Implementation would verify the webhook signature
  // using the provider's specific method
  console.log(`Verifying webhook signature for ${provider}`);
  return true;
}

async function handleSuccessfulPayment(
  paymentData: any,
  provider: 'paystack' | 'flutterwave'
): Promise<void> {
  console.log(`Processing successful payment from ${provider}:`, paymentData);

  // Extract necessary data and create/update subscription
  // This would be implemented based on the specific webhook payload structure
}

async function handleFailedPayment(
  paymentData: any,
  provider: 'paystack' | 'flutterwave'
): Promise<void> {
  console.log(`Processing failed payment from ${provider}:`, paymentData);

  // Log the failed payment and notify relevant parties
}

async function handleSubscriptionWebhook(
  subscriptionData: any,
  action: 'created' | 'cancelled',
  provider: 'paystack' | 'flutterwave'
): Promise<void> {
  console.log(`Processing subscription ${action} from ${provider}:`, subscriptionData);

  // Handle subscription lifecycle events
}

async function sendSubscriptionConfirmation(
  userId: string,
  plan: string,
  expiresAt: Date
): Promise<void> {
  // Send confirmation via email/SMS
  console.log(`Sending subscription confirmation to user ${userId} for plan ${plan}`);
}

async function sendCancellationConfirmation(
  userId: string,
  reason: string
): Promise<void> {
  // Send cancellation confirmation
  console.log(`Sending cancellation confirmation to user ${userId}, reason: ${reason}`);
}

async function sendExpirationNotification(
  userId: string,
  plan: string
): Promise<void> {
  // Send expiration notification
  console.log(`Sending expiration notification to user ${userId} for plan ${plan}`);
}

async function trackSubscriptionEvent(
  eventType: string,
  userId: string,
  metadata: any
): Promise<void> {
  // Track subscription analytics
  console.log(`Tracking subscription event: ${eventType} for user ${userId}`, metadata);
}

// Export all subscription functions
export const subscriptionFunctions = {
  createSubscription,
  cancelSubscription,
  processExpiredSubscriptions,
  handlePaymentWebhook
};