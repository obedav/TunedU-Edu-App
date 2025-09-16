import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { ExamType, SubjectType } from '../../types/exam';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { updateStudyPlan } from '../../store/slices/userProgressSlice';

interface StudyRecommendation {
  id: string;
  type: 'weak_subject' | 'time_allocation' | 'exam_priority' | 'streak_maintenance' | 'achievement_unlock';
  title: string;
  description: string;
  examType?: ExamType;
  subject?: SubjectType;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: number; // in minutes
  action?: () => void;
  progress?: number; // 0-100
}

interface StudyRecommendationsProps {
  onStartStudy?: (examType: ExamType, subject?: SubjectType) => void;
}

const StudyRecommendations: React.FC<StudyRecommendationsProps> = ({ onStartStudy }) => {
  const dispatch = useDispatch();
  const { examProgress, overallStats, studyPlan } = useSelector((state: RootState) => state.userProgress);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const recommendations: StudyRecommendation[] = useMemo(() => {
    const recs: StudyRecommendation[] = [];

    // 1. Weak Subject Recommendations
    examProgress.forEach(ep => {
      ep.subjects.forEach(sp => {
        if (sp.averageScore < 60 && sp.totalAttempted >= 5) {
          recs.push({
            id: `weak_${ep.examType}_${sp.subject}`,
            type: 'weak_subject',
            title: `Improve ${sp.subject} in ${ep.examType}`,
            description: `Your ${sp.subject} score is ${Math.round(sp.averageScore)}%. Focus on this subject to boost your ${ep.examType} performance.`,
            examType: ep.examType,
            subject: sp.subject,
            priority: sp.averageScore < 45 ? 'high' : 'medium',
            estimatedTime: 30,
            action: () => onStartStudy?.(ep.examType, sp.subject),
            progress: Math.max(0, sp.averageScore - 30) / 0.7, // Progress from 30% to 100%
          });
        }
      });
    });

    // 2. Time Allocation Recommendations
    const totalStudyTime = overallStats.totalTimeStudied;
    const examTimeDistribution = examProgress.map(ep => ({
      examType: ep.examType,
      timeSpent: ep.totalTimeSpent,
      averageScore: ep.averageScore,
    }));

    // Find exam with low time but potential for improvement
    examTimeDistribution.forEach(etd => {
      if (etd.timeSpent < totalStudyTime * 0.2 && etd.averageScore < 70) {
        recs.push({
          id: `time_${etd.examType}`,
          type: 'time_allocation',
          title: `Increase ${etd.examType} Study Time`,
          description: `You've spent only ${etd.timeSpent}h on ${etd.examType}. Consider allocating more time to improve your ${Math.round(etd.averageScore)}% average.`,
          examType: etd.examType,
          priority: 'medium',
          estimatedTime: 45,
          action: () => onStartStudy?.(etd.examType),
        });
      }
    });

    // 3. Exam Priority Recommendations
    if (studyPlan.targetExam) {
      const targetExamProgress = examProgress.find(ep => ep.examType === studyPlan.targetExam);
      if (targetExamProgress && targetExamProgress.averageScore < 75) {
        recs.push({
          id: `priority_${studyPlan.targetExam}`,
          type: 'exam_priority',
          title: `Focus on Target Exam: ${studyPlan.targetExam}`,
          description: `Your target exam ${studyPlan.targetExam} needs attention. Current average: ${Math.round(targetExamProgress.averageScore)}%`,
          examType: studyPlan.targetExam,
          priority: 'high',
          estimatedTime: 60,
          action: () => onStartStudy?.(studyPlan.targetExam),
        });
      }
    }

    // 4. Streak Maintenance
    if (overallStats.currentStreak >= 3 && overallStats.currentStreak < 7) {
      recs.push({
        id: 'streak_maintenance',
        type: 'streak_maintenance',
        title: `Maintain Your ${overallStats.currentStreak}-Day Streak`,
        description: `You're on a great ${overallStats.currentStreak}-day study streak! Keep it going with a quick practice session.`,
        priority: 'medium',
        estimatedTime: 15,
        action: () => {
          const bestExam = examProgress.reduce((best, current) =>
            current.averageScore > best.averageScore ? current : best
          );
          onStartStudy?.(bestExam.examType);
        },
        progress: (overallStats.currentStreak / 7) * 100,
      });
    }

    // 5. Achievement Unlock Recommendations
    examProgress.forEach(ep => {
      // Close to milestone achievements
      if (ep.totalAttempted >= 45 && ep.totalAttempted < 50) {
        recs.push({
          id: `achievement_${ep.examType}_50`,
          type: 'achievement_unlock',
          title: `Unlock "Half Century" Badge`,
          description: `Answer ${50 - ep.totalAttempted} more questions in ${ep.examType} to unlock the Half Century achievement!`,
          examType: ep.examType,
          priority: 'low',
          estimatedTime: 20,
          action: () => onStartStudy?.(ep.examType),
          progress: (ep.totalAttempted / 50) * 100,
        });
      }

      // Score improvement milestones
      const normalizedScore = ep.examType === 'JAMB' ? (ep.averageScore / 400) * 100 : ep.averageScore;
      if (normalizedScore >= 75 && normalizedScore < 80) {
        recs.push({
          id: `achievement_${ep.examType}_80`,
          type: 'achievement_unlock',
          title: `Reach 80% Average in ${ep.examType}`,
          description: `You're at ${Math.round(normalizedScore)}% average. Push to 80% to unlock the Excellence badge!`,
          examType: ep.examType,
          priority: 'medium',
          estimatedTime: 40,
          action: () => onStartStudy?.(ep.examType),
          progress: ((normalizedScore - 75) / 5) * 100,
        });
      }
    });

    // Sort by priority and limit to top 8 recommendations
    return recs
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })
      .slice(0, 8);
  }, [examProgress, overallStats, studyPlan, onStartStudy]);

  const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
    switch (priority) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
    }
  };

  const getPriorityIcon = (priority: 'high' | 'medium' | 'low') => {
    switch (priority) {
      case 'high': return '🔥';
      case 'medium': return '⚡';
      case 'low': return '💡';
    }
  };

  const getTypeIcon = (type: StudyRecommendation['type']) => {
    switch (type) {
      case 'weak_subject': return '📚';
      case 'time_allocation': return '⏰';
      case 'exam_priority': return '🎯';
      case 'streak_maintenance': return '🔥';
      case 'achievement_unlock': return '🏆';
    }
  };

  const handleSetStudyPlan = () => {
    Alert.alert(
      'Study Plan Settings',
      'Would you like to update your study plan based on these recommendations?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update Plan',
          onPress: () => {
            // Update study plan based on recommendations
            const highPriorityRecs = recommendations.filter(r => r.priority === 'high');
            if (highPriorityRecs.length > 0) {
              const targetExam = highPriorityRecs[0].examType;
              const focusSubjects = highPriorityRecs
                .filter(r => r.subject)
                .map(r => r.subject!)
                .slice(0, 3);

              dispatch(updateStudyPlan({
                targetExam,
                focusSubjects,
                dailyGoal: 25, // Increased based on recommendations
                weeklyGoal: 12,
              }));

              Alert.alert('Success', 'Your study plan has been updated!');
            }
          },
        },
      ]
    );
  };

  if (recommendations.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Great Job! 🎉</Text>
        <Text style={styles.emptyText}>
          You're performing well across all areas. Keep up the excellent work!
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>📈 Study Recommendations</Text>
        <Text style={styles.subtitle}>
          Personalized suggestions to improve your exam performance
        </Text>
        <TouchableOpacity style={styles.planButton} onPress={handleSetStudyPlan}>
          <Text style={styles.planButtonText}>Update Study Plan</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.recommendationsContainer}>
        {recommendations.map((rec) => (
          <TouchableOpacity
            key={rec.id}
            style={[styles.recommendationCard, { borderLeftColor: getPriorityColor(rec.priority) }]}
            onPress={rec.action}
            activeOpacity={0.8}
          >
            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.typeIcon}>{getTypeIcon(rec.type)}</Text>
                <Text style={styles.priorityIcon}>{getPriorityIcon(rec.priority)}</Text>
              </View>
              <View style={styles.timeContainer}>
                <Text style={styles.timeText}>{rec.estimatedTime}min</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              <Text style={styles.recommendationTitle}>{rec.title}</Text>
              <Text style={styles.recommendationDescription}>{rec.description}</Text>

              {rec.examType && (
                <View style={[styles.examBadge, { backgroundColor: examColors[rec.examType] }]}>
                  <Text style={styles.examBadgeText}>{rec.examType}</Text>
                </View>
              )}

              {rec.progress !== undefined && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${rec.progress}%`,
                          backgroundColor: getPriorityColor(rec.priority)
                        }
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>{Math.round(rec.progress)}%</Text>
                </View>
              )}
            </View>

            <View style={styles.cardFooter}>
              <Text style={[styles.priorityText, { color: getPriorityColor(rec.priority) }]}>
                {rec.priority.toUpperCase()} PRIORITY
              </Text>
              <Text style={styles.actionText}>Tap to start →</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Study Tips */}
      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>💡 Quick Study Tips</Text>
        <View style={styles.tipCard}>
          <Text style={styles.tipText}>
            • Focus on your weakest subjects first for maximum improvement
          </Text>
          <Text style={styles.tipText}>
            • Maintain consistent daily practice to build strong study habits
          </Text>
          <Text style={styles.tipText}>
            • Mix different question types to prepare for various exam formats
          </Text>
          <Text style={styles.tipText}>
            • Review explanations even for questions you answered correctly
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
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  planButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  planButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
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
  recommendationsContainer: {
    padding: 20,
  },
  recommendationCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  priorityIcon: {
    fontSize: 16,
  },
  timeContainer: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  timeText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
  },
  cardContent: {
    marginBottom: 12,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  recommendationDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 10,
  },
  examBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  examBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#f0f0f0',
    borderRadius: 2,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    minWidth: 35,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  actionText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  tipsContainer: {
    margin: 20,
    marginTop: 0,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  tipCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
});

export default StudyRecommendations;