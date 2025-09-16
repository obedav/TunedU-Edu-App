import {
  SubscriptionPlan,
  PaymentRecord,
  PaymentProvider,
  UserSubscription
} from '../../types/subscription';
import { ExamType } from '../../types/exam';

export interface PaymentConfig {
  paystackPublicKey: string;
  flutterwavePublicKey: string;
  environment: 'test' | 'live';
}

export interface PaymentRequest {
  planId: string;
  userId: string;
  userEmail: string;
  userPhone?: string;
  selectedExams?: ExamType[]; // For single/dual exam plans
  referenceCode?: string;
  customAmount?: number;
}

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  reference?: string;
  paymentUrl?: string;
  error?: string;
  redirectUrl?: string;
}

export interface PaymentVerification {
  isValid: boolean;
  amount: number;
  currency: 'NGN';
  status: 'success' | 'failed' | 'pending';
  transactionId: string;
  reference: string;
  gatewayResponse?: any;
  customerDetails?: {
    email: string;
    phone?: string;
    name?: string;
  };
}

export class PaymentService {
  private static instance: PaymentService;
  private config: PaymentConfig;

  private constructor() {
    this.config = {
      paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || 'pk_test_default',
      flutterwavePublicKey: process.env.FLUTTERWAVE_PUBLIC_KEY || 'FLWPUBK_TEST_default',
      environment: (process.env.NODE_ENV === 'production') ? 'live' : 'test'
    };
  }

  static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  /**
   * Initialize payment for a subscription plan
   */
  async initiatePayment(
    plan: SubscriptionPlan,
    request: PaymentRequest,
    preferredProvider: PaymentProvider = 'paystack'
  ): Promise<PaymentResult> {
    try {
      // Validate request
      const validation = this.validatePaymentRequest(plan, request);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // Calculate final amount (including any discounts)
      const finalAmount = this.calculateFinalAmount(plan, request);

      // Generate unique reference
      const reference = this.generatePaymentReference(plan.id, request.userId);

      // Route to appropriate payment provider
      switch (preferredProvider) {
        case 'paystack':
          return await this.initiatePaystackPayment(plan, request, finalAmount, reference);

        case 'flutterwave':
          return await this.initiateFlutterwavePayment(plan, request, finalAmount, reference);

        case 'google_play':
          return await this.initiateGooglePlayPayment(plan, request, finalAmount);

        case 'apple_pay':
          return await this.initiateApplePayPayment(plan, request, finalAmount);

        default:
          return {
            success: false,
            error: 'Unsupported payment provider'
          };
      }

    } catch (error) {
      console.error('Payment initiation failed:', error);
      return {
        success: false,
        error: 'Payment initialization failed. Please try again.'
      };
    }
  }

  /**
   * Verify payment after completion
   */
  async verifyPayment(
    reference: string,
    provider: PaymentProvider
  ): Promise<PaymentVerification> {
    try {
      switch (provider) {
        case 'paystack':
          return await this.verifyPaystackPayment(reference);

        case 'flutterwave':
          return await this.verifyFlutterwavePayment(reference);

        case 'google_play':
          return await this.verifyGooglePlayPayment(reference);

        case 'apple_pay':
          return await this.verifyApplePayPayment(reference);

        default:
          return {
            isValid: false,
            amount: 0,
            currency: 'NGN',
            status: 'failed',
            transactionId: '',
            reference
          };
      }

    } catch (error) {
      console.error('Payment verification failed:', error);
      return {
        isValid: false,
        amount: 0,
        currency: 'NGN',
        status: 'failed',
        transactionId: '',
        reference
      };
    }
  }

  /**
   * Process subscription renewal
   */
  async processSubscriptionRenewal(
    subscription: UserSubscription,
    plan: SubscriptionPlan
  ): Promise<PaymentResult> {
    // Check if auto-renewal is enabled
    if (!subscription.autoRenew) {
      return {
        success: false,
        error: 'Auto-renewal is disabled'
      };
    }

    // Get last successful payment method
    const lastPayment = subscription.paymentHistory
      .filter(p => p.status === 'completed')
      .sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime())[0];

    if (!lastPayment) {
      return {
        success: false,
        error: 'No previous payment method found'
      };
    }

    // Create renewal payment request
    const renewalRequest: PaymentRequest = {
      planId: plan.id,
      userId: subscription.userId,
      userEmail: '', // Would get from user service
      referenceCode: `renewal_${subscription.id}`
    };

    return await this.initiatePayment(plan, renewalRequest, lastPayment.provider);
  }

  /**
   * Handle payment webhook from providers
   */
  async handlePaymentWebhook(
    provider: PaymentProvider,
    webhookData: any,
    signature: string
  ): Promise<{
    processed: boolean;
    subscriptionId?: string;
    error?: string;
  }> {
    try {
      // Verify webhook signature
      const isValidSignature = await this.verifyWebhookSignature(provider, webhookData, signature);

      if (!isValidSignature) {
        return {
          processed: false,
          error: 'Invalid webhook signature'
        };
      }

      // Process webhook based on provider
      switch (provider) {
        case 'paystack':
          return await this.processPaystackWebhook(webhookData);

        case 'flutterwave':
          return await this.processFlutterwaveWebhook(webhookData);

        default:
          return {
            processed: false,
            error: 'Unsupported provider'
          };
      }

    } catch (error) {
      console.error('Webhook processing failed:', error);
      return {
        processed: false,
        error: 'Webhook processing failed'
      };
    }
  }

  /**
   * Get payment history for user
   */
  async getPaymentHistory(userId: string): Promise<PaymentRecord[]> {
    try {
      // In a real implementation, this would fetch from database
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Failed to fetch payment history:', error);
      return [];
    }
  }

  /**
   * Process refund request
   */
  async processRefund(
    transactionId: string,
    provider: PaymentProvider,
    amount?: number,
    reason?: string
  ): Promise<{
    success: boolean;
    refundId?: string;
    error?: string;
  }> {
    try {
      switch (provider) {
        case 'paystack':
          return await this.processPaystackRefund(transactionId, amount, reason);

        case 'flutterwave':
          return await this.processFlutterwaveRefund(transactionId, amount, reason);

        default:
          return {
            success: false,
            error: 'Refunds not supported for this provider'
          };
      }

    } catch (error) {
      console.error('Refund processing failed:', error);
      return {
        success: false,
        error: 'Refund processing failed'
      };
    }
  }

  // Private implementation methods

  private validatePaymentRequest(plan: SubscriptionPlan, request: PaymentRequest): {
    isValid: boolean;
    error?: string;
  } {
    // Basic validation
    if (!request.userId || !request.userEmail) {
      return {
        isValid: false,
        error: 'User ID and email are required'
      };
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(request.userEmail)) {
      return {
        isValid: false,
        error: 'Invalid email format'
      };
    }

    // Plan-specific validation
    if (plan.tier === 'single_exam_premium' || plan.tier === 'dual_exam_bundle') {
      const requiredExams = plan.tier === 'single_exam_premium' ? 1 : 2;

      if (!request.selectedExams || request.selectedExams.length !== requiredExams) {
        return {
          isValid: false,
          error: `Please select exactly ${requiredExams} exam(s) for this plan`
        };
      }
    }

    // Amount validation
    if (request.customAmount && request.customAmount < plan.price) {
      return {
        isValid: false,
        error: 'Custom amount cannot be less than plan price'
      };
    }

    return { isValid: true };
  }

  private calculateFinalAmount(plan: SubscriptionPlan, request: PaymentRequest): number {
    let amount = request.customAmount || plan.price;

    // Apply special offers if available
    if (plan.specialOffers) {
      plan.specialOffers.forEach(offer => {
        if (offer.type === 'discount') {
          const discount = typeof offer.value === 'number' ? offer.value : 0;
          amount = amount * (1 - discount / 100);
        }
      });
    }

    // Apply referral discounts
    if (request.referenceCode && this.isValidReferralCode(request.referenceCode)) {
      amount = amount * 0.9; // 10% referral discount
    }

    return Math.round(amount * 100) / 100; // Round to 2 decimal places
  }

  private generatePaymentReference(planId: string, userId: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `TU_${planId}_${userId}_${timestamp}_${random}`.substring(0, 50);
  }

  // Paystack implementation
  private async initiatePaystackPayment(
    plan: SubscriptionPlan,
    request: PaymentRequest,
    amount: number,
    reference: string
  ): Promise<PaymentResult> {
    try {
      const paystackData = {
        email: request.userEmail,
        amount: amount * 100, // Paystack expects amount in kobo
        currency: 'NGN',
        reference,
        callback_url: `${this.getBaseUrl()}/payment/callback/paystack`,
        metadata: {
          planId: plan.id,
          userId: request.userId,
          selectedExams: request.selectedExams || [],
          planName: plan.name
        },
        channels: ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer']
      };

      // In a real implementation, this would make API call to Paystack
      // For now, simulate the response
      const mockResponse = {
        status: true,
        message: 'Authorization URL created',
        data: {
          authorization_url: `https://checkout.paystack.com/mock_${reference}`,
          access_code: `access_code_${reference}`,
          reference: reference
        }
      };

      return {
        success: true,
        transactionId: reference,
        reference: reference,
        paymentUrl: mockResponse.data.authorization_url,
        redirectUrl: mockResponse.data.authorization_url
      };

    } catch (error) {
      console.error('Paystack payment initiation failed:', error);
      return {
        success: false,
        error: 'Failed to initialize Paystack payment'
      };
    }
  }

  private async verifyPaystackPayment(reference: string): Promise<PaymentVerification> {
    try {
      // In a real implementation, this would call Paystack verification API
      // For now, simulate successful verification
      return {
        isValid: true,
        amount: 2000, // Mock amount
        currency: 'NGN',
        status: 'success',
        transactionId: reference,
        reference,
        gatewayResponse: 'Successful',
        customerDetails: {
          email: 'user@example.com'
        }
      };

    } catch (error) {
      console.error('Paystack verification failed:', error);
      return {
        isValid: false,
        amount: 0,
        currency: 'NGN',
        status: 'failed',
        transactionId: '',
        reference
      };
    }
  }

  private async processPaystackWebhook(webhookData: any): Promise<any> {
    // Process Paystack webhook events
    const event = webhookData.event;
    const data = webhookData.data;

    switch (event) {
      case 'charge.success':
        return await this.handleSuccessfulPayment(data, 'paystack');

      case 'charge.failed':
        return await this.handleFailedPayment(data, 'paystack');

      case 'subscription.create':
        return await this.handleSubscriptionCreated(data, 'paystack');

      case 'subscription.disable':
        return await this.handleSubscriptionCancelled(data, 'paystack');

      default:
        console.log('Unhandled Paystack webhook event:', event);
        return { processed: true };
    }
  }

  private async processPaystackRefund(
    transactionId: string,
    amount?: number,
    reason?: string
  ): Promise<any> {
    // Implementation would call Paystack refund API
    return {
      success: true,
      refundId: `ref_${transactionId}_${Date.now()}`
    };
  }

  // Flutterwave implementation
  private async initiateFlutterwavePayment(
    plan: SubscriptionPlan,
    request: PaymentRequest,
    amount: number,
    reference: string
  ): Promise<PaymentResult> {
    try {
      const flutterwaveData = {
        tx_ref: reference,
        amount: amount,
        currency: 'NGN',
        customer: {
          email: request.userEmail,
          phone_number: request.userPhone
        },
        meta: {
          planId: plan.id,
          userId: request.userId,
          selectedExams: request.selectedExams || [],
          planName: plan.name
        },
        redirect_url: `${this.getBaseUrl()}/payment/callback/flutterwave`,
        payment_options: 'card,banktransfer,ussd'
      };

      // Mock Flutterwave response
      const mockResponse = {
        status: 'success',
        message: 'Hosted Link',
        data: {
          link: `https://checkout.flutterwave.com/mock_${reference}`
        }
      };

      return {
        success: true,
        transactionId: reference,
        reference: reference,
        paymentUrl: mockResponse.data.link,
        redirectUrl: mockResponse.data.link
      };

    } catch (error) {
      console.error('Flutterwave payment initiation failed:', error);
      return {
        success: false,
        error: 'Failed to initialize Flutterwave payment'
      };
    }
  }

  private async verifyFlutterwavePayment(reference: string): Promise<PaymentVerification> {
    // Mock verification
    return {
      isValid: true,
      amount: 2000,
      currency: 'NGN',
      status: 'success',
      transactionId: reference,
      reference,
      gatewayResponse: 'Successful'
    };
  }

  private async processFlutterwaveWebhook(webhookData: any): Promise<any> {
    // Process Flutterwave webhook events
    return { processed: true };
  }

  private async processFlutterwaveRefund(
    transactionId: string,
    amount?: number,
    reason?: string
  ): Promise<any> {
    return {
      success: true,
      refundId: `flw_ref_${transactionId}_${Date.now()}`
    };
  }

  // Google Play implementation
  private async initiateGooglePlayPayment(
    plan: SubscriptionPlan,
    request: PaymentRequest,
    amount: number
  ): Promise<PaymentResult> {
    // Google Play billing implementation would go here
    return {
      success: true,
      transactionId: `gp_${Date.now()}`,
      reference: `google_play_${request.userId}_${plan.id}`
    };
  }

  private async verifyGooglePlayPayment(reference: string): Promise<PaymentVerification> {
    return {
      isValid: true,
      amount: 2000,
      currency: 'NGN',
      status: 'success',
      transactionId: reference,
      reference
    };
  }

  // Apple Pay implementation
  private async initiateApplePayPayment(
    plan: SubscriptionPlan,
    request: PaymentRequest,
    amount: number
  ): Promise<PaymentResult> {
    // Apple Pay implementation would go here
    return {
      success: true,
      transactionId: `ap_${Date.now()}`,
      reference: `apple_pay_${request.userId}_${plan.id}`
    };
  }

  private async verifyApplePayPayment(reference: string): Promise<PaymentVerification> {
    return {
      isValid: true,
      amount: 2000,
      currency: 'NGN',
      status: 'success',
      transactionId: reference,
      reference
    };
  }

  // Webhook processing helpers
  private async verifyWebhookSignature(
    provider: PaymentProvider,
    webhookData: any,
    signature: string
  ): Promise<boolean> {
    // Implementation would verify webhook signatures for each provider
    // For now, return true (in production, this is critical for security)
    return true;
  }

  private async handleSuccessfulPayment(data: any, provider: PaymentProvider): Promise<any> {
    // Process successful payment
    console.log('Processing successful payment:', data);

    // This would:
    // 1. Verify payment details
    // 2. Create/update subscription
    // 3. Send confirmation
    // 4. Update user status

    return {
      processed: true,
      subscriptionId: data.metadata?.userId || data.customer?.id
    };
  }

  private async handleFailedPayment(data: any, provider: PaymentProvider): Promise<any> {
    // Process failed payment
    console.log('Processing failed payment:', data);

    return { processed: true };
  }

  private async handleSubscriptionCreated(data: any, provider: PaymentProvider): Promise<any> {
    // Handle subscription creation
    console.log('Processing subscription creation:', data);

    return { processed: true };
  }

  private async handleSubscriptionCancelled(data: any, provider: PaymentProvider): Promise<any> {
    // Handle subscription cancellation
    console.log('Processing subscription cancellation:', data);

    return { processed: true };
  }

  // Helper methods
  private isValidReferralCode(code: string): boolean {
    // Validate referral code format and existence
    return code.startsWith('REF_') && code.length > 8;
  }

  private getBaseUrl(): string {
    // Return appropriate base URL based on environment
    return this.config.environment === 'live'
      ? 'https://app.tunedu.ng'
      : 'https://staging.tunedu.ng';
  }

  /**
   * Get supported payment methods for user's location
   */
  getAvailablePaymentMethods(countryCode: string = 'NG'): PaymentProvider[] {
    const methods: PaymentProvider[] = [];

    // Nigeria-specific providers
    if (countryCode === 'NG') {
      methods.push('paystack', 'flutterwave');
    }

    // Always include mobile app store payments
    methods.push('google_play', 'apple_pay');

    return methods;
  }

  /**
   * Calculate estimated transaction fees
   */
  calculateTransactionFees(amount: number, provider: PaymentProvider): {
    fee: number;
    userPays: number;
    merchantReceives: number;
  } {
    let feePercentage = 0;
    let flatFee = 0;

    switch (provider) {
      case 'paystack':
        feePercentage = 1.5; // 1.5%
        flatFee = 100; // ₦100 cap
        break;
      case 'flutterwave':
        feePercentage = 1.4; // 1.4%
        break;
      case 'google_play':
        feePercentage = 15; // 15% (Google Play fee)
        break;
      case 'apple_pay':
        feePercentage = 30; // 30% (Apple App Store fee)
        break;
    }

    const calculatedFee = Math.min((amount * feePercentage) / 100, flatFee || Infinity);
    const fee = flatFee > 0 ? Math.min(calculatedFee, flatFee) : calculatedFee;

    return {
      fee: Math.round(fee * 100) / 100,
      userPays: amount,
      merchantReceives: Math.round((amount - fee) * 100) / 100
    };
  }
}