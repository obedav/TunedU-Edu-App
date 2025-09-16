/**
 * TunedU - Web Version
 * Nigerian Exam Preparation App
 * Updated with Quiz Engine
 *
 * @format
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { auth } from './src/firebase/config.web';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';
import QuizEngine, { QuizQuestion, QuizResults } from './src/components/exam/QuizEngine';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [demoMode, setDemoMode] = useState(false);
  const [isInQuiz, setIsInQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return unsubscribe;
  }, []);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        Alert.alert('Success', 'Successfully signed in!');
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        Alert.alert('Success', 'Account created successfully!');
      }
      setEmail('');
      setPassword('');
    } catch (error: any) {
      console.error('Firebase Auth Error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Full error:', JSON.stringify(error, null, 2));
      Alert.alert('Authentication Error', `${error.code}: ${error.message}`);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    if (demoMode) {
      setDemoMode(false);
      Alert.alert('Demo Ended', 'Thanks for trying TunedU!');
      return;
    }

    try {
      await signOut(auth);
      Alert.alert('Success', 'Successfully signed out!');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleDemoMode = () => {
    setDemoMode(true);
    Alert.alert('Demo Mode', 'You\'re now in demo mode! All features are available for testing.');
  };

  const generateSampleQuestions = (): QuizQuestion[] => {
    const baseQuestions: Omit<QuizQuestion, 'id' | 'marks'>[] = [
      {
        questionText: "What is the capital of Nigeria?",
        options: ["Lagos", "Abuja", "Kano", "Port Harcourt"],
        questionType: 'multiple_choice',
        correctAnswer: 1,
        explanation: "Abuja is the capital city of Nigeria, established in 1991.",
        topic: "Geography",
        difficulty: 'medium',
      },
      {
        questionText: "Calculate the value of x in the equation: 2x + 5 = 13",
        options: ["x = 3", "x = 4", "x = 5", "x = 6"],
        questionType: 'multiple_choice',
        correctAnswer: 1,
        explanation: "2x + 5 = 13, so 2x = 8, therefore x = 4",
        topic: "Mathematics",
        difficulty: 'medium',
      },
      {
        questionText: "The process of plant photosynthesis occurs in which part of the cell?",
        options: ["Nucleus", "Mitochondria", "Chloroplast", "Ribosome"],
        questionType: 'multiple_choice',
        correctAnswer: 2,
        explanation: "Photosynthesis occurs in the chloroplasts, which contain chlorophyll.",
        topic: "Biology",
        difficulty: 'medium',
      },
      {
        questionText: "Nigeria gained independence from Britain in 1960.",
        options: ["True", "False"],
        questionType: 'true_false',
        correctAnswer: 0,
        explanation: "Nigeria gained independence from Britain on October 1, 1960.",
        topic: "History",
        difficulty: 'easy',
      },
      {
        questionText: "Complete the equation: H₂ + Cl₂ → _____",
        questionType: 'fill_blank',
        correctAnswer: "2HCl",
        explanation: "Hydrogen gas reacts with chlorine gas to form hydrogen chloride (HCl).",
        topic: "Chemistry",
        difficulty: 'medium',
      },
    ];

    return baseQuestions.map((q, index) => ({
      ...q,
      id: `q_${index + 1}`,
      marks: q.questionType === 'theory' ? 10 : 1,
    }));
  };

  const handleStartPractice = () => {
    if (!selectedExam || selectedSubjects.length === 0) {
      Alert.alert('Error', 'Please select an exam type and at least one subject.');
      return;
    }

    const questions = generateSampleQuestions();
    const shuffledQuestions = questions.sort(() => 0.5 - Math.random());
    const selectedQuestions = shuffledQuestions.slice(0, 10); // Limit to 10 questions for web demo

    setQuizQuestions(selectedQuestions);
    setIsInQuiz(true);
  };

  const handleQuizComplete = (results: QuizResults) => {
    setIsInQuiz(false);
    Alert.alert(
      'Quiz Complete!',
      `Your Score: ${results.score}/${selectedExam === 'JAMB' ? '400' : '100'}${results.grade ? ` (${results.grade})` : ''}\nQuestions Answered: ${results.correctAnswers}/${results.totalQuestions}\nTime Spent: ${Math.floor(results.timeSpent / 60)}min ${results.timeSpent % 60}s`,
      [{ text: 'OK', onPress: () => setCurrentPage('analytics') }]
    );
  };

  const handleQuizExit = () => {
    setIsInQuiz(false);
    setCurrentPage('dashboard');
  };

  const renderDashboard = () => (
    <View style={styles.dashboardContainer}>
      <Text style={styles.welcomeText}>Welcome back, {demoMode ? 'Demo User' : user?.email?.split('@')[0]}!</Text>
      <Text style={styles.dashboardSubtitle}>Ready to ace your Nigerian examinations?</Text>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>47</Text>
          <Text style={styles.statLabel}>Questions Answered</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>85%</Text>
          <Text style={styles.statLabel}>Average Score</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Sessions Completed</Text>
        </View>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setCurrentPage('exams')}>
          <Text style={styles.actionIcon}>📚</Text>
          <Text style={styles.actionText}>Start Practice</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => setCurrentPage('analytics')}>
          <Text style={styles.actionIcon}>📊</Text>
          <Text style={styles.actionText}>View Analytics</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => setCurrentPage('profile')}>
          <Text style={styles.actionIcon}>👤</Text>
          <Text style={styles.actionText}>My Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderExamSelection = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>Select Your Exam</Text>

      <View style={styles.examCards}>
        <TouchableOpacity
          style={[styles.examCard, selectedExam === 'JAMB' ? styles.selectedCard : null]}
          onPress={() => setSelectedExam('JAMB')}
        >
          <Text style={styles.examCardTitle}>JAMB</Text>
          <Text style={styles.examCardSubtitle}>Unified Tertiary Matriculation Examination</Text>
          <Text style={styles.examCardDescription}>Prepare for university admission</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.examCard, selectedExam === 'WAEC' ? styles.selectedCard : null]}
          onPress={() => setSelectedExam('WAEC')}
        >
          <Text style={styles.examCardTitle}>WAEC</Text>
          <Text style={styles.examCardSubtitle}>West African Examinations Council</Text>
          <Text style={styles.examCardDescription}>Senior Secondary Certificate Examination</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.examCard, selectedExam === 'NECO' ? styles.selectedCard : null]}
          onPress={() => setSelectedExam('NECO')}
        >
          <Text style={styles.examCardTitle}>NECO</Text>
          <Text style={styles.examCardSubtitle}>National Examinations Council</Text>
          <Text style={styles.examCardDescription}>Senior School Certificate Examination</Text>
        </TouchableOpacity>
      </View>

      {selectedExam ? (
        <View style={styles.subjectSelection}>
          <Text style={styles.subjectTitle}>Select Subjects for {selectedExam}</Text>
          <View style={styles.subjectGrid}>
            {['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature'].map((subject) => (
              <TouchableOpacity
                key={subject}
                style={[styles.subjectChip, selectedSubjects.includes(subject) ? styles.selectedSubject : null]}
                onPress={() => {
                  if (selectedSubjects.includes(subject)) {
                    setSelectedSubjects(selectedSubjects.filter(s => s !== subject));
                  } else {
                    setSelectedSubjects([...selectedSubjects, subject]);
                  }
                }}
              >
                <Text style={[styles.subjectText, selectedSubjects.includes(subject) ? styles.selectedSubjectText : null]}>
                  {subject}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.startPracticeButton, selectedSubjects.length === 0 ? styles.disabledButton : null]}
            disabled={selectedSubjects.length === 0}
            onPress={handleStartPractice}
          >
            <Text style={styles.buttonText}>Start Practice Session</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  const renderAnalytics = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>Performance Analytics</Text>

      <View style={styles.analyticsSection}>
        <Text style={styles.sectionTitle}>Subject Performance</Text>
        <View style={styles.subjectPerformance}>
          {[
            { subject: 'Mathematics', score: 92, total: 100 },
            { subject: 'English Language', score: 87, total: 100 },
            { subject: 'Physics', score: 78, total: 85 },
            { subject: 'Chemistry', score: 83, total: 90 },
            { subject: 'Biology', score: 89, total: 95 }
          ].map((item) => (
            <View key={item.subject} style={styles.performanceRow}>
              <Text style={styles.subjectName}>{item.subject}</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${(item.score / item.total) * 100}%` }]} />
              </View>
              <Text style={styles.scoreText}>{item.score}/{item.total}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.analyticsSection}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <View style={styles.activityList}>
          {[
            { date: '2024-01-15', exam: 'JAMB', subject: 'Mathematics', score: '18/20' },
            { date: '2024-01-14', exam: 'WAEC', subject: 'English Language', score: '22/25' },
            { date: '2024-01-13', exam: 'JAMB', subject: 'Physics', score: '15/20' },
          ].map((activity, index) => (
            <View key={index} style={styles.activityItem}>
              <Text style={styles.activityDate}>{activity.date}</Text>
              <Text style={styles.activityDetails}>{activity.exam} - {activity.subject}</Text>
              <Text style={styles.activityScore}>{activity.score}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const renderProfile = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>My Profile</Text>

      <View style={styles.profileSection}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.email?.charAt(0).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={styles.profileName}>{user?.email?.split('@')[0]}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.profileStats}>
          <Text style={styles.profileStatsTitle}>Study Statistics</Text>
          <View style={styles.profileStatsGrid}>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatNumber}>156</Text>
              <Text style={styles.profileStatLabel}>Total Questions</Text>
            </View>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatNumber}>24</Text>
              <Text style={styles.profileStatLabel}>Study Days</Text>
            </View>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatNumber}>8.5</Text>
              <Text style={styles.profileStatLabel}>Hours Studied</Text>
            </View>
            <View style={styles.profileStatItem}>
              <Text style={styles.profileStatNumber}>3</Text>
              <Text style={styles.profileStatLabel}>Exams Prepared</Text>
            </View>
          </View>
        </View>

        <View style={styles.preferences}>
          <Text style={styles.preferencesTitle}>Study Preferences</Text>
          <View style={styles.preferenceItem}>
            <Text style={styles.preferenceLabel}>Preferred Exam Type</Text>
            <Text style={styles.preferenceValue}>JAMB</Text>
          </View>
          <View style={styles.preferenceItem}>
            <Text style={styles.preferenceLabel}>Study Time</Text>
            <Text style={styles.preferenceValue}>Evening (6-9 PM)</Text>
          </View>
          <View style={styles.preferenceItem}>
            <Text style={styles.preferenceLabel}>Difficulty Level</Text>
            <Text style={styles.preferenceValue}>Intermediate</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderSubscription = () => (
    <View style={styles.pageContainer}>
      <Text style={styles.pageTitle}>Premium Plans</Text>
      <Text style={styles.subscriptionSubtitle}>Unlock unlimited access to all exam types and advanced features</Text>

      <View style={styles.currentPlanCard}>
        <Text style={styles.currentPlanTitle}>Current Plan</Text>
        <View style={styles.planInfo}>
          <Text style={styles.planName}>Free Tier</Text>
          <Text style={styles.planDescription}>5 questions per subject per day</Text>
        </View>
        <View style={styles.planLimits}>
          <Text style={styles.limitText}>• Limited to 5 questions per day per subject</Text>
          <Text style={styles.limitText}>• Basic performance tracking</Text>
          <Text style={styles.limitText}>• No cross-exam analytics</Text>
        </View>
      </View>

      <View style={styles.subscriptionGrid}>
        <View style={styles.subscriptionCard}>
          <Text style={styles.subscriptionTitle}>Single Exam Premium</Text>
          <Text style={styles.subscriptionPrice}>₦2,000<Text style={styles.pricePeriod}>/month</Text></Text>
          <Text style={styles.subscriptionDescription}>Unlimited access to one exam type</Text>
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>✓ Unlimited questions for one exam</Text>
            <Text style={styles.featureItem}>✓ Detailed performance analytics</Text>
            <Text style={styles.featureItem}>✓ Offline question downloads</Text>
            <Text style={styles.featureItem}>✓ Priority support</Text>
          </View>
          <TouchableOpacity style={styles.subscribeButton}>
            <Text style={styles.subscribeButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.subscriptionCard, styles.popularCard]}>
          <View style={styles.popularBadge}>
            <Text style={styles.popularText}>POPULAR</Text>
          </View>
          <Text style={styles.subscriptionTitle}>All-Access Pass</Text>
          <Text style={styles.subscriptionPrice}>₦5,000<Text style={styles.pricePeriod}>/month</Text></Text>
          <Text style={styles.subscriptionDescription}>JAMB + WAEC + NECO access</Text>
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>✓ All exam types unlimited</Text>
            <Text style={styles.featureItem}>✓ Cross-exam performance analytics</Text>
            <Text style={styles.featureItem}>✓ Advanced study recommendations</Text>
            <Text style={styles.featureItem}>✓ Priority support</Text>
            <Text style={styles.featureItem}>✓ Offline access</Text>
          </View>
          <TouchableOpacity style={[styles.subscribeButton, styles.popularButton]}>
            <Text style={styles.subscribeButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.subscriptionCard}>
          <Text style={styles.subscriptionTitle}>Student Annual</Text>
          <Text style={styles.subscriptionPrice}>₦25,000<Text style={styles.pricePeriod}>/year</Text></Text>
          <Text style={styles.subscriptionDescription}>Best value + family sharing</Text>
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>✓ All exam types unlimited</Text>
            <Text style={styles.featureItem}>✓ Family sharing (up to 5 members)</Text>
            <Text style={styles.featureItem}>✓ Advanced analytics</Text>
            <Text style={styles.featureItem}>✓ Study group features</Text>
            <Text style={styles.featureItem}>✓ Premium support</Text>
          </View>
          <TouchableOpacity style={styles.subscribeButton}>
            <Text style={styles.subscribeButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.specialOffersSection}>
        <Text style={styles.sectionTitle}>Special Packages</Text>
        <View style={styles.specialOffers}>
          <View style={styles.offerCard}>
            <Text style={styles.offerTitle}>JAMB Season</Text>
            <Text style={styles.offerPrice}>₦8,000 <Text style={styles.offerPeriod}>for 4 months</Text></Text>
            <Text style={styles.offerDescription}>Perfect for JAMB preparation period</Text>
          </View>
          <View style={styles.offerCard}>
            <Text style={styles.offerTitle}>WAEC/NECO Prep</Text>
            <Text style={styles.offerPrice}>₦12,000 <Text style={styles.offerPeriod}>for 6 months</Text></Text>
            <Text style={styles.offerDescription}>Comprehensive secondary school exam prep</Text>
          </View>
        </View>
      </View>
    </View>
  );

  if (user || demoMode) {
    return (
      <View style={styles.container}>
        <View style={styles.navBar}>
          <Text style={styles.navTitle}>TunedU</Text>
          <View style={styles.navButtons}>
            <TouchableOpacity
              style={[styles.navButton, currentPage === 'dashboard' ? styles.activeNavButton : null]}
              onPress={() => setCurrentPage('dashboard')}
            >
              <Text style={[styles.navButtonText, currentPage === 'dashboard' ? styles.activeNavText : null]}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navButton, currentPage === 'exams' ? styles.activeNavButton : null]}
              onPress={() => setCurrentPage('exams')}
            >
              <Text style={[styles.navButtonText, currentPage === 'exams' ? styles.activeNavText : null]}>Practice</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navButton, currentPage === 'analytics' ? styles.activeNavButton : null]}
              onPress={() => setCurrentPage('analytics')}
            >
              <Text style={[styles.navButtonText, currentPage === 'analytics' ? styles.activeNavText : null]}>Analytics</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navButton, currentPage === 'profile' ? styles.activeNavButton : null]}
              onPress={() => setCurrentPage('profile')}
            >
              <Text style={[styles.navButtonText, currentPage === 'profile' ? styles.activeNavText : null]}>Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navButton, currentPage === 'subscription' ? styles.activeNavButton : null]}
              onPress={() => setCurrentPage('subscription')}
            >
              <Text style={[styles.navButtonText, currentPage === 'subscription' ? styles.activeNavText : null]}>Premium</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
              <Text style={styles.buttonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.pageContent}>
          {isInQuiz ? (
            <QuizEngine
              examType={selectedExam as 'JAMB' | 'WAEC' | 'NECO'}
              questions={quizQuestions}
              sessionType="practice"
              onComplete={handleQuizComplete}
              onExit={handleQuizExit}
            />
          ) : (
            <>
              {currentPage === 'dashboard' ? renderDashboard() : null}
              {currentPage === 'exams' ? renderExamSelection() : null}
              {currentPage === 'analytics' ? renderAnalytics() : null}
              {currentPage === 'profile' ? renderProfile() : null}
              {currentPage === 'subscription' ? renderSubscription() : null}
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>TunedU</Text>
        <Text style={styles.subtitle}>Nigerian Exam Preparation</Text>
      </View>

      <View style={styles.authContainer}>
        <Text style={styles.authTitle}>
          {isLogin ? 'Sign In' : 'Create Account'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.authButton, loading ? styles.disabledButton : null]}
          onPress={handleAuth}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => setIsLogin(!isLogin)}
        >
          <Text style={styles.switchText}>
            {isLogin ? "Don't have an account? Create one" : 'Already have an account? Sign In'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.description}>
          Master JAMB, WAEC, and NECO examinations with comprehensive practice questions and expert guidance.
        </Text>
        <View style={styles.features}>
          <Text style={styles.featureItem}>📚 Comprehensive Question Banks</Text>
          <Text style={styles.featureItem}>⏱️ Timed Practice Sessions</Text>
          <Text style={styles.featureItem}>📊 Performance Analytics</Text>
          <Text style={styles.featureItem}>🎯 Subject-wise Practice</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  // Navigation Bar
  navBar: {
    backgroundColor: '#2E7D32',
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  navTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  navButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 10,
  },
  activeNavButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  navButtonText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  activeNavText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  signOutButton: {
    backgroundColor: '#d32f2f',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pageContent: {
    flex: 1,
    padding: 20,
  },

  // Dashboard
  dashboardContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 8,
  },
  dashboardSubtitle: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 30,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 120,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 120,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  actionText: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '600',
  },

  // Page Layout
  pageContainer: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 20,
  },

  // Exam Selection
  examCards: {
    marginBottom: 30,
  },
  examCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: 'transparent',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  selectedCard: {
    borderColor: '#2E7D32',
    backgroundColor: '#f8fff9',
  },
  examCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 5,
  },
  examCardSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 5,
  },
  examCardDescription: {
    fontSize: 12,
    color: '#888888',
  },
  subjectSelection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  subjectTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
  },
  subjectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  subjectChip: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    margin: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedSubject: {
    backgroundColor: '#2E7D32',
    borderColor: '#2E7D32',
  },
  subjectText: {
    fontSize: 14,
    color: '#333333',
  },
  selectedSubjectText: {
    color: '#FFFFFF',
  },
  startPracticeButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },

  // Analytics
  analyticsSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  subjectName: {
    fontSize: 14,
    color: '#333333',
    width: 150,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginHorizontal: 15,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2E7D32',
    borderRadius: 4,
  },
  scoreText: {
    fontSize: 14,
    color: '#666666',
    width: 50,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activityDate: {
    fontSize: 12,
    color: '#666666',
    width: 80,
  },
  activityDetails: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
  },
  activityScore: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E7D32',
  },

  // Profile
  profileSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666666',
  },
  profileStats: {
    marginBottom: 30,
  },
  profileStatsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
  },
  profileStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  profileStatItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 15,
  },
  profileStatNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  profileStatLabel: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  preferences: {},
  preferencesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
  },
  preferenceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  preferenceLabel: {
    fontSize: 14,
    color: '#333333',
  },
  preferenceValue: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },

  // Auth (original styles)
  header: {
    alignItems: 'center',
    marginBottom: 40,
    paddingTop: 60,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 10,
  },
  authContainer: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
    maxWidth: 400,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 30,
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  authButton: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    marginBottom: 15,
  },
  disabledButton: {
    backgroundColor: '#a5a5a5',
  },
  switchButton: {
    paddingVertical: 10,
  },
  switchText: {
    color: '#2E7D32',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  description: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
    maxWidth: 600,
  },
  features: {
    alignItems: 'flex-start',
  },
  featureItem: {
    fontSize: 16,
    color: '#2E7D32',
    marginBottom: 12,
    textAlign: 'left',
  },

  // Subscription Styles
  subscriptionSubtitle: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 30,
    textAlign: 'center',
  },
  currentPlanCard: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
    borderLeftWidth: 4,
    borderLeftColor: '#2E7D32',
  },
  currentPlanTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
  },
  planInfo: {
    marginBottom: 15,
  },
  planName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 5,
  },
  planDescription: {
    fontSize: 14,
    color: '#666666',
  },
  planLimits: {
    marginTop: 10,
  },
  limitText: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 5,
  },
  subscriptionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  subscriptionCard: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 12,
    width: '31%',
    minWidth: 280,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    position: 'relative',
  },
  popularCard: {
    borderColor: '#FF9800',
    transform: 'scale(1.05)',
  },
  popularBadge: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    position: 'absolute',
    top: -10,
    right: 20,
  },
  popularText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  subscriptionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
  },
  subscriptionPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 10,
  },
  pricePeriod: {
    fontSize: 16,
    fontWeight: 'normal',
    color: '#666666',
  },
  subscriptionDescription: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 20,
  },
  featuresList: {
    marginBottom: 25,
  },
  subscribeButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  popularButton: {
    backgroundColor: '#FF9800',
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  specialOffersSection: {
    marginTop: 20,
  },
  specialOffers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  offerCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    width: '48%',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  offerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 8,
  },
  offerPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 8,
  },
  offerPeriod: {
    fontSize: 14,
    fontWeight: 'normal',
    color: '#666666',
  },
  offerDescription: {
    fontSize: 14,
    color: '#666666',
  },
});

export default App;