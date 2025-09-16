import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<MainStackParamList, 'Result'>;
type RouteProp = RouteProp<MainStackParamList, 'Result'>;

const ResultScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();

  const { sessionId, examType, score, totalQuestions } = route.params;

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const examColor = examColors[examType];
  const percentage = Math.round((score / totalQuestions) * 100);

  const getPerformanceLevel = (percentage: number) => {
    if (percentage >= 80) return { level: 'Excellent', icon: '🏆', color: '#4CAF50' };
    if (percentage >= 70) return { level: 'Very Good', icon: '🎯', color: '#8BC34A' };
    if (percentage >= 60) return { level: 'Good', icon: '👍', color: '#FF9800' };
    if (percentage >= 50) return { level: 'Fair', icon: '📚', color: '#FF5722' };
    return { level: 'Needs Improvement', icon: '💪', color: '#F44336' };
  };

  const performance = getPerformanceLevel(percentage);

  const handleContinuePracticing = () => {
    navigation.navigate('Dashboard');
  };

  const handleRetakeQuiz = () => {
    navigation.goBack();
  };

  const handleViewProgress = () => {
    navigation.navigate('Progress', { examType });
  };

  const renderScoreCard = () => (
    <View style={[styles.scoreCard, { borderColor: examColor }]}>
      <View style={styles.scoreHeader}>
        <Text style={styles.scoreIcon}>{performance.icon}</Text>
        <Text style={[styles.performanceLevel, { color: performance.color }]}>
          {performance.level}
        </Text>
      </View>

      <View style={styles.scoreDisplay}>
        <Text style={[styles.scoreNumber, { color: examColor }]}>
          {score}/{totalQuestions}
        </Text>
        <Text style={styles.scoreLabel}>Questions Correct</Text>
      </View>

      <View style={styles.percentageContainer}>
        <Text style={[styles.percentageText, { color: performance.color }]}>
          {percentage}%
        </Text>
        <View style={styles.percentageBar}>
          <View
            style={[
              styles.percentageFill,
              {
                width: `${percentage}%`,
                backgroundColor: performance.color,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );

  const renderExamSpecificFeedback = () => {
    const getFeedback = () => {
      switch (examType) {
        case 'JAMB':
          if (percentage >= 70) {
            return {
              title: '🎓 JAMB Ready!',
              message: 'Great performance! You\'re well-prepared for JAMB UTME. Keep practicing to maintain this level.',
              tips: [
                'Focus on speed during actual exam',
                'Review past questions regularly',
                'Take full mock exams weekly',
              ],
            };
          } else if (percentage >= 50) {
            return {
              title: '📚 Good Progress',
              message: 'You\'re on the right track! With more practice, you can achieve your target JAMB score.',
              tips: [
                'Identify and focus on weak areas',
                'Practice more timed sessions',
                'Join study groups for better learning',
              ],
            };
          } else {
            return {
              title: '💪 Keep Practicing',
              message: 'Don\'t give up! Every expert was once a beginner. Focus on understanding concepts.',
              tips: [
                'Start with easier topics first',
                'Get a study plan and stick to it',
                'Consider getting extra help',
              ],
            };
          }

        case 'WAEC':
          if (percentage >= 75) {
            return {
              title: '⭐ Excellent Work!',
              message: 'Outstanding performance! You\'re likely to get A1-B3 in WAEC. Keep up the excellent work.',
              tips: [
                'Practice essay writing skills',
                'Focus on practical questions',
                'Review past WAEC papers',
              ],
            };
          } else {
            return {
              title: '📈 Room for Improvement',
              message: 'Good effort! With focused study, you can improve your WAEC grade significantly.',
              tips: [
                'Work on weak subject areas',
                'Practice more objective questions',
                'Form study groups with classmates',
              ],
            };
          }

        case 'NECO':
          if (percentage >= 75) {
            return {
              title: '🌟 Fantastic!',
              message: 'Excellent preparation for NECO! You\'re likely to score very well in the actual exam.',
              tips: [
                'Continue regular practice',
                'Focus on recent NECO trends',
                'Practice time management',
              ],
            };
          } else {
            return {
              title: '🎯 Good Effort',
              message: 'Nice work! Keep practicing to boost your confidence for the NECO examination.',
              tips: [
                'Review NECO syllabus thoroughly',
                'Practice with recent past questions',
                'Work on speed and accuracy',
              ],
            };
          }

        default:
          return {
            title: '📊 Result Summary',
            message: 'Keep practicing to improve your performance.',
            tips: ['Regular practice', 'Focus on weak areas', 'Take more tests'],
          };
      }
    };

    const feedback = getFeedback();

    return (
      <View style={styles.feedbackCard}>
        <Text style={styles.feedbackTitle}>{feedback.title}</Text>
        <Text style={styles.feedbackMessage}>{feedback.message}</Text>

        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Tips for Improvement:</Text>
          {feedback.tips.map((tip, index) => (
            <Text key={index} style={styles.tipText}>
              • {tip}
            </Text>
          ))}
        </View>
      </View>
    );
  };

  const renderActionButtons = () => (
    <View style={styles.actionContainer}>
      <TouchableOpacity
        style={[styles.actionButton, styles.primaryButton, { backgroundColor: examColor }]}
        onPress={handleContinuePracticing}
      >
        <Text style={styles.primaryButtonText}>Continue Practicing</Text>
      </TouchableOpacity>

      <View style={styles.secondaryButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={handleRetakeQuiz}
        >
          <Text style={styles.secondaryButtonText}>Retake Quiz</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={handleViewProgress}
        >
          <Text style={styles.secondaryButtonText}>View Progress</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: examColor }]}>
            Quiz Complete! 🎉
          </Text>
          <Text style={styles.headerSubtitle}>
            {examType} Practice Session
          </Text>
        </View>

        {renderScoreCard()}
        {renderExamSpecificFeedback()}
        {renderActionButtons()}

        <View style={styles.shareContainer}>
          <Text style={styles.shareTitle}>📱 Share Your Achievement</Text>
          <Text style={styles.shareText}>
            Share your progress with friends and motivate each other!
          </Text>
          <TouchableOpacity style={styles.shareButton}>
            <Text style={styles.shareButtonText}>Share Result</Text>
          </TouchableOpacity>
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
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  scoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 2,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  scoreHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  performanceLevel: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  scoreDisplay: {
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  scoreLabel: {
    fontSize: 16,
    color: '#666666',
  },
  percentageContainer: {
    alignItems: 'center',
    width: '100%',
  },
  percentageText: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  percentageBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  percentageFill: {
    height: '100%',
    borderRadius: 4,
  },
  feedbackCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  feedbackTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
    textAlign: 'center',
  },
  feedbackMessage: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 20,
  },
  tipsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  tipText: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 6,
  },
  actionContainer: {
    marginBottom: 24,
  },
  actionButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButton: {
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  secondaryButtonText: {
    color: '#333333',
    fontSize: 16,
    fontWeight: '600',
  },
  shareContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  shareTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 8,
  },
  shareText: {
    fontSize: 14,
    color: '#1976D2',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  shareButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ResultScreen;