import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { ExamType, SubjectType } from '../../types/exam';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

const { width } = Dimensions.get('window');

interface CrossExamPerformance {
  examType: ExamType;
  averageScore: number;
  bestScore: number;
  totalAttempted: number;
  totalTimeSpent: number;
  strongSubjects: SubjectType[];
  weakSubjects: SubjectType[];
  recentTrend: 'improving' | 'declining' | 'stable';
  color: string;
}

interface CrossExamDashboardProps {
  onExamSelect?: (examType: ExamType) => void;
}

const CrossExamDashboard: React.FC<CrossExamDashboardProps> = ({ onExamSelect }) => {
  const { examProgress } = useSelector((state: RootState) => state.userProgress);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const crossExamData: CrossExamPerformance[] = useMemo(() => {
    return examProgress.map(ep => {
      // Calculate subject performance
      const subjectPerformances = ep.subjects.map(sp => ({
        subject: sp.subject,
        score: sp.averageScore
      }));

      const strongSubjects = subjectPerformances
        .filter(sp => sp.score >= 75)
        .map(sp => sp.subject)
        .slice(0, 3);

      const weakSubjects = subjectPerformances
        .filter(sp => sp.score < 60)
        .map(sp => sp.subject)
        .slice(0, 3);

      // Calculate trend based on recent results
      const recentResults = ep.recentResults.slice(0, 5);
      let trend: 'improving' | 'declining' | 'stable' = 'stable';

      if (recentResults.length >= 3) {
        const firstHalf = recentResults.slice(-3, -1);
        const secondHalf = recentResults.slice(-2);
        const firstAvg = firstHalf.reduce((acc, r) => acc + r.score, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((acc, r) => acc + r.score, 0) / secondHalf.length;

        if (secondAvg > firstAvg + 5) trend = 'improving';
        else if (secondAvg < firstAvg - 5) trend = 'declining';
      }

      return {
        examType: ep.examType,
        averageScore: ep.averageScore,
        bestScore: ep.bestScore,
        totalAttempted: ep.totalAttempted,
        totalTimeSpent: ep.totalTimeSpent,
        strongSubjects,
        weakSubjects,
        recentTrend: trend,
        color: examColors[ep.examType],
      };
    });
  }, [examProgress]);

  const getBestPerformingExam = () => {
    if (crossExamData.length === 0) return null;
    return crossExamData.reduce((best, current) => {
      // Normalize scores for comparison
      const currentNormalized = current.examType === 'JAMB'
        ? (current.averageScore / 400) * 100
        : current.averageScore;
      const bestNormalized = best.examType === 'JAMB'
        ? (best.averageScore / 400) * 100
        : best.averageScore;

      return currentNormalized > bestNormalized ? current : best;
    });
  };

  const getCommonStrengths = () => {
    const subjectCounts: Record<string, number> = {};

    crossExamData.forEach(exam => {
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
    const subjectCounts: Record<string, number> = {};

    crossExamData.forEach(exam => {
      exam.weakSubjects.forEach(subject => {
        subjectCounts[subject] = (subjectCounts[subject] || 0) + 1;
      });
    });

    return Object.entries(subjectCounts)
      .filter(([_, count]) => count >= 2)
      .map(([subject, _]) => subject)
      .slice(0, 3);
  };

  const getTrendIcon = (trend: 'improving' | 'declining' | 'stable') => {
    switch (trend) {
      case 'improving': return '📈';
      case 'declining': return '📉';
      default: return '➖';
    }
  };

  const formatScore = (score: number, examType: ExamType) => {
    if (examType === 'JAMB') {
      return `${Math.round(score)}/400`;
    }
    return `${Math.round(score)}%`;
  };

  const bestExam = getBestPerformingExam();
  const commonStrengths = getCommonStrengths();
  const commonWeaknesses = getCommonWeaknesses();

  if (crossExamData.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cross-Exam Performance</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            Take quizzes in multiple exam formats to see your cross-exam comparison.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Cross-Exam Performance Dashboard</Text>

      {/* Overview Cards */}
      <View style={styles.overviewContainer}>
        {crossExamData.map((exam) => (
          <TouchableOpacity
            key={exam.examType}
            style={[styles.examCard, { borderColor: exam.color }]}
            onPress={() => onExamSelect?.(exam.examType)}
            activeOpacity={0.8}
          >
            <View style={[styles.examHeader, { backgroundColor: exam.color }]}>
              <Text style={styles.examTitle}>{exam.examType}</Text>
              <Text style={styles.examScore}>
                {formatScore(exam.averageScore, exam.examType)}
              </Text>
            </View>

            <View style={styles.examBody}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Best Score:</Text>
                <Text style={styles.statValue}>
                  {formatScore(exam.bestScore, exam.examType)}
                </Text>
              </View>

              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Attempts:</Text>
                <Text style={styles.statValue}>{exam.totalAttempted}</Text>
              </View>

              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Study Time:</Text>
                <Text style={styles.statValue}>{exam.totalTimeSpent}h</Text>
              </View>

              <View style={styles.trendContainer}>
                <Text style={styles.trendIcon}>{getTrendIcon(exam.recentTrend)}</Text>
                <Text style={[styles.trendText, { color: exam.color }]}>
                  {exam.recentTrend.charAt(0).toUpperCase() + exam.recentTrend.slice(1)}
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
          <View style={[styles.bestPerformanceCard, { borderColor: bestExam.color }]}>
            <Text style={styles.bestExamText}>
              {bestExam.examType} - {formatScore(bestExam.averageScore, bestExam.examType)}
            </Text>
            <Text style={styles.bestPerformanceDescription}>
              Your strongest exam format with {bestExam.totalAttempted} attempts completed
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
          <Text style={styles.insightText}>
            These subjects consistently perform well across exam formats
          </Text>
        </View>
      )}

      {/* Common Weaknesses */}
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
            • JAMB emphasizes speed and accuracy with standardized timing
          </Text>
          <Text style={styles.insightText}>
            • WAEC balances objective and theory questions requiring depth
          </Text>
          <Text style={styles.insightText}>
            • NECO follows similar patterns to WAEC with regional variations
          </Text>
          <Text style={styles.insightText}>
            • Cross-format practice builds comprehensive exam readiness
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
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  trendIcon: {
    fontSize: 16,
    marginRight: 5,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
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
    marginBottom: 10,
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
  },
  insightText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 8,
  },
  insightsContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
  },
});

export default CrossExamDashboard;