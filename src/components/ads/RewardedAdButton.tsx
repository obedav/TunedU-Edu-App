import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { AdContext, RewardedAdReward } from '../../types/ads';
import { ExamType } from '../../types/exam';
import { examAwareAdManager } from '../../services/ads/ExamAwareAdManager';

interface RewardedAdButtonProps {
  examType: ExamType;
  subject?: string;
  context: AdContext;
  onRewardEarned?: (reward: RewardedAdReward) => void;
  onAdFailed?: (error: string) => void;
  style?: any;
  disabled?: boolean;
}

const RewardedAdButton: React.FC<RewardedAdButtonProps> = ({
  examType,
  subject,
  context,
  onRewardEarned,
  onAdFailed,
  style,
  disabled = false,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleWatchAd = async () => {
    if (disabled || isLoading) return;

    try {
      setIsLoading(true);

      const result = await examAwareAdManager.showRewardedAdForExtraQuestions(examType, subject);

      if (result.success && result.reward) {
        // Show success message
        Alert.alert(
          'Reward Earned! 🎉',
          result.message || `You earned ${result.reward.amount} ${result.reward.type.replace('_', ' ')}!`,
          [
            {
              text: 'Great!',
              onPress: () => onRewardEarned?.(result.reward!),
            },
          ]
        );
      } else {
        // Show failure message
        Alert.alert(
          'Ad Not Available',
          result.message || 'Please try again later.',
          [{ text: 'OK' }]
        );
        onAdFailed?.(result.message || 'Ad failed to load');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert('Error', 'Failed to load ad. Please try again.');
      onAdFailed?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getRewardDescription = (): string => {
    switch (examType) {
      case 'JAMB':
        return 'Watch ad for 2x extra questions';
      case 'WAEC':
      case 'NECO':
        return 'Watch ad for 30min study bonus';
      default:
        return 'Watch ad for rewards';
    }
  };

  const getButtonStyle = () => {
    const examColors = {
      JAMB: '#2196F3',
      WAEC: '#FF9800',
      NECO: '#9C27B0',
    };

    return [
      styles.button,
      { backgroundColor: examColors[examType] },
      disabled && styles.disabledButton,
      style,
    ];
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={getButtonStyle()}
        onPress={handleWatchAd}
        disabled={disabled || isLoading}
        activeOpacity={0.8}
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#FFFFFF" size="small" />
            <Text style={styles.loadingText}>Loading ad...</Text>
          </View>
        ) : (
          <View style={styles.buttonContent}>
            <Text style={styles.rewardIcon}>🎁</Text>
            <View style={styles.textContainer}>
              <Text style={styles.buttonText}>{getRewardDescription()}</Text>
              <Text style={styles.subText}>
                {subject ? `for ${subject}` : `for ${examType}`}
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>

      {context.userProfile.examSeasonActive && (
        <Text style={styles.seasonBonus}>
          🔥 Exam season: 2x rewards available!
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 250,
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  disabledButton: {
    backgroundColor: '#ccc',
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  rewardIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  textContainer: {
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  subText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginTop: 2,
  },
  seasonBonus: {
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
    textAlign: 'center',
  },
});

export default RewardedAdButton;