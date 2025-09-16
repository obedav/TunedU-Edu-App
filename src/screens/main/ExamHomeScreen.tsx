import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import { EXAM_CONFIGS } from '../../constants/examConfig';

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<MainStackParamList, 'ExamHome'>;
type RouteProp = RouteProp<MainStackParamList, 'ExamHome'>;

interface Subject {
  id: string;
  name: string;
  icon: string;
  questionsCount: number;
  completedQuestions: number;
  accuracy: number;
  isCore?: boolean;
}

interface StudyMode {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  sessionType: 'practice' | 'mock_exam' | 'topic_test' | 'timed_practice';
}

interface ExamStats {
  totalQuestions: number;
  completedQuestions: number;
  averageAccuracy: number;
  studyHours: number;
  currentStreak: number;
  estimatedReadiness: number;
}

const ExamHomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();

  const { examType } = route.params;

  const [refreshing, setRefreshing] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [examStats, setExamStats] = useState<ExamStats>({
    totalQuestions: 0,
    completedQuestions: 0,
    averageAccuracy: 0,
    studyHours: 0,
    currentStreak: 0,
    estimatedReadiness: 0,
  });

  const examConfig = EXAM_CONFIGS[examType];

  const studyModes: StudyMode[] = [
    {
      id: 'practice',
      title: 'Practice Mode',
      description: 'Unlimited practice with instant feedback',
      icon: '📚',
      color: '#4CAF50',
      sessionType: 'practice',
    },
    {
      id: 'mock_exam',
      title: 'Mock Exam',
      description: `Full ${examType} exam simulation`,
      icon: '🎯',
      color: '#F44336',
      sessionType: 'mock_exam',
    },
    {
      id: 'timed_practice',
      title: 'Timed Practice',
      description: 'Practice with time pressure',
      icon: '⏱️',
      color: '#FF9800',
      sessionType: 'timed_practice',
    },
    {
      id: 'topic_test',
      title: 'Topic Test',
      description: 'Focus on specific topics',
      icon: '🎪',
      color: '#9C27B0',
      sessionType: 'topic_test',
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

  useEffect(() => {
    loadExamData();
  }, [examType]);

  const loadExamData = async () => {
    try {
      // Load subjects and stats for the specific exam
      const mockSubjects: Subject[] = [
        {
          id: 'english',
          name: 'English Language',
          icon: '🔤',
          questionsCount: 800,
          completedQuestions: 245,
          accuracy: 78,
          isCore: true,
        },
        {
          id: 'mathematics',
          name: 'Mathematics',
          icon: '🔢',
          questionsCount: 750,
          completedQuestions: 180,
          accuracy: 65,
          isCore: true,
        },
        {
          id: 'physics',
          name: 'Physics',
          icon: '⚛️',
          questionsCount: 600,
          completedQuestions: 120,
          accuracy: 72,
        },
        {
          id: 'chemistry',
          name: 'Chemistry',
          icon: '🧪',
          questionsCount: 580,
          completedQuestions: 95,
          accuracy: 68,
        },
        {
          id: 'biology',
          name: 'Biology',
          icon: '🧬',
          questionsCount: 620,
          completedQuestions: 150,
          accuracy: 81,
        },
        {
          id: 'economics',
          name: 'Economics',
          icon: '💰',
          questionsCount: 450,
          completedQuestions: 80,
          accuracy: 75,
        },
      ];

      setSubjects(mockSubjects);

      const totalQuestions = mockSubjects.reduce((sum, s) => sum + s.questionsCount, 0);
      const completedQuestions = mockSubjects.reduce((sum, s) => sum + s.completedQuestions, 0);
      const averageAccuracy = mockSubjects.reduce((sum, s) => sum + s.accuracy, 0) / mockSubjects.length;

      setExamStats({
        totalQuestions,
        completedQuestions,
        averageAccuracy: Math.round(averageAccuracy),
        studyHours: 24,
        currentStreak: 5,
        estimatedReadiness: Math.round((completedQuestions / totalQuestions) * 100),
      });
    } catch (error) {
      console.error('Error loading exam data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadExamData();
    setRefreshing(false);
  };

  const handleSubjectPress = (subject: Subject) => {
    navigation.navigate('SubjectList', { examType });
  };

  const handleStudyModePress = (mode: StudyMode) => {
    navigation.navigate('Quiz', {
      examType,
      subjectId: 'mixed',
      sessionType: mode.sessionType,
    });
  };

  const renderExamHeader = () => (
    <View style={[styles.examHeader, { borderBottomColor: examColors[examType] }]}>
      <View style={styles.examHeaderContent}>
        <Text style={styles.examIcon}>{examIcons[examType]}</Text>
        <View style={styles.examInfo}>
          <Text style={[styles.examTitle, { color: examColors[examType] }]}>
            {examConfig.name}
          </Text>
          <Text style={styles.examDescription}>{examConfig.description}</Text>
        </View>
      </View>

      <View style={styles.examConfigInfo}>
        <View style={styles.configItem}>
          <Text style={styles.configValue}>{examConfig.duration}</Text>
          <Text style={styles.configLabel}>Duration</Text>
        </View>
        <View style={styles.configDivider} />
        <View style={styles.configItem}>
          <Text style={styles.configValue}>{examConfig.totalQuestions}</Text>
          <Text style={styles.configLabel}>Questions</Text>
        </View>
        <View style={styles.configDivider} />
        <View style={styles.configItem}>
          <Text style={styles.configValue}>{examConfig.passingScore}</Text>
          <Text style={styles.configLabel}>Pass Mark</Text>
        </View>
      </View>
    </View>
  );

  const renderProgressCard = () => (
    <View style={[styles.progressCard, { borderLeftColor: examColors[examType] }]}>
      <Text style={styles.progressTitle}>Your Progress</Text>

      <View style={styles.progressGrid}>
        <View style={styles.progressItem}>
          <Text style={styles.progressNumber}>{examStats.completedQuestions}</Text>
          <Text style={styles.progressLabel}>Questions Done</Text>
        </View>
        <View style={styles.progressItem}>
          <Text style={styles.progressNumber}>{examStats.averageAccuracy}%</Text>
          <Text style={styles.progressLabel}>Accuracy</Text>
        </View>
        <View style={styles.progressItem}>
          <Text style={styles.progressNumber}>{examStats.studyHours}h</Text>
          <Text style={styles.progressLabel}>Study Time</Text>
        </View>
        <View style={styles.progressItem}>
          <Text style={styles.progressNumber}>{examStats.currentStreak}</Text>
          <Text style={styles.progressLabel}>Day Streak</Text>
        </View>
      </View>

      <View style={styles.readinessContainer}>
        <Text style={styles.readinessLabel}>Exam Readiness</Text>
        <View style={styles.readinessBar}>
          <View
            style={[
              styles.readinessProgress,
              {
                width: `${examStats.estimatedReadiness}%`,
                backgroundColor: examColors[examType],
              },
            ]}
          />
        </View>
        <Text style={styles.readinessPercentage}>{examStats.estimatedReadiness}%</Text>
      </View>
    </View>
  );

  const renderStudyModes = () => (
    <View style={styles.studyModesSection}>
      <Text style={styles.sectionTitle}>Study Modes</Text>
      <View style={styles.studyModesGrid}>
        {studyModes.map((mode) => (
          <TouchableOpacity
            key={mode.id}
            style={[styles.studyModeCard, { borderColor: mode.color }]}
            onPress={() => handleStudyModePress(mode)}
            activeOpacity={0.8}
          >
            <Text style={styles.studyModeIcon}>{mode.icon}</Text>
            <Text style={[styles.studyModeTitle, { color: mode.color }]}>
              {mode.title}
            </Text>
            <Text style={styles.studyModeDescription}>{mode.description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderSubjects = () => (
    <View style={styles.subjectsSection}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Subjects</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('SubjectList', { examType })}
        >
          <Text style={[styles.viewAllText, { color: examColors[examType] }]}>
            View All
          </Text>
        </TouchableOpacity>
      </View>

      {subjects.slice(0, 4).map((subject) => (
        <TouchableOpacity
          key={subject.id}
          style={styles.subjectCard}
          onPress={() => handleSubjectPress(subject)}
          activeOpacity={0.8}
        >
          <View style={styles.subjectHeader}>
            <View style={styles.subjectInfo}>
              <Text style={styles.subjectIcon}>{subject.icon}</Text>
              <View>
                <View style={styles.subjectTitleRow}>
                  <Text style={styles.subjectName}>{subject.name}</Text>
                  {subject.isCore && (
                    <View style={styles.coreBadge}>
                      <Text style={styles.coreBadgeText}>Core</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.subjectProgress}>
                  {subject.completedQuestions}/{subject.questionsCount} questions
                </Text>
              </View>
            </View>
            <Text style={[styles.subjectAccuracy, { color: examColors[examType] }]}>
              {subject.accuracy}%
            </Text>
          </View>

          <View style={styles.subjectProgressBar}>
            <View
              style={[
                styles.subjectProgressFill,
                {
                  width: `${(subject.completedQuestions / subject.questionsCount) * 100}%`,
                  backgroundColor: examColors[examType],
                },
              ]}
            />
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderExamHeader()}
        {renderProgressCard()}
        {renderStudyModes()}
        {renderSubjects()}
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
    paddingBottom: 20,
  },
  examHeader: {
    padding: 20,
    borderBottomWidth: 3,
    marginBottom: 20,
  },
  examHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  examIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  examInfo: {
    flex: 1,
  },
  examTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  examDescription: {
    fontSize: 14,
    color: '#666666',
  },
  examConfigInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  configItem: {
    flex: 1,
    alignItems: 'center',
  },
  configValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  configLabel: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  configDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  progressGrid: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  progressItem: {
    flex: 1,
    alignItems: 'center',
  },
  progressNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  progressLabel: {
    fontSize: 11,
    color: '#666666',
    marginTop: 2,
  },
  readinessContainer: {
    alignItems: 'center',
  },
  readinessLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 8,
  },
  readinessBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  readinessProgress: {
    height: '100%',
    borderRadius: 4,
  },
  readinessPercentage: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666666',
  },
  studyModesSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  studyModesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  studyModeCard: {
    flex: 1,
    minWidth: (width - 52) / 2,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  studyModeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  studyModeTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  studyModeDescription: {
    fontSize: 11,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 14,
  },
  subjectsSection: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  subjectCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subjectInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  subjectIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  subjectTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  subjectName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333333',
    marginRight: 8,
  },
  coreBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  coreBadgeText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  subjectProgress: {
    fontSize: 12,
    color: '#666666',
  },
  subjectAccuracy: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  subjectProgressBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  subjectProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
});

export default ExamHomeScreen;