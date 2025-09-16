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

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<MainStackParamList, 'SubjectList'>;
type RouteProp = RouteProp<MainStackParamList, 'SubjectList'>;

interface Subject {
  id: string;
  name: string;
  icon: string;
  description: string;
  totalQuestions: number;
  completedQuestions: number;
  accuracy: number;
  topics: number;
  isCore: boolean;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const SubjectListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();

  const { examType } = route.params;

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const examColor = examColors[examType];

  useEffect(() => {
    loadSubjects();
  }, [examType]);

  const loadSubjects = async () => {
    // Mock data - replace with actual API call
    const mockSubjects: Subject[] = [
      {
        id: 'english',
        name: 'English Language',
        icon: '🔤',
        description: 'Grammar, comprehension, and composition',
        totalQuestions: 800,
        completedQuestions: 245,
        accuracy: 78,
        topics: 12,
        isCore: true,
        difficulty: 'intermediate',
      },
      {
        id: 'mathematics',
        name: 'Mathematics',
        icon: '🔢',
        description: 'Algebra, geometry, and statistics',
        totalQuestions: 750,
        completedQuestions: 180,
        accuracy: 65,
        topics: 15,
        isCore: true,
        difficulty: 'advanced',
      },
      {
        id: 'physics',
        name: 'Physics',
        icon: '⚛️',
        description: 'Mechanics, waves, and electricity',
        totalQuestions: 600,
        completedQuestions: 120,
        accuracy: 72,
        topics: 10,
        isCore: false,
        difficulty: 'advanced',
      },
      {
        id: 'chemistry',
        name: 'Chemistry',
        icon: '🧪',
        description: 'Organic, inorganic, and physical chemistry',
        totalQuestions: 580,
        completedQuestions: 95,
        accuracy: 68,
        topics: 9,
        isCore: false,
        difficulty: 'intermediate',
      },
      {
        id: 'biology',
        name: 'Biology',
        icon: '🧬',
        description: 'Botany, zoology, and human biology',
        totalQuestions: 620,
        completedQuestions: 150,
        accuracy: 81,
        topics: 11,
        isCore: false,
        difficulty: 'intermediate',
      },
      {
        id: 'economics',
        name: 'Economics',
        icon: '💰',
        description: 'Micro and macro economics',
        totalQuestions: 450,
        completedQuestions: 80,
        accuracy: 75,
        topics: 8,
        isCore: false,
        difficulty: 'beginner',
      },
      {
        id: 'government',
        name: 'Government',
        icon: '🏛️',
        description: 'Political science and governance',
        totalQuestions: 400,
        completedQuestions: 60,
        accuracy: 70,
        topics: 7,
        isCore: false,
        difficulty: 'beginner',
      },
      {
        id: 'geography',
        name: 'Geography',
        icon: '🌍',
        description: 'Physical and human geography',
        totalQuestions: 420,
        completedQuestions: 90,
        accuracy: 73,
        topics: 9,
        isCore: false,
        difficulty: 'intermediate',
      },
    ];

    setSubjects(mockSubjects);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSubjects();
    setRefreshing(false);
  };

  const handleSubjectPress = (subject: Subject) => {
    navigation.navigate('TopicSelection', {
      examType,
      subjectId: subject.id,
      subjectName: subject.name,
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return '#4CAF50';
      case 'intermediate':
        return '#FF9800';
      case 'advanced':
        return '#F44336';
      default:
        return '#666666';
    }
  };

  const renderSubjectCard = (subject: Subject) => {
    const progressPercentage = (subject.completedQuestions / subject.totalQuestions) * 100;

    return (
      <TouchableOpacity
        key={subject.id}
        style={styles.subjectCard}
        onPress={() => handleSubjectPress(subject)}
        activeOpacity={0.8}
      >
        <View style={styles.subjectHeader}>
          <View style={styles.subjectIcon}>
            <Text style={styles.subjectIconText}>{subject.icon}</Text>
          </View>
          <View style={styles.subjectInfo}>
            <View style={styles.subjectTitleRow}>
              <Text style={styles.subjectName}>{subject.name}</Text>
              <View style={styles.badges}>
                {subject.isCore && (
                  <View style={[styles.coreBadge, { backgroundColor: examColor }]}>
                    <Text style={styles.coreBadgeText}>Core</Text>
                  </View>
                )}
                <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(subject.difficulty) }]}>
                  <Text style={styles.difficultyBadgeText}>
                    {subject.difficulty.charAt(0).toUpperCase() + subject.difficulty.slice(1)}
                  </Text>
                </View>
              </View>
            </View>
            <Text style={styles.subjectDescription}>{subject.description}</Text>
          </View>
        </View>

        <View style={styles.subjectStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{subject.completedQuestions}</Text>
            <Text style={styles.statLabel}>Questions Done</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: examColor }]}>{subject.accuracy}%</Text>
            <Text style={styles.statLabel}>Accuracy</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{subject.topics}</Text>
            <Text style={styles.statLabel}>Topics</Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Progress</Text>
            <Text style={styles.progressPercentage}>{Math.round(progressPercentage)}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${progressPercentage}%`,
                  backgroundColor: examColor,
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {subject.completedQuestions} of {subject.totalQuestions} questions
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const coreSubjects = subjects.filter(s => s.isCore);
  const electiveSubjects = subjects.filter(s => !s.isCore);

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
        <View style={styles.header}>
          <Text style={[styles.examTitle, { color: examColor }]}>
            {examType} Subjects
          </Text>
          <Text style={styles.examSubtitle}>
            Choose a subject to start practicing
          </Text>
        </View>

        {coreSubjects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Core Subjects</Text>
            <Text style={styles.sectionSubtitle}>
              Required subjects for {examType} examination
            </Text>
            {coreSubjects.map(renderSubjectCard)}
          </View>
        )}

        {electiveSubjects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Elective Subjects</Text>
            <Text style={styles.sectionSubtitle}>
              Choose subjects based on your course requirements
            </Text>
            {electiveSubjects.map(renderSubjectCard)}
          </View>
        )}

        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>💡 Study Tips</Text>
          <Text style={styles.tipsText}>
            • Focus on core subjects first{'\n'}
            • Practice regularly to improve accuracy{'\n'}
            • Review topics with low scores{'\n'}
            • Take mock exams to test readiness
          </Text>
        </View>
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
  header: {
    marginBottom: 24,
    alignItems: 'center',
  },
  examTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  examSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  section: {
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
  subjectCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  subjectIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  subjectIconText: {
    fontSize: 24,
  },
  subjectInfo: {
    flex: 1,
  },
  subjectTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  subjectName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    flex: 1,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
  },
  coreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  coreBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  subjectDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  subjectStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  progressContainer: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  tipsSection: {
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 16,
    marginTop: 16,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  tipsText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 22,
  },
});

export default SubjectListScreen;