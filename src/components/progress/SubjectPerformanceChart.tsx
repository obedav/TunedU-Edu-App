import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { ExamType, SubjectType } from '../../types/exam';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

const { width } = Dimensions.get('window');

interface SubjectComparison {
  subject: SubjectType;
  performances: {
    examType: ExamType;
    score: number;
    attempted: number;
    color: string;
  }[];
  overallAverage: number;
  bestExam: ExamType;
  worstExam: ExamType;
  trend: 'improving' | 'declining' | 'stable';
}

const SubjectPerformanceChart: React.FC = () => {
  const { examProgress } = useSelector((state: RootState) => state.userProgress);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const subjectComparisons: SubjectComparison[] = useMemo(() => {
    // Get all unique subjects across all exams
    const allSubjects = new Set<SubjectType>();
    examProgress.forEach(ep => {
      ep.subjects.forEach(sp => allSubjects.add(sp.subject));
    });

    return Array.from(allSubjects).map(subject => {
      const performances = examProgress.map(ep => {
        const subjectData = ep.subjects.find(sp => sp.subject === subject);
        return {
          examType: ep.examType,
          score: subjectData?.averageScore || 0,
          attempted: subjectData?.totalAttempted || 0,
          color: examColors[ep.examType],
        };
      }).filter(p => p.attempted > 0);

      // Calculate overall average (weighted by attempts)
      const totalScore = performances.reduce((acc, p) => acc + (p.score * p.attempted), 0);
      const totalAttempts = performances.reduce((acc, p) => acc + p.attempted, 0);
      const overallAverage = totalAttempts > 0 ? totalScore / totalAttempts : 0;

      // Find best and worst performing exams
      const bestPerformance = performances.reduce((best, current) =>
        current.score > best.score ? current : best,
        performances[0] || { examType: 'JAMB' as ExamType, score: 0 }
      );
      const worstPerformance = performances.reduce((worst, current) =>
        current.score < worst.score ? current : worst,
        performances[0] || { examType: 'JAMB' as ExamType, score: 0 }
      );

      return {
        subject,
        performances,
        overallAverage,
        bestExam: bestPerformance.examType,
        worstExam: worstPerformance.examType,
        trend: 'stable' as const, // Simple implementation
      };
    }).filter(sc => sc.performances.length > 0)
      .sort((a, b) => b.overallAverage - a.overallAverage);
  }, [examProgress]);

  const getPerformanceLevel = (score: number) => {
    if (score >= 80) return { level: 'Excellent', color: '#4CAF50' };
    if (score >= 70) return { level: 'Very Good', color: '#8BC34A' };
    if (score >= 60) return { level: 'Good', color: '#FF9800' };
    if (score >= 50) return { level: 'Fair', color: '#FF5722' };
    return { level: 'Needs Work', color: '#F44336' };
  };

  const renderPerformanceBar = (performances: SubjectComparison['performances']) => {
    const maxScore = Math.max(...performances.map(p => p.score), 100);

    return (
      <View style={styles.performanceBarContainer}>
        {performances.map((performance, index) => {
          const barHeight = (performance.score / maxScore) * 60;

          return (
            <View key={performance.examType} style={styles.performanceBarItem}>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.performanceBar,
                    {
                      height: Math.max(barHeight, 4),
                      backgroundColor: performance.color
                    }
                  ]}
                />
              </View>
              <Text style={styles.barLabel}>{performance.examType}</Text>
              <Text style={styles.barScore}>{Math.round(performance.score)}%</Text>
            </View>
          );
        })}
      </View>
    );
  };

  if (subjectComparisons.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No Subject Data Available</Text>
        <Text style={styles.emptyText}>
          Complete quizzes in different subjects to see performance comparisons.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Subject Performance Across Exams</Text>
      <Text style={styles.subtitle}>
        Compare your performance in each subject across JAMB, WAEC, and NECO
      </Text>

      {subjectComparisons.map((subjectComp, index) => {
        const performanceLevel = getPerformanceLevel(subjectComp.overallAverage);

        return (
          <View key={subjectComp.subject} style={styles.subjectCard}>
            <View style={styles.subjectHeader}>
              <View style={styles.subjectInfo}>
                <Text style={styles.subjectName}>{subjectComp.subject}</Text>
                <View style={styles.averageContainer}>
                  <Text style={styles.averageScore}>
                    {Math.round(subjectComp.overallAverage)}% overall
                  </Text>
                  <View style={[styles.levelBadge, { backgroundColor: performanceLevel.color }]}>
                    <Text style={styles.levelText}>{performanceLevel.level}</Text>
                  </View>
                </View>
              </View>
            </View>

            {renderPerformanceBar(subjectComp.performances)}

            <View style={styles.subjectInsights}>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Best in:</Text>
                <Text style={[styles.insightValue, { color: examColors[subjectComp.bestExam] }]}>
                  {subjectComp.bestExam}
                </Text>
              </View>

              {subjectComp.performances.length > 1 && subjectComp.bestExam !== subjectComp.worstExam && (
                <View style={styles.insightRow}>
                  <Text style={styles.insightLabel}>Focus on:</Text>
                  <Text style={[styles.insightValue, { color: examColors[subjectComp.worstExam] }]}>
                    {subjectComp.worstExam}
                  </Text>
                </View>
              )}

              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Total Questions:</Text>
                <Text style={styles.insightValue}>
                  {subjectComp.performances.reduce((acc, p) => acc + p.attempted, 0)}
                </Text>
              </View>
            </View>
          </View>
        );
      })}

      {/* Overall Insights */}
      <View style={styles.overallInsights}>
        <Text style={styles.insightsTitle}>📊 Overall Insights</Text>

        <View style={styles.insightCard}>
          <Text style={styles.insightCardTitle}>Top Subjects</Text>
          {subjectComparisons.slice(0, 3).map((subjectComp, index) => (
            <View key={subjectComp.subject} style={styles.topSubjectItem}>
              <Text style={styles.topSubjectRank}>#{index + 1}</Text>
              <Text style={styles.topSubjectName}>{subjectComp.subject}</Text>
              <Text style={styles.topSubjectScore}>
                {Math.round(subjectComp.overallAverage)}%
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.insightCard}>
          <Text style={styles.insightCardTitle}>Focus Areas</Text>
          {subjectComparisons.slice(-3).reverse().map((subjectComp, index) => (
            <View key={subjectComp.subject} style={styles.focusAreaItem}>
              <Text style={styles.focusAreaName}>{subjectComp.subject}</Text>
              <Text style={styles.focusAreaScore}>
                {Math.round(subjectComp.overallAverage)}%
              </Text>
              <Text style={styles.focusAreaRecommendation}>
                Practice more in {subjectComp.worstExam}
              </Text>
            </View>
          ))}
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
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  subjectCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  subjectHeader: {
    marginBottom: 16,
  },
  subjectInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  averageContainer: {
    alignItems: 'flex-end',
  },
  averageScore: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  performanceBarContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 80,
    marginBottom: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 8,
  },
  performanceBarItem: {
    alignItems: 'center',
    flex: 1,
  },
  barContainer: {
    height: 60,
    width: 20,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  performanceBar: {
    width: 20,
    borderRadius: 2,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
    marginTop: 4,
  },
  barScore: {
    fontSize: 9,
    color: '#666',
    marginTop: 2,
  },
  subjectInsights: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  insightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  insightLabel: {
    fontSize: 12,
    color: '#666',
  },
  insightValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  overallInsights: {
    marginTop: 20,
  },
  insightsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  insightCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  insightCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  topSubjectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  topSubjectRank: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    width: 30,
  },
  topSubjectName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  topSubjectScore: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  focusAreaItem: {
    marginBottom: 12,
  },
  focusAreaName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  focusAreaScore: {
    fontSize: 12,
    color: '#F44336',
    marginBottom: 2,
  },
  focusAreaRecommendation: {
    fontSize: 11,
    color: '#666',
    fontStyle: 'italic',
  },
});

export default SubjectPerformanceChart;