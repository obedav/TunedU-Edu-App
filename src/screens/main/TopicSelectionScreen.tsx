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

type NavigationProp = StackNavigationProp<MainStackParamList, 'TopicSelection'>;
type RouteProp = RouteProp<MainStackParamList, 'TopicSelection'>;

interface Topic {
  id: string;
  name: string;
  description: string;
  totalQuestions: number;
  completedQuestions: number;
  accuracy: number;
  difficulty: 'easy' | 'medium' | 'hard';
  subtopics: string[];
  estimatedTime: number; // minutes
}

interface StudyMode {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  sessionType: 'practice' | 'mock_exam' | 'topic_test' | 'timed_practice';
}

const TopicSelectionScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();

  const { examType, subjectId, subjectName } = route.params;

  const [topics, setTopics] = useState<Topic[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const examColor = examColors[examType];

  const studyModes: StudyMode[] = [
    {
      id: 'practice',
      title: 'Practice Mode',
      description: 'Study with instant feedback',
      icon: '📚',
      color: '#4CAF50',
      sessionType: 'practice',
    },
    {
      id: 'timed',
      title: 'Timed Practice',
      description: 'Practice under time pressure',
      icon: '⏱️',
      color: '#FF9800',
      sessionType: 'timed_practice',
    },
    {
      id: 'topic_test',
      title: 'Topic Test',
      description: 'Test your knowledge',
      icon: '🎯',
      color: '#F44336',
      sessionType: 'topic_test',
    },
  ];

  useEffect(() => {
    loadTopics();
  }, [examType, subjectId]);

  const loadTopics = async () => {
    // Mock data based on subject
    const getTopicsForSubject = (subjectId: string): Topic[] => {
      const commonTopics = {
        english: [
          {
            id: 'grammar',
            name: 'Grammar',
            description: 'Parts of speech, tenses, and sentence structure',
            totalQuestions: 120,
            completedQuestions: 45,
            accuracy: 78,
            difficulty: 'medium' as const,
            subtopics: ['Nouns', 'Verbs', 'Adjectives', 'Tenses'],
            estimatedTime: 30,
          },
          {
            id: 'comprehension',
            name: 'Comprehension',
            description: 'Reading and understanding passages',
            totalQuestions: 80,
            completedQuestions: 20,
            accuracy: 65,
            difficulty: 'hard' as const,
            subtopics: ['Narrative', 'Descriptive', 'Argumentative'],
            estimatedTime: 45,
          },
        ],
        mathematics: [
          {
            id: 'algebra',
            name: 'Algebra',
            description: 'Equations, inequalities, and functions',
            totalQuestions: 100,
            completedQuestions: 30,
            accuracy: 60,
            difficulty: 'hard' as const,
            subtopics: ['Linear Equations', 'Quadratic Equations', 'Functions'],
            estimatedTime: 40,
          },
          {
            id: 'geometry',
            name: 'Geometry',
            description: 'Shapes, angles, and measurements',
            totalQuestions: 90,
            completedQuestions: 35,
            accuracy: 72,
            difficulty: 'medium' as const,
            subtopics: ['Triangles', 'Circles', 'Polygons'],
            estimatedTime: 35,
          },
        ],
        physics: [
          {
            id: 'mechanics',
            name: 'Mechanics',
            description: 'Motion, forces, and energy',
            totalQuestions: 85,
            completedQuestions: 25,
            accuracy: 68,
            difficulty: 'hard' as const,
            subtopics: ['Kinematics', 'Dynamics', 'Energy'],
            estimatedTime: 50,
          },
          {
            id: 'waves',
            name: 'Waves and Sound',
            description: 'Wave properties and sound phenomena',
            totalQuestions: 70,
            completedQuestions: 40,
            accuracy: 75,
            difficulty: 'medium' as const,
            subtopics: ['Wave Properties', 'Sound Waves', 'Light Waves'],
            estimatedTime: 30,
          },
        ],
      };

      return commonTopics[subjectId as keyof typeof commonTopics] || [
        {
          id: 'general',
          name: 'General Topics',
          description: 'Core concepts and principles',
          totalQuestions: 100,
          completedQuestions: 20,
          accuracy: 70,
          difficulty: 'medium' as const,
          subtopics: ['Concept 1', 'Concept 2', 'Concept 3'],
          estimatedTime: 40,
        },
      ];
    };

    setTopics(getTopicsForSubject(subjectId));
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTopics();
    setRefreshing(false);
  };

  const handleTopicPress = (topic: Topic, mode: StudyMode) => {
    navigation.navigate('Quiz', {
      examType,
      subjectId,
      topicId: topic.id,
      sessionType: mode.sessionType,
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return '#4CAF50';
      case 'medium':
        return '#FF9800';
      case 'hard':
        return '#F44336';
      default:
        return '#666666';
    }
  };

  const renderTopicCard = (topic: Topic) => {
    const progressPercentage = (topic.completedQuestions / topic.totalQuestions) * 100;

    return (
      <View key={topic.id} style={styles.topicCard}>
        <View style={styles.topicHeader}>
          <View style={styles.topicInfo}>
            <Text style={styles.topicName}>{topic.name}</Text>
            <Text style={styles.topicDescription}>{topic.description}</Text>
          </View>
          <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(topic.difficulty) }]}>
            <Text style={styles.difficultyBadgeText}>
              {topic.difficulty.charAt(0).toUpperCase() + topic.difficulty.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.topicStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{topic.completedQuestions}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: examColor }]}>{topic.accuracy}%</Text>
            <Text style={styles.statLabel}>Accuracy</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{topic.estimatedTime}min</Text>
            <Text style={styles.statLabel}>Est. Time</Text>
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
        </View>

        <View style={styles.subtopicsContainer}>
          <Text style={styles.subtopicsTitle}>Subtopics:</Text>
          <Text style={styles.subtopicsText}>
            {topic.subtopics.join(' • ')}
          </Text>
        </View>

        <View style={styles.studyModesContainer}>
          {studyModes.map((mode) => (
            <TouchableOpacity
              key={mode.id}
              style={[styles.studyModeButton, { borderColor: mode.color }]}
              onPress={() => handleTopicPress(topic, mode)}
              activeOpacity={0.8}
            >
              <Text style={styles.studyModeIcon}>{mode.icon}</Text>
              <View style={styles.studyModeInfo}>
                <Text style={[styles.studyModeTitle, { color: mode.color }]}>
                  {mode.title}
                </Text>
                <Text style={styles.studyModeDescription}>
                  {mode.description}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderMixedPracticeCard = () => (
    <View style={[styles.mixedPracticeCard, { borderColor: examColor }]}>
      <View style={styles.mixedPracticeHeader}>
        <Text style={styles.mixedPracticeIcon}>🎲</Text>
        <View style={styles.mixedPracticeInfo}>
          <Text style={[styles.mixedPracticeTitle, { color: examColor }]}>
            Mixed Practice
          </Text>
          <Text style={styles.mixedPracticeDescription}>
            Practice questions from all topics in {subjectName}
          </Text>
        </View>
      </View>

      <View style={styles.mixedStudyModes}>
        {studyModes.map((mode) => (
          <TouchableOpacity
            key={`mixed-${mode.id}`}
            style={[styles.mixedModeButton, { backgroundColor: mode.color }]}
            onPress={() => navigation.navigate('Quiz', {
              examType,
              subjectId,
              sessionType: mode.sessionType,
            })}
            activeOpacity={0.8}
          >
            <Text style={styles.mixedModeIcon}>{mode.icon}</Text>
            <Text style={styles.mixedModeText}>{mode.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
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
        <View style={styles.header}>
          <Text style={[styles.subjectTitle, { color: examColor }]}>
            {subjectName}
          </Text>
          <Text style={styles.subjectSubtitle}>
            Choose a topic to practice or start mixed practice
          </Text>
        </View>

        {renderMixedPracticeCard()}

        <View style={styles.topicsSection}>
          <Text style={styles.sectionTitle}>Topics</Text>
          <Text style={styles.sectionSubtitle}>
            Focus on specific topics to improve understanding
          </Text>
          {topics.map(renderTopicCard)}
        </View>

        <View style={styles.recommendationsSection}>
          <Text style={styles.recommendationsTitle}>📈 Recommendations</Text>
          <Text style={styles.recommendationsText}>
            Based on your performance, we recommend focusing on topics with lower accuracy scores.
            Practice regularly to improve your understanding and speed.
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
  subjectTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subjectSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  mixedPracticeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    borderWidth: 2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  mixedPracticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  mixedPracticeIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  mixedPracticeInfo: {
    flex: 1,
  },
  mixedPracticeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  mixedPracticeDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  mixedStudyModes: {
    flexDirection: 'row',
    gap: 8,
  },
  mixedModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  mixedModeIcon: {
    fontSize: 16,
  },
  mixedModeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  topicsSection: {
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
  topicCard: {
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
  topicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  topicInfo: {
    flex: 1,
    marginRight: 12,
  },
  topicName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  topicDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  difficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  difficultyBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  topicStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  statLabel: {
    fontSize: 11,
    color: '#666666',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
  progressContainer: {
    marginBottom: 16,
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
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  subtopicsContainer: {
    marginBottom: 16,
  },
  subtopicsTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 4,
  },
  subtopicsText: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 18,
  },
  studyModesContainer: {
    gap: 8,
  },
  studyModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  studyModeIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  studyModeInfo: {
    flex: 1,
  },
  studyModeTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  studyModeDescription: {
    fontSize: 12,
    color: '#666666',
  },
  recommendationsSection: {
    backgroundColor: '#F8F9FA',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  recommendationsText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    textAlign: 'center',
  },
});

export default TopicSelectionScreen;