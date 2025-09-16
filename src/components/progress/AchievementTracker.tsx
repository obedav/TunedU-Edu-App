import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { ExamType } from '../../types/exam';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { addAchievement } from '../../store/slices/userProgressSlice';

const { width } = Dimensions.get('window');

interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'score' | 'streak' | 'subject' | 'time' | 'special';
  examType?: ExamType;
  icon: string;
  color: string;
  progress: number; // 0-100
  isUnlocked: boolean;
  requirement: string;
  reward?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

interface MilestoneProgress {
  category: string;
  current: number;
  target: number;
  unit: string;
  icon: string;
  color: string;
}

const AchievementTracker: React.FC = () => {
  const dispatch = useDispatch();
  const { examProgress, overallStats, achievements } = useSelector((state: RootState) => state.userProgress);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const rarityColors = {
    common: '#9E9E9E',
    rare: '#2196F3',
    epic: '#9C27B0',
    legendary: '#FF9800',
  };

  const allAchievements: Achievement[] = useMemo(() => {
    const achievements: Achievement[] = [];

    // Score-based achievements
    examProgress.forEach(ep => {
      const normalizedScore = ep.examType === 'JAMB' ? (ep.averageScore / 400) * 100 : ep.averageScore;

      achievements.push(
        {
          id: `first_quiz_${ep.examType}`,
          title: `${ep.examType} Beginner`,
          description: `Complete your first quiz in ${ep.examType}`,
          category: 'score',
          examType: ep.examType,
          icon: '🎯',
          color: examColors[ep.examType],
          progress: ep.totalAttempted > 0 ? 100 : 0,
          isUnlocked: ep.totalAttempted > 0,
          requirement: 'Complete 1 quiz',
          rarity: 'common',
        },
        {
          id: `score_60_${ep.examType}`,
          title: `${ep.examType} Scholar`,
          description: `Achieve 60% average in ${ep.examType}`,
          category: 'score',
          examType: ep.examType,
          icon: '📚',
          color: examColors[ep.examType],
          progress: Math.min(100, (normalizedScore / 60) * 100),
          isUnlocked: normalizedScore >= 60,
          requirement: '60% average score',
          rarity: 'common',
        },
        {
          id: `score_80_${ep.examType}`,
          title: `${ep.examType} Expert`,
          description: `Achieve 80% average in ${ep.examType}`,
          category: 'score',
          examType: ep.examType,
          icon: '🏆',
          color: examColors[ep.examType],
          progress: Math.min(100, (normalizedScore / 80) * 100),
          isUnlocked: normalizedScore >= 80,
          requirement: '80% average score',
          reward: '2x XP for next 10 questions',
          rarity: 'rare',
        },
        {
          id: `questions_50_${ep.examType}`,
          title: `${ep.examType} Half Century`,
          description: `Answer 50 questions in ${ep.examType}`,
          category: 'subject',
          examType: ep.examType,
          icon: '💯',
          color: examColors[ep.examType],
          progress: Math.min(100, (ep.totalAttempted / 50) * 100),
          isUnlocked: ep.totalAttempted >= 50,
          requirement: '50 questions answered',
          rarity: 'common',
        },
        {
          id: `questions_200_${ep.examType}`,
          title: `${ep.examType} Champion`,
          description: `Answer 200 questions in ${ep.examType}`,
          category: 'subject',
          examType: ep.examType,
          icon: '👑',
          color: examColors[ep.examType],
          progress: Math.min(100, (ep.totalAttempted / 200) * 100),
          isUnlocked: ep.totalAttempted >= 200,
          requirement: '200 questions answered',
          reward: 'Unlock advanced analytics',
          rarity: 'epic',
        }
      );
    });

    // Streak-based achievements
    achievements.push(
      {
        id: 'streak_3',
        title: 'Getting Started',
        description: 'Maintain a 3-day study streak',
        category: 'streak',
        icon: '🔥',
        color: '#FF5722',
        progress: Math.min(100, (overallStats.currentStreak / 3) * 100),
        isUnlocked: overallStats.currentStreak >= 3,
        requirement: '3-day streak',
        rarity: 'common',
      },
      {
        id: 'streak_7',
        title: 'Week Warrior',
        description: 'Maintain a 7-day study streak',
        category: 'streak',
        icon: '⚡',
        color: '#FF5722',
        progress: Math.min(100, (overallStats.currentStreak / 7) * 100),
        isUnlocked: overallStats.currentStreak >= 7,
        requirement: '7-day streak',
        reward: 'Streak protection for 1 day',
        rarity: 'rare',
      },
      {
        id: 'streak_30',
        title: 'Monthly Master',
        description: 'Maintain a 30-day study streak',
        category: 'streak',
        icon: '🏆',
        color: '#FF5722',
        progress: Math.min(100, (overallStats.currentStreak / 30) * 100),
        isUnlocked: overallStats.currentStreak >= 30,
        requirement: '30-day streak',
        reward: 'Premium features for 1 week',
        rarity: 'legendary',
      }
    );

    // Time-based achievements
    const studyHours = Math.floor(overallStats.totalTimeStudied / 60);
    achievements.push(
      {
        id: 'time_10',
        title: 'Study Dedication',
        description: 'Study for 10 hours total',
        category: 'time',
        icon: '⏰',
        color: '#4CAF50',
        progress: Math.min(100, (studyHours / 10) * 100),
        isUnlocked: studyHours >= 10,
        requirement: '10 hours of study',
        rarity: 'common',
      },
      {
        id: 'time_50',
        title: 'Time Investment',
        description: 'Study for 50 hours total',
        category: 'time',
        icon: '📖',
        color: '#4CAF50',
        progress: Math.min(100, (studyHours / 50) * 100),
        isUnlocked: studyHours >= 50,
        requirement: '50 hours of study',
        reward: 'Study statistics dashboard',
        rarity: 'rare',
      },
      {
        id: 'time_100',
        title: 'Scholar Supreme',
        description: 'Study for 100 hours total',
        category: 'time',
        icon: '🎓',
        color: '#4CAF50',
        progress: Math.min(100, (studyHours / 100) * 100),
        isUnlocked: studyHours >= 100,
        requirement: '100 hours of study',
        reward: 'Custom study plans',
        rarity: 'legendary',
      }
    );

    // Special achievements
    const allExamsAttempted = examProgress.length >= 3;
    const crossExamAverage = examProgress.length > 0 ?
      examProgress.reduce((acc, ep) => {
        const normalizedScore = ep.examType === 'JAMB' ? (ep.averageScore / 400) * 100 : ep.averageScore;
        return acc + normalizedScore;
      }, 0) / examProgress.length : 0;

    achievements.push(
      {
        id: 'multi_exam',
        title: 'Multi-Format Master',
        description: 'Attempt all three exam formats',
        category: 'special',
        icon: '🌟',
        color: '#9C27B0',
        progress: (examProgress.length / 3) * 100,
        isUnlocked: allExamsAttempted,
        requirement: 'Try JAMB, WAEC, and NECO',
        reward: 'Cross-exam comparison tools',
        rarity: 'epic',
      },
      {
        id: 'perfectionist',
        title: 'Perfectionist',
        description: 'Score 100% on any quiz',
        category: 'special',
        icon: '💎',
        color: '#E91E63',
        progress: 0, // Would need to track perfect scores
        isUnlocked: false,
        requirement: '100% on any quiz',
        reward: 'Perfect score badge',
        rarity: 'legendary',
      }
    );

    return achievements;
  }, [examProgress, overallStats]);

  const milestoneProgress: MilestoneProgress[] = useMemo(() => {
    return [
      {
        category: 'Study Streak',
        current: overallStats.currentStreak,
        target: overallStats.currentStreak < 7 ? 7 : overallStats.currentStreak < 30 ? 30 : 50,
        unit: 'days',
        icon: '🔥',
        color: '#FF5722',
      },
      {
        category: 'Total Questions',
        current: overallStats.totalExamsAttempted,
        target: overallStats.totalExamsAttempted < 100 ? 100 : overallStats.totalExamsAttempted < 500 ? 500 : 1000,
        unit: 'questions',
        icon: '📝',
        color: '#2196F3',
      },
      {
        category: 'Study Time',
        current: Math.floor(overallStats.totalTimeStudied / 60),
        target: Math.floor(overallStats.totalTimeStudied / 60) < 50 ? 50 : Math.floor(overallStats.totalTimeStudied / 60) < 100 ? 100 : 200,
        unit: 'hours',
        icon: '⏰',
        color: '#4CAF50',
      },
    ];
  }, [overallStats]);

  const categorizedAchievements = useMemo(() => {
    const grouped = allAchievements.reduce((acc, achievement) => {
      if (!acc[achievement.category]) {
        acc[achievement.category] = [];
      }
      acc[achievement.category].push(achievement);
      return acc;
    }, {} as Record<string, Achievement[]>);

    // Sort by progress (unlocked first, then by progress percentage)
    Object.keys(grouped).forEach(category => {
      grouped[category].sort((a, b) => {
        if (a.isUnlocked !== b.isUnlocked) {
          return a.isUnlocked ? -1 : 1;
        }
        return b.progress - a.progress;
      });
    });

    return grouped;
  }, [allAchievements]);

  const handleClaimAchievement = (achievement: Achievement) => {
    if (achievement.isUnlocked) {
      dispatch(addAchievement({
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        category: achievement.category as any,
      }));

      Alert.alert(
        '🏆 Achievement Unlocked!',
        `${achievement.title}\n\n${achievement.description}${achievement.reward ? `\n\nReward: ${achievement.reward}` : ''}`,
        [{ text: 'Awesome!', style: 'default' }]
      );
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'score': return '🎯';
      case 'streak': return '🔥';
      case 'subject': return '📚';
      case 'time': return '⏰';
      case 'special': return '⭐';
      default: return '🏆';
    }
  };

  const getCategoryTitle = (category: string) => {
    switch (category) {
      case 'score': return 'Performance';
      case 'streak': return 'Consistency';
      case 'subject': return 'Dedication';
      case 'time': return 'Time Investment';
      case 'special': return 'Special Achievements';
      default: return category;
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>🏆 Achievement Tracker</Text>
      <Text style={styles.subtitle}>
        Track your progress and unlock rewards for your study milestones
      </Text>

      {/* Current Milestones */}
      <View style={styles.milestonesContainer}>
        <Text style={styles.sectionTitle}>📊 Current Progress</Text>
        {milestoneProgress.map((milestone, index) => (
          <View key={index} style={styles.milestoneCard}>
            <View style={styles.milestoneHeader}>
              <Text style={styles.milestoneIcon}>{milestone.icon}</Text>
              <Text style={styles.milestoneTitle}>{milestone.category}</Text>
              <Text style={styles.milestoneValue}>
                {milestone.current}/{milestone.target} {milestone.unit}
              </Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, (milestone.current / milestone.target) * 100)}%`,
                      backgroundColor: milestone.color
                    }
                  ]}
                />
              </View>
              <Text style={styles.progressPercentage}>
                {Math.round((milestone.current / milestone.target) * 100)}%
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Achievement Categories */}
      {Object.entries(categorizedAchievements).map(([category, achievements]) => (
        <View key={category} style={styles.categoryContainer}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryIcon}>{getCategoryIcon(category)}</Text>
            <Text style={styles.categoryTitle}>{getCategoryTitle(category)}</Text>
            <Text style={styles.categoryCount}>
              {achievements.filter(a => a.isUnlocked).length}/{achievements.length}
            </Text>
          </View>

          <View style={styles.achievementsGrid}>
            {achievements.map((achievement) => (
              <TouchableOpacity
                key={achievement.id}
                style={[
                  styles.achievementCard,
                  { borderColor: achievement.isUnlocked ? achievement.color : '#E0E0E0' },
                  achievement.isUnlocked && styles.unlockedCard
                ]}
                onPress={() => handleClaimAchievement(achievement)}
                activeOpacity={0.8}
                disabled={!achievement.isUnlocked}
              >
                <View style={styles.achievementHeader}>
                  <Text style={[
                    styles.achievementIcon,
                    !achievement.isUnlocked && styles.lockedIcon
                  ]}>
                    {achievement.isUnlocked ? achievement.icon : '🔒'}
                  </Text>
                  <View style={[
                    styles.rarityBadge,
                    { backgroundColor: rarityColors[achievement.rarity] }
                  ]}>
                    <Text style={styles.rarityText}>
                      {achievement.rarity.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Text style={[
                  styles.achievementTitle,
                  !achievement.isUnlocked && styles.lockedText
                ]}>
                  {achievement.title}
                </Text>

                <Text style={[
                  styles.achievementDescription,
                  !achievement.isUnlocked && styles.lockedText
                ]}>
                  {achievement.description}
                </Text>

                {achievement.examType && (
                  <View style={[styles.examBadge, { backgroundColor: achievement.color }]}>
                    <Text style={styles.examBadgeText}>{achievement.examType}</Text>
                  </View>
                )}

                <View style={styles.requirementContainer}>
                  <Text style={styles.requirementText}>{achievement.requirement}</Text>
                </View>

                {!achievement.isUnlocked && achievement.progress > 0 && (
                  <View style={styles.achievementProgressContainer}>
                    <View style={styles.achievementProgressBar}>
                      <View
                        style={[
                          styles.achievementProgressFill,
                          {
                            width: `${achievement.progress}%`,
                            backgroundColor: achievement.color
                          }
                        ]}
                      />
                    </View>
                    <Text style={styles.achievementProgressText}>
                      {Math.round(achievement.progress)}%
                    </Text>
                  </View>
                )}

                {achievement.reward && achievement.isUnlocked && (
                  <View style={styles.rewardContainer}>
                    <Text style={styles.rewardText}>🎁 {achievement.reward}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}

      {/* Achievement Summary */}
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryTitle}>📈 Achievement Summary</Text>
        <View style={styles.summaryStats}>
          <View style={styles.summaryStatItem}>
            <Text style={styles.summaryStatNumber}>
              {allAchievements.filter(a => a.isUnlocked).length}
            </Text>
            <Text style={styles.summaryStatLabel}>Unlocked</Text>
          </View>
          <View style={styles.summaryStatDivider} />
          <View style={styles.summaryStatItem}>
            <Text style={styles.summaryStatNumber}>
              {Math.round((allAchievements.filter(a => a.isUnlocked).length / allAchievements.length) * 100)}%
            </Text>
            <Text style={styles.summaryStatLabel}>Complete</Text>
          </View>
          <View style={styles.summaryStatDivider} />
          <View style={styles.summaryStatItem}>
            <Text style={styles.summaryStatNumber}>
              {allAchievements.filter(a => a.rarity === 'legendary' && a.isUnlocked).length}
            </Text>
            <Text style={styles.summaryStatLabel}>Legendary</Text>
          </View>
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
  milestonesContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  milestoneCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  milestoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  milestoneIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  milestoneTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  milestoneValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    marginRight: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressPercentage: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    minWidth: 35,
  },
  categoryContainer: {
    marginBottom: 25,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  categoryIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  achievementCard: {
    width: (width - 52) / 2,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  unlockedCard: {
    backgroundColor: '#f8fff8',
  },
  achievementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  achievementIcon: {
    fontSize: 24,
  },
  lockedIcon: {
    opacity: 0.5,
  },
  rarityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  rarityText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: 'white',
  },
  achievementTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
    marginBottom: 8,
  },
  lockedText: {
    opacity: 0.6,
  },
  examBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  examBadgeText: {
    color: 'white',
    fontSize: 9,
    fontWeight: '600',
  },
  requirementContainer: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  requirementText: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  achievementProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  achievementProgressBar: {
    flex: 1,
    height: 3,
    backgroundColor: '#f0f0f0',
    borderRadius: 2,
    marginRight: 6,
  },
  achievementProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  achievementProgressText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#666',
  },
  rewardContainer: {
    backgroundColor: '#fff3cd',
    padding: 6,
    borderRadius: 6,
    marginTop: 6,
  },
  rewardText: {
    fontSize: 10,
    color: '#856404',
    textAlign: 'center',
  },
  summaryContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  summaryStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryStatNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  summaryStatLabel: {
    fontSize: 12,
    color: '#666',
  },
  summaryStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 16,
  },
});

export default AchievementTracker;