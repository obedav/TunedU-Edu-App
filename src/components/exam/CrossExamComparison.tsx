import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { ExamType } from '../../types/exam';

interface ComparisonData {
  examType: ExamType;
  score: number;
  grade?: string;
  totalQuestions: number;
  correctAnswers: number;
  timeSpent: number; // in minutes
  subjects: string[];
  strongSubjects: string[];
  weakSubjects: string[];
}

interface CrossExamComparisonProps {
  data: ComparisonData[];
  onExamSwitch: (examType: ExamType) => void;
}

const CrossExamComparison: React.FC<CrossExamComparisonProps> = ({
  data,
  onExamSwitch,
}) => {
  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const getPerformanceLevel = (score: number, examType: ExamType) => {
    if (examType === 'JAMB') {
      if (score >= 300) return 'Excellent';
      if (score >= 250) return 'Very Good';
      if (score >= 200) return 'Good';
      if (score >= 150) return 'Fair';
      return 'Needs Improvement';
    } else {
      // WAEC/NECO percentage based
      if (score >= 80) return 'Excellent';
      if (score >= 70) return 'Very Good';
      if (score >= 60) return 'Good';
      if (score >= 50) return 'Fair';
      return 'Needs Improvement';
    }
  };

  const getPerformanceColor = (score: number, examType: ExamType) => {
    const level = getPerformanceLevel(score, examType);
    switch (level) {
      case 'Excellent': return '#4CAF50';
      case 'Very Good': return '#8BC34A';
      case 'Good': return '#FF9800';
      case 'Fair': return '#FF5722';
      default: return '#F44336';
    }
  };

  const formatScore = (score: number, examType: ExamType, grade?: string) => {
    if (examType === 'JAMB') {
      return `${score}/400`;
    }
    return grade ? `${score}% (${grade})` : `${score}%`;
  };

  const getBestPerformingExam = () => {
    if (data.length === 0) return null;

    return data.reduce((best, current) => {
      // Normalize scores for comparison
      const currentNormalized = current.examType === 'JAMB'
        ? (current.score / 400) * 100
        : current.score;
      const bestNormalized = best.examType === 'JAMB'
        ? (best.score / 400) * 100
        : best.score;

      return currentNormalized > bestNormalized ? current : best;
    });
  };

  const getCommonStrengths = () => {
    const subjectCounts: { [key: string]: number } = {};

    data.forEach(exam => {
      exam.strongSubjects.forEach(subject => {
        subjectCounts[subject] = (subjectCounts[subject] || 0) + 1;
      });
    });

    return Object.entries(subjectCounts)
      .filter(([_, count]) => count >= 2)
      .map(([subject, _]) => subject)
      .slice(0, 3);
  };

  const getCommonWeaknesses = () => {
    const subjectCounts: { [key: string]: number } = {};

    data.forEach(exam => {
      exam.weakSubjects.forEach(subject => {
        subjectCounts[subject] = (subjectCounts[subject] || 0) + 1;
      });
    });

    return Object.entries(subjectCounts)
      .filter(([_, count]) => count >= 2)
      .map(([subject, _]) => subject)
      .slice(0, 3);
  };

  const bestExam = getBestPerformingExam();
  const commonStrengths = getCommonStrengths();
  const commonWeaknesses = getCommonWeaknesses();

  if (data.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cross-Exam Performance</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            Complete quizzes in multiple exam formats to see your cross-exam comparison.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Cross-Exam Performance Comparison</Text>

      {/* Overview Cards */}
      <View style={styles.overviewContainer}>
        {data.map((exam) => (
          <TouchableOpacity
            key={exam.examType}
            style={[styles.examCard, { borderColor: examColors[exam.examType] }]}
            onPress={() => onExamSwitch(exam.examType)}
          >
            <View style={[styles.examHeader, { backgroundColor: examColors[exam.examType] }]}>
              <Text style={styles.examTitle}>{exam.examType}</Text>
              <Text style={styles.examScore}>
                {formatScore(exam.score, exam.examType, exam.grade)}
              </Text>
            </View>

            <View style={styles.examBody}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Questions:</Text>
                <Text style={styles.statValue}>
                  {exam.correctAnswers}/{exam.totalQuestions}
                </Text>
              </View>

              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Accuracy:</Text>
                <Text style={styles.statValue}>
                  {Math.round((exam.correctAnswers / exam.totalQuestions) * 100)}%
                </Text>
              </View>

              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Time:</Text>
                <Text style={styles.statValue}>{exam.timeSpent}min</Text>
              </View>

              <View style={[
                styles.performanceIndicator,
                { backgroundColor: getPerformanceColor(exam.score, exam.examType) }
              ]}>
                <Text style={styles.performanceText}>
                  {getPerformanceLevel(exam.score, exam.examType)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Best Performance */}
      {bestExam && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>🏆 Best Performance</Text>
          <View style={[styles.bestPerformanceCard, { borderColor: examColors[bestExam.examType] }]}>
            <Text style={styles.bestExamText}>
              {bestExam.examType} - {formatScore(bestExam.score, bestExam.examType, bestExam.grade)}
            </Text>
            <Text style={styles.bestPerformanceDescription}>
              {getPerformanceLevel(bestExam.score, bestExam.examType)} performance with{' '}
              {Math.round((bestExam.correctAnswers / bestExam.totalQuestions) * 100)}% accuracy
            </Text>
          </View>
        </View>
      )}

      {/* Common Strengths */}
      {commonStrengths.length > 0 && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>💪 Common Strengths</Text>
          <View style={styles.subjectsContainer}>
            {commonStrengths.map((subject, index) => (
              <View key={index} style={[styles.subjectChip, styles.strengthChip]}>
                <Text style={styles.strengthText}>{subject}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Areas for Improvement */}
      {commonWeaknesses.length > 0 && (
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>📈 Areas for Improvement</Text>
          <View style={styles.subjectsContainer}>
            {commonWeaknesses.map((subject, index) => (
              <View key={index} style={[styles.subjectChip, styles.weaknessChip]}>
                <Text style={styles.weaknessText}>{subject}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.improvementTip}>
            💡 Focus on these subjects across all exam formats for maximum improvement
          </Text>
        </View>
      )}

      {/* Format Comparison Insights */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>🔍 Format Insights</Text>
        <View style={styles.insightsContainer}>
          <Text style={styles.insightText}>
            • JAMB focuses on speed and accuracy with 4-option MCQs
          </Text>
          <Text style={styles.insightText}>
            • WAEC includes both objectives and theory questions
          </Text>
          <Text style={styles.insightText}>
            • NECO has similar formats to WAEC with different difficulty curves
          </Text>
          <Text style={styles.insightText}>
            • Cross-format practice improves overall exam readiness
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  overviewContainer: {
    marginBottom: 30,
  },
  examCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 2,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  examTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  examScore: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  examBody: {
    padding: 15,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  performanceIndicator: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  performanceText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  sectionContainer: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  bestPerformanceCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
  },
  bestExamText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  bestPerformanceDescription: {
    fontSize: 14,
    color: '#666',
  },
  subjectsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  subjectChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  strengthChip: {
    backgroundColor: '#E8F5E8',
  },
  weaknessChip: {
    backgroundColor: '#FFEBEE',
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2E7D32',
  },
  weaknessText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#C62828',
  },
  improvementTip: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 10,
  },
  insightsContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
  },
  insightText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 8,
  },
});

export default CrossExamComparison;