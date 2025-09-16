import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { ExamType } from '../../types/exam';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

const { width } = Dimensions.get('window');

interface ExamPrediction {
  examType: ExamType;
  currentScore: number;
  predictedScore: number;
  confidence: number; // 0-100
  targetScore: number;
  likelihoodToReachTarget: number; // 0-100
  recommendedStudyHours: number;
  improvementTrend: 'strong' | 'moderate' | 'slow' | 'stagnant';
  color: string;
}

const PerformancePrediction: React.FC = () => {
  const { examProgress, overallStats } = useSelector((state: RootState) => state.userProgress);

  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const predictions: ExamPrediction[] = useMemo(() => {
    return examProgress.map(ep => {
      // Calculate learning curve and improvement rate
      const recentResults = ep.recentResults.slice(0, 10);

      let improvementRate = 0;
      if (recentResults.length >= 3) {
        const oldAvg = recentResults.slice(-5).reduce((acc, r) => acc + r.score, 0) / Math.min(5, recentResults.length);
        const recentAvg = recentResults.slice(0, 3).reduce((acc, r) => acc + r.score, 0) / 3;
        improvementRate = (recentAvg - oldAvg) / Math.max(ep.totalTimeSpent, 1);
      }

      // Predict future performance based on current trend
      const studyVelocity = ep.totalAttempted / Math.max(ep.totalTimeSpent, 1); // questions per hour
      const expectedStudyHours = 20; // Next 20 hours of study
      const predictedImprovement = improvementRate * expectedStudyHours;

      let predictedScore = ep.averageScore + predictedImprovement;

      // Apply learning curve plateau effect
      const masteryLevel = ep.averageScore / (ep.examType === 'JAMB' ? 400 : 100);
      const plateauFactor = 1 - (masteryLevel * 0.3); // Diminishing returns as score increases
      predictedScore = ep.averageScore + (predictedImprovement * plateauFactor);

      // Cap predictions at realistic maximums
      const maxPossibleScore = ep.examType === 'JAMB' ? 380 : 95;
      predictedScore = Math.min(predictedScore, maxPossibleScore);

      // Calculate confidence based on data quality
      const dataQuality = Math.min(ep.totalAttempted / 50, 1); // More attempts = higher confidence
      const consistencyFactor = 1 - (Math.min(
        recentResults.reduce((acc, r, i, arr) => {
          if (i === 0) return acc;
          return acc + Math.abs(r.score - arr[i-1].score);
        }, 0) / Math.max(recentResults.length - 1, 1) / 50, 1
      )); // Lower variance = higher confidence

      const confidence = (dataQuality * 0.6 + consistencyFactor * 0.4) * 100;

      // Set target scores based on exam type
      const targetScore = ep.examType === 'JAMB' ? 300 : 80; // Common university requirements

      // Calculate likelihood to reach target
      const scoreGap = targetScore - ep.averageScore;
      const likelihoodToReachTarget = Math.max(0, Math.min(100,
        100 - (scoreGap / targetScore) * 100 + (improvementRate * 50)
      ));

      // Determine improvement trend
      let improvementTrend: ExamPrediction['improvementTrend'] = 'stagnant';
      if (improvementRate > 2) improvementTrend = 'strong';
      else if (improvementRate > 0.5) improvementTrend = 'moderate';
      else if (improvementRate > 0) improvementTrend = 'slow';

      // Recommend study hours based on gap to target
      const recommendedStudyHours = Math.max(5, Math.min(40, scoreGap * 0.5));

      return {
        examType: ep.examType,
        currentScore: ep.averageScore,
        predictedScore,
        confidence,
        targetScore,
        likelihoodToReachTarget,
        recommendedStudyHours,
        improvementTrend,
        color: examColors[ep.examType],
      };
    });
  }, [examProgress]);

  const getConfidenceLevel = (confidence: number) => {
    if (confidence >= 80) return { level: 'High', color: '#4CAF50', icon: '🎯' };
    if (confidence >= 60) return { level: 'Medium', color: '#FF9800', icon: '📊' };
    return { level: 'Low', color: '#F44336', icon: '❓' };
  };

  const getTrendIcon = (trend: ExamPrediction['improvementTrend']) => {
    switch (trend) {
      case 'strong': return '🚀';
      case 'moderate': return '📈';
      case 'slow': return '⏳';
      case 'stagnant': return '⏸️';
    }
  };

  const getTrendColor = (trend: ExamPrediction['improvementTrend']) => {
    switch (trend) {
      case 'strong': return '#4CAF50';
      case 'moderate': return '#8BC34A';
      case 'slow': return '#FF9800';
      case 'stagnant': return '#F44336';
    }
  };

  const formatScore = (score: number, examType: ExamType) => {
    if (examType === 'JAMB') {
      return `${Math.round(score)}/400`;
    }
    return `${Math.round(score)}%`;
  };

  const renderPredictionChart = (prediction: ExamPrediction) => {
    const maxScore = prediction.examType === 'JAMB' ? 400 : 100;
    const currentProgress = (prediction.currentScore / maxScore) * 100;
    const predictedProgress = (prediction.predictedScore / maxScore) * 100;
    const targetProgress = (prediction.targetScore / maxScore) * 100;

    return (
      <View style={styles.chartContainer}>
        <View style={styles.chartBar}>
          {/* Current Score */}
          <View
            style={[
              styles.chartFill,
              styles.currentFill,
              { width: `${currentProgress}%`, backgroundColor: prediction.color }
            ]}
          />
          {/* Predicted Improvement */}
          <View
            style={[
              styles.chartFill,
              styles.predictedFill,
              {
                width: `${Math.max(0, predictedProgress - currentProgress)}%`,
                backgroundColor: `${prediction.color}60`,
                left: `${currentProgress}%`
              }
            ]}
          />
          {/* Target Marker */}
          <View
            style={[
              styles.targetMarker,
              { left: `${targetProgress}%` }
            ]}
          />
        </View>

        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: prediction.color }]} />
            <Text style={styles.legendText}>Current</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: `${prediction.color}60` }]} />
            <Text style={styles.legendText}>Predicted</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={styles.targetLegendMarker} />
            <Text style={styles.legendText}>Target</Text>
          </View>
        </View>
      </View>
    );
  };

  if (predictions.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No Prediction Data</Text>
        <Text style={styles.emptyText}>
          Complete more quizzes to generate performance predictions.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>🔮 Performance Predictions</Text>
      <Text style={styles.subtitle}>
        AI-powered forecasts based on your study patterns and progress trends
      </Text>

      {predictions.map((prediction) => {
        const confidenceInfo = getConfidenceLevel(prediction.confidence);

        return (
          <View key={prediction.examType} style={styles.predictionCard}>
            <View style={styles.cardHeader}>
              <View style={styles.examInfo}>
                <Text style={[styles.examTitle, { color: prediction.color }]}>
                  {prediction.examType}
                </Text>
                <View style={styles.confidenceContainer}>
                  <Text style={styles.confidenceIcon}>{confidenceInfo.icon}</Text>
                  <Text style={[styles.confidenceText, { color: confidenceInfo.color }]}>
                    {confidenceInfo.level} Confidence
                  </Text>
                </View>
              </View>

              <View style={styles.trendContainer}>
                <Text style={styles.trendIcon}>{getTrendIcon(prediction.improvementTrend)}</Text>
                <Text style={[styles.trendText, { color: getTrendColor(prediction.improvementTrend) }]}>
                  {prediction.improvementTrend}
                </Text>
              </View>
            </View>

            {renderPredictionChart(prediction)}

            <View style={styles.scoresContainer}>
              <View style={styles.scoreItem}>
                <Text style={styles.scoreLabel}>Current</Text>
                <Text style={[styles.scoreValue, { color: prediction.color }]}>
                  {formatScore(prediction.currentScore, prediction.examType)}
                </Text>
              </View>

              <View style={styles.scoreItem}>
                <Text style={styles.scoreLabel}>Predicted</Text>
                <Text style={styles.scoreValue}>
                  {formatScore(prediction.predictedScore, prediction.examType)}
                </Text>
              </View>

              <View style={styles.scoreItem}>
                <Text style={styles.scoreLabel}>Target</Text>
                <Text style={styles.scoreValue}>
                  {formatScore(prediction.targetScore, prediction.examType)}
                </Text>
              </View>
            </View>

            <View style={styles.insightsContainer}>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Target Likelihood:</Text>
                <Text style={[
                  styles.insightValue,
                  { color: prediction.likelihoodToReachTarget >= 70 ? '#4CAF50' :
                           prediction.likelihoodToReachTarget >= 40 ? '#FF9800' : '#F44336' }
                ]}>
                  {Math.round(prediction.likelihoodToReachTarget)}%
                </Text>
              </View>

              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Recommended Study:</Text>
                <Text style={styles.insightValue}>
                  {prediction.recommendedStudyHours}h/week
                </Text>
              </View>

              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Confidence Level:</Text>
                <Text style={[styles.insightValue, { color: confidenceInfo.color }]}>
                  {Math.round(prediction.confidence)}%
                </Text>
              </View>
            </View>

            {prediction.likelihoodToReachTarget < 60 && (
              <View style={styles.recommendationContainer}>
                <Text style={styles.recommendationTitle}>💡 Recommendation</Text>
                <Text style={styles.recommendationText}>
                  {prediction.improvementTrend === 'stagnant'
                    ? `Try mixing up your study approach. Focus on your weakest subjects and practice different question types.`
                    : `Increase your study time to ${prediction.recommendedStudyHours}h/week and focus on consistent daily practice to reach your target.`
                  }
                </Text>
              </View>
            )}
          </View>
        );
      })}

      {/* Overall Insights */}
      <View style={styles.overallInsights}>
        <Text style={styles.insightsTitle}>📊 Overall Analysis</Text>

        <View style={styles.insightCard}>
          <Text style={styles.insightCardTitle}>Study Effectiveness</Text>
          <Text style={styles.insightCardText}>
            Based on your progress patterns, you're showing{' '}
            {predictions.some(p => p.improvementTrend === 'strong') ? 'strong' :
             predictions.some(p => p.improvementTrend === 'moderate') ? 'moderate' : 'gradual'}{' '}
            improvement across exam formats.
          </Text>
        </View>

        <View style={styles.insightCard}>
          <Text style={styles.insightCardTitle}>Prediction Reliability</Text>
          <Text style={styles.insightCardText}>
            Confidence levels average{' '}
            {Math.round(predictions.reduce((acc, p) => acc + p.confidence, 0) / predictions.length)}%.
            Complete more practice sessions to increase prediction accuracy.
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
  predictionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  examInfo: {
    flex: 1,
  },
  examTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  confidenceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confidenceIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  trendContainer: {
    alignItems: 'center',
  },
  trendIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  trendText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  chartContainer: {
    marginBottom: 16,
  },
  chartBar: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    position: 'relative',
    marginBottom: 8,
  },
  chartFill: {
    height: '100%',
    borderRadius: 4,
    position: 'absolute',
  },
  currentFill: {
    zIndex: 1,
  },
  predictedFill: {
    zIndex: 0,
  },
  targetMarker: {
    position: 'absolute',
    width: 2,
    height: 16,
    backgroundColor: '#333',
    top: -4,
    borderRadius: 1,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 4,
  },
  targetLegendMarker: {
    width: 2,
    height: 12,
    backgroundColor: '#333',
    marginRight: 4,
  },
  legendText: {
    fontSize: 10,
    color: '#666',
  },
  scoresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingVertical: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  insightsContainer: {
    marginBottom: 12,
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
  recommendationContainer: {
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  recommendationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 12,
    color: '#856404',
    lineHeight: 16,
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
    marginBottom: 8,
  },
  insightCardText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default PerformancePrediction;