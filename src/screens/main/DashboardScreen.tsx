import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSelector, useDispatch } from 'react-redux';
import { MainStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import { RootState } from '../../store';
import { setSelectedExam } from '../../store/slices/examSlice';

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<MainStackParamList, 'Dashboard'>;

interface ExamCard {
  type: ExamType;
  name: string;
  fullName: string;
  icon: string;
  color: string;
  description: string;
  totalQuestions: number;
  subjects: number;
}

interface QuickAction {
  id: string;
  title: string;
  icon: string;
  color: string;
  action: () => void;
}

interface StudyStats {
  questionsAnswered: number;
  correctAnswers: number;
  studyStreak: number;
  totalStudyTime: number;
}

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch();

  const { user } = useSelector((state: RootState) => state.auth);
  const { selectedExam } = useSelector((state: RootState) => state.exam);

  const [refreshing, setRefreshing] = useState(false);
  const [studyStats, setStudyStats] = useState<StudyStats>({
    questionsAnswered: 0,
    correctAnswers: 0,
    studyStreak: 0,
    totalStudyTime: 0,
  });

  const examCards: ExamCard[] = [
    {
      type: 'JAMB',
      name: 'JAMB UTME',
      fullName: 'Joint Admissions and Matriculation Board',
      icon: '🏛️',
      color: '#2196F3',
      description: 'University entrance examination',
      totalQuestions: 5000,
      subjects: 8,
    },
    {
      type: 'WAEC',
      name: 'WAEC SSCE',
      fullName: 'West African Examinations Council',
      icon: '📚',
      color: '#FF9800',
      description: 'Senior secondary certificate exam',
      totalQuestions: 4500,
      subjects: 12,
    },
    {
      type: 'NECO',
      name: 'NECO SSCE',
      fullName: 'National Examinations Council',
      icon: '📝',
      color: '#9C27B0',
      description: 'National secondary certificate exam',
      totalQuestions: 4200,
      subjects: 11,
    },
  ];

  const quickActions: QuickAction[] = [
    {
      id: 'practice',
      title: 'Quick Practice',
      icon: '⚡',
      color: '#4CAF50',
      action: () => {
        if (selectedExam) {
          navigation.navigate('Quiz', {
            examType: selectedExam,
            subjectId: 'mixed',
            sessionType: 'practice',
          });
        }
      },
    },
    {
      id: 'mock',
      title: 'Mock Exam',
      icon: '🎯',
      color: '#F44336',
      action: () => {
        if (selectedExam) {
          navigation.navigate('Quiz', {
            examType: selectedExam,
            subjectId: 'mixed',
            sessionType: 'mock_exam',
          });
        }
      },
    },
    {
      id: 'progress',
      title: 'My Progress',
      icon: '📊',
      color: '#9C27B0',
      action: () => {
        navigation.navigate('Progress');
      },
    },
    {
      id: 'subscription',
      title: 'Premium',
      icon: '👑',
      color: '#FF9800',
      action: () => {
        navigation.navigate('Subscription');
      },
    },
  ];

  useEffect(() => {
    loadDashboardData();
  }, [selectedExam]);

  const loadDashboardData = async () => {
    try {
      // Load user progress and stats
      // This would typically fetch from your Firestore service
      setStudyStats({
        questionsAnswered: 245,
        correctAnswers: 186,
        studyStreak: 7,
        totalStudyTime: 18,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleExamSelect = (examType: ExamType) => {
    dispatch(setSelectedExam(examType));
    navigation.navigate('ExamHome', { examType });
  };

  const renderWelcomeSection = () => (
    <View style={styles.welcomeSection}>
      <Text style={styles.welcomeText}>
        Welcome back, {user?.displayName || (user?.isGuest ? 'Guest' : 'Student')}! 👋
      </Text>
      <Text style={styles.welcomeSubtext}>
        Ready to continue your exam preparation?
      </Text>
    </View>
  );

  const renderCurrentExamCard = () => {
    if (!selectedExam) return null;

    const currentExam = examCards.find(exam => exam.type === selectedExam);
    if (!currentExam) return null;

    return (
      <TouchableOpacity
        style={[styles.currentExamCard, { borderColor: currentExam.color }]}
        onPress={() => handleExamSelect(selectedExam)}
        activeOpacity={0.8}
      >
        <View style={styles.currentExamHeader}>
          <View style={styles.currentExamInfo}>
            <Text style={styles.currentExamIcon}>{currentExam.icon}</Text>
            <View>
              <Text style={[styles.currentExamName, { color: currentExam.color }]}>
                {currentExam.name}
              </Text>
              <Text style={styles.currentExamDescription}>
                Current focus exam
              </Text>
            </View>
          </View>
          <View style={[styles.currentExamBadge, { backgroundColor: currentExam.color }]}>
            <Text style={styles.currentExamBadgeText}>Active</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{studyStats.questionsAnswered}</Text>
            <Text style={styles.statLabel}>Questions</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {studyStats.questionsAnswered > 0
                ? Math.round((studyStats.correctAnswers / studyStats.questionsAnswered) * 100)
                : 0}%
            </Text>
            <Text style={styles.statLabel}>Accuracy</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{studyStats.studyStreak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderQuickActions = () => (
    <View style={styles.quickActionsSection}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickActionsGrid}>
        {quickActions.map((action) => (
          <TouchableOpacity
            key={action.id}
            style={[styles.quickActionCard, { borderLeftColor: action.color }]}
            onPress={action.action}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>{action.icon}</Text>
            <Text style={styles.quickActionTitle}>{action.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderAllExams = () => (
    <View style={styles.allExamsSection}>
      <Text style={styles.sectionTitle}>All Exams</Text>
      <Text style={styles.sectionSubtitle}>
        Switch between different exam preparations
      </Text>

      {examCards.map((exam) => {
        const isSelected = selectedExam === exam.type;

        return (
          <TouchableOpacity
            key={exam.type}
            style={[
              styles.examCard,
              { borderColor: exam.color },
              isSelected && { backgroundColor: `${exam.color}10` },
            ]}
            onPress={() => handleExamSelect(exam.type)}
            activeOpacity={0.8}
          >
            <View style={styles.examCardHeader}>
              <Text style={styles.examCardIcon}>{exam.icon}</Text>
              <View style={styles.examCardInfo}>
                <Text style={[styles.examCardName, { color: exam.color }]}>
                  {exam.name}
                </Text>
                <Text style={styles.examCardFullName}>{exam.fullName}</Text>
                <Text style={styles.examCardDescription}>{exam.description}</Text>
              </View>
              {isSelected && (
                <View style={[styles.selectedBadge, { backgroundColor: exam.color }]}>
                  <Text style={styles.selectedBadgeText}>✓</Text>
                </View>
              )}
            </View>

            <View style={styles.examCardStats}>
              <View style={styles.examStat}>
                <Text style={styles.examStatNumber}>{exam.totalQuestions.toLocaleString()}</Text>
                <Text style={styles.examStatLabel}>Questions</Text>
              </View>
              <View style={styles.examStat}>
                <Text style={styles.examStatNumber}>{exam.subjects}</Text>
                <Text style={styles.examStatLabel}>Subjects</Text>
              </View>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderWelcomeSection()}
        {renderCurrentExamCard()}
        {renderQuickActions()}
        {renderAllExams()}
      </ScrollView>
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
    padding: 20,
  },
  welcomeSection: {
    marginBottom: 24,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  welcomeSubtext: {
    fontSize: 16,
    color: '#666666',
  },
  currentExamCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  currentExamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  currentExamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentExamIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  currentExamName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  currentExamDescription: {
    fontSize: 12,
    color: '#666666',
  },
  currentExamBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  currentExamBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#666666',
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  quickActionsSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    minWidth: (width - 52) / 2,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderLeftWidth: 4,
  },
  quickActionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    textAlign: 'center',
  },
  allExamsSection: {
    marginBottom: 20,
  },
  examCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  examCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  examCardIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  examCardInfo: {
    flex: 1,
  },
  examCardName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  examCardFullName: {
    fontSize: 11,
    color: '#666666',
    marginBottom: 2,
  },
  examCardDescription: {
    fontSize: 12,
    color: '#999999',
  },
  selectedBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  examCardStats: {
    flexDirection: 'row',
    gap: 24,
  },
  examStat: {
    alignItems: 'center',
  },
  examStatNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  examStatLabel: {
    fontSize: 11,
    color: '#666666',
  },
});

export default DashboardScreen;