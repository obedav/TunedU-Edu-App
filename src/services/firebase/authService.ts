// Firebase Authentication Service for TunedU
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';
import { Platform } from 'react-native';

export interface UserProfile {
  uid: string;
  email?: string;
  displayName?: string;
  phoneNumber?: string;
  photoURL?: string;
  isGuest: boolean;
  createdAt: Date;
  lastActiveAt: Date;

  // Nigerian-specific fields
  state?: string;
  city?: string;
  school?: string;
  targetUniversity?: string;
  examTypes: ('JAMB' | 'WAEC' | 'NECO')[];

  // App-specific fields
  isPremium: boolean;
  premiumExpiresAt?: Date;
  preferredLanguage: 'en' | 'ha' | 'ig' | 'yo';
  onboardingCompleted: boolean;

  // Analytics
  totalQuestionsAnswered: number;
  totalExamsTaken: number;
  averageScore: number;
  strongSubjects: string[];
  weakSubjects: string[];

  // Device info
  platform: string;
  appVersion: string;
  deviceId?: string;
}

export interface AuthResult {
  user: FirebaseAuthTypes.User;
  profile?: UserProfile;
  isNewUser: boolean;
}

class AuthService {
  private static instance: AuthService;

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Sign up with email and password
  async signUpWithEmailAndPassword(
    email: string,
    password: string,
    additionalInfo?: Partial<UserProfile>
  ): Promise<AuthResult> {
    try {
      const userCredential = await auth().createUserWithEmailAndPassword(email, password);
      const { user } = userCredential;

      // Create user profile
      const profile = await this.createUserProfile(user, {
        ...additionalInfo,
        isGuest: false,
        email: user.email || email
      });

      // Track signup event
      await analytics().logSignUp({
        method: 'email_password'
      });

      return {
        user,
        profile,
        isNewUser: true
      };
    } catch (error) {
      await this.handleAuthError(error, 'signUpWithEmailAndPassword');
      throw error;
    }
  }

  // Sign in with email and password
  async signInWithEmailAndPassword(
    email: string,
    password: string
  ): Promise<AuthResult> {
    try {
      const userCredential = await auth().signInWithEmailAndPassword(email, password);
      const { user } = userCredential;

      // Get or create user profile
      const profile = await this.getUserProfile(user.uid);

      // Update last active
      await this.updateLastActive(user.uid);

      // Track login event
      await analytics().logLogin({
        method: 'email_password'
      });

      return {
        user,
        profile,
        isNewUser: false
      };
    } catch (error) {
      await this.handleAuthError(error, 'signInWithEmailAndPassword');
      throw error;
    }
  }

  // Sign in as guest
  async signInAsGuest(deviceId?: string): Promise<AuthResult> {
    try {
      const userCredential = await auth().signInAnonymously();
      const { user } = userCredential;

      // Create guest profile
      const profile = await this.createUserProfile(user, {
        isGuest: true,
        displayName: `Guest_${user.uid.substring(0, 6)}`,
        deviceId
      });

      // Track guest login
      await analytics().logLogin({
        method: 'guest'
      });

      return {
        user,
        profile,
        isNewUser: true
      };
    } catch (error) {
      await this.handleAuthError(error, 'signInAsGuest');
      throw error;
    }
  }

  // Convert guest to permanent account
  async linkGuestWithEmailPassword(
    email: string,
    password: string,
    additionalInfo?: Partial<UserProfile>
  ): Promise<AuthResult> {
    try {
      const currentUser = auth().currentUser;
      if (!currentUser || !currentUser.isAnonymous) {
        throw new Error('No guest user found to link');
      }

      const credential = auth.EmailAuthProvider.credential(email, password);
      const userCredential = await currentUser.linkWithCredential(credential);

      // Update user profile
      const profile = await this.updateUserProfile(currentUser.uid, {
        ...additionalInfo,
        email,
        isGuest: false,
        onboardingCompleted: false
      });

      // Track account linking
      await analytics().logEvent('account_linked', {
        previous_method: 'guest',
        new_method: 'email_password'
      });

      return {
        user: userCredential.user,
        profile,
        isNewUser: false
      };
    } catch (error) {
      await this.handleAuthError(error, 'linkGuestWithEmailPassword');
      throw error;
    }
  }

  // Sign out
  async signOut(): Promise<void> {
    try {
      const currentUser = auth().currentUser;
      if (currentUser) {
        // Update last active before signing out
        await this.updateLastActive(currentUser.uid);

        // Track logout
        await analytics().logEvent('logout');
      }

      await auth().signOut();
    } catch (error) {
      await this.handleAuthError(error, 'signOut');
      throw error;
    }
  }

  // Reset password
  async resetPassword(email: string): Promise<void> {
    try {
      await auth().sendPasswordResetEmail(email);

      // Track password reset
      await analytics().logEvent('password_reset_requested');
    } catch (error) {
      await this.handleAuthError(error, 'resetPassword');
      throw error;
    }
  }

  // Get current user profile
  async getCurrentUserProfile(): Promise<UserProfile | null> {
    const currentUser = auth().currentUser;
    if (!currentUser) return null;

    return this.getUserProfile(currentUser.uid);
  }

  // Create user profile in Firestore
  private async createUserProfile(
    user: FirebaseAuthTypes.User,
    additionalInfo?: Partial<UserProfile>
  ): Promise<UserProfile> {
    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || undefined,
      displayName: user.displayName || additionalInfo?.displayName || undefined,
      phoneNumber: user.phoneNumber || undefined,
      photoURL: user.photoURL || undefined,
      isGuest: additionalInfo?.isGuest || false,
      createdAt: new Date(),
      lastActiveAt: new Date(),

      // Default Nigerian settings
      state: additionalInfo?.state,
      city: additionalInfo?.city,
      school: additionalInfo?.school,
      targetUniversity: additionalInfo?.targetUniversity,
      examTypes: additionalInfo?.examTypes || [],

      // App settings
      isPremium: false,
      preferredLanguage: 'en',
      onboardingCompleted: false,

      // Analytics
      totalQuestionsAnswered: 0,
      totalExamsTaken: 0,
      averageScore: 0,
      strongSubjects: [],
      weakSubjects: [],

      // Device info
      platform: Platform.OS,
      appVersion: '1.0.0',
      deviceId: additionalInfo?.deviceId,

      ...additionalInfo
    };

    // Save to Firestore
    await firestore()
      .collection('users')
      .doc(user.uid)
      .set(profile, { merge: true });

    // Set user properties for analytics
    await analytics().setUserProperties({
      user_id: user.uid,
      is_guest: profile.isGuest.toString(),
      preferred_language: profile.preferredLanguage,
      state: profile.state || 'unknown',
      exam_types: profile.examTypes.join(',') || 'none'
    });

    return profile;
  }

  // Get user profile from Firestore
  private async getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
      const doc = await firestore()
        .collection('users')
        .doc(uid)
        .get();

      if (!doc.exists) return null;

      return doc.data() as UserProfile;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }

  // Update user profile
  async updateUserProfile(
    uid: string,
    updates: Partial<UserProfile>
  ): Promise<UserProfile | null> {
    try {
      const updatedData = {
        ...updates,
        lastActiveAt: new Date()
      };

      await firestore()
        .collection('users')
        .doc(uid)
        .update(updatedData);

      // Get updated profile
      return this.getUserProfile(uid);
    } catch (error) {
      await this.handleAuthError(error, 'updateUserProfile');
      throw error;
    }
  }

  // Update last active timestamp
  private async updateLastActive(uid: string): Promise<void> {
    try {
      await firestore()
        .collection('users')
        .doc(uid)
        .update({
          lastActiveAt: new Date()
        });
    } catch (error) {
      console.error('Error updating last active:', error);
    }
  }

  // Handle authentication errors
  private async handleAuthError(error: any, method: string): Promise<void> {
    console.error(`AuthService.${method} error:`, error);

    // Record error in Crashlytics
    await crashlytics().recordError(error);

    // Track auth errors in analytics
    await analytics().logEvent('auth_error', {
      method,
      error_code: error.code || 'unknown',
      error_message: error.message || 'Unknown error'
    });
  }

  // Get authentication state observer
  onAuthStateChanged(callback: (user: FirebaseAuthTypes.User | null) => void): () => void {
    return auth().onAuthStateChanged(callback);
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!auth().currentUser;
  }

  // Get current user
  getCurrentUser(): FirebaseAuthTypes.User | null {
    return auth().currentUser;
  }
}

export default AuthService.getInstance();