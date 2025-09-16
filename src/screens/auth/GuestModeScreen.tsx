import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { AuthStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import { setUser } from '../../store/slices/authSlice';
import authService from '../../services/firebase/authService';

type NavigationProp = StackNavigationProp<AuthStackParamList, 'GuestMode'>;
type RouteProp = RouteProp<AuthStackParamList, 'GuestMode'>;

interface GuestFeature {
  icon: string;
  title: string;
  description: string;
  available: boolean;
}

interface GuestLimitation {
  icon: string;
  title: string;
  description: string;
}

const GuestModeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();
  const dispatch = useDispatch();

  const { selectedExam } = route.params;

  const [isLoading, setIsLoading] = useState(false);

  const guestFeatures: GuestFeature[] = [
    {
      icon: '📚',
      title: 'Practice Questions',
      description: `Access 50 ${selectedExam} practice questions daily`,
      available: true,
    },
    {
      icon: '⏱️',
      title: 'Timed Sessions',
      description: 'Take timed practice tests to improve speed',
      available: true,
    },
    {
      icon: '📊',
      title: 'Basic Analytics',
      description: 'View your current session performance',
      available: true,
    },
    {
      icon: '🎯',
      title: 'Subject Practice',
      description: 'Practice questions by subject',
      available: true,
    },
  ];

  const guestLimitations: GuestLimitation[] = [
    {
      icon: '💾',
      title: 'No Progress Saving',
      description: 'Progress resets when you close the app',
    },
    {
      icon: '📈',
      title: 'Limited Analytics',
      description: 'No detailed performance tracking or insights',
    },
    {
      icon: '🔄',
      title: 'No Cross-Exam Analysis',
      description: 'Cannot compare performance across different exams',
    },
    {
      icon: '📱',
      title: 'No Offline Access',
      description: 'Requires internet connection to practice',
    },
    {
      icon: '🏆',
      title: 'No Achievements',
      description: 'Missing study streaks and milestone tracking',
    },
  ];

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const examIcons = {
    JAMB: '🏛️',
    WAEC: '📚',
    NECO: '📝',
  };

  const handleContinueAsGuest = async () => {
    setIsLoading(true);

    try {
      // Sign in anonymously with Firebase
      const userCredential = await authService.signInAnonymously();

      if (userCredential.user) {
        dispatch(setUser({
          uid: userCredential.user.uid,
          email: null,
          displayName: 'Guest User',
          photoURL: null,
        }));

        // Navigate to dashboard
        navigation.reset({
          index: 0,
          routes: [{ name: 'Dashboard' }],
        });
      }
    } catch (error: any) {
      console.error('Guest sign-in error:', error);

      let errorMessage = 'Failed to start guest mode. Please try again.';

      if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection.';
      }

      Alert.alert('Guest Mode Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = () => {
    navigation.navigate('Register', { selectedExam });
  };

  const handleSignIn = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.examIcon}>{examIcons[selectedExam]}</Text>
          <Text style={[styles.examTitle, { color: examColors[selectedExam] }]}>
            {selectedExam} Guest Mode
          </Text>
          <Text style={styles.subtitle}>
            Try TunedU with limited features, or create an account for the full experience
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>✅ What You Get as Guest</Text>
          {guestFeatures.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ Guest Mode Limitations</Text>
          {guestLimitations.map((limitation, index) => (
            <View key={index} style={styles.limitationItem}>
              <Text style={styles.limitationIcon}>{limitation.icon}</Text>
              <View style={styles.limitationContent}>
                <Text style={styles.limitationTitle}>{limitation.title}</Text>
                <Text style={styles.limitationDescription}>{limitation.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.upgradeSection}>
          <Text style={styles.upgradeTitle}>🚀 Get the Full Experience</Text>
          <Text style={styles.upgradeDescription}>
            Create a free account to unlock unlimited practice, progress tracking,
            cross-exam analytics, and much more!
          </Text>

          <View style={styles.upgradeFeatures}>
            <Text style={styles.upgradeFeature}>• Unlimited practice questions</Text>
            <Text style={styles.upgradeFeature}>• Progress tracking & analytics</Text>
            <Text style={styles.upgradeFeature}>• Study streak & achievements</Text>
            <Text style={styles.upgradeFeature}>• Offline access</Text>
            <Text style={styles.upgradeFeature}>• Cross-exam performance analysis</Text>
            <Text style={styles.upgradeFeature}>• Personalized study recommendations</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[
            styles.guestButton,
            { borderColor: examColors[selectedExam] },
          ]}
          onPress={handleContinueAsGuest}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={examColors[selectedExam]} />
          ) : (
            <Text style={[styles.guestButtonText, { color: examColors[selectedExam] }]}>
              Continue as Guest
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.createAccountButton,
            { backgroundColor: examColors[selectedExam] },
          ]}
          onPress={handleCreateAccount}
        >
          <Text style={styles.createAccountButtonText}>Create Free Account</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signInButton} onPress={handleSignIn}>
          <Text style={styles.signInButtonText}>
            Already have an account? <Text style={styles.signInLink}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  examIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  examTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 16,
  },
  limitationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#FFF8E7',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9800',
  },
  limitationIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  limitationContent: {
    flex: 1,
  },
  limitationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  limitationDescription: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 16,
  },
  upgradeSection: {
    backgroundColor: '#E3F2FD',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  upgradeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 8,
    textAlign: 'center',
  },
  upgradeDescription: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  upgradeFeatures: {
    alignSelf: 'stretch',
  },
  upgradeFeature: {
    fontSize: 13,
    color: '#1565C0',
    marginBottom: 4,
    lineHeight: 18,
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  guestButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  guestButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  createAccountButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  createAccountButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  signInButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  signInButtonText: {
    fontSize: 14,
    color: '#666666',
  },
  signInLink: {
    color: '#2196F3',
    fontWeight: '500',
  },
});

export default GuestModeScreen;