import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

import { AdContext, AdPlacement } from '../../types/ads';
import { examAwareAdManager } from '../../services/ads/ExamAwareAdManager';

interface ExamBannerAdProps {
  placement: AdPlacement;
  context: AdContext;
  size?: BannerAdSize;
  style?: any;
  onAdLoaded?: () => void;
  onAdFailedToLoad?: (error: Error) => void;
  onAdOpened?: () => void;
  onAdClosed?: () => void;
}

const ExamBannerAd: React.FC<ExamBannerAdProps> = ({
  placement,
  context,
  size = BannerAdSize.SMART_BANNER,
  style,
  onAdLoaded,
  onAdFailedToLoad,
  onAdOpened,
  onAdClosed,
}) => {
  const [shouldShowAd, setShouldShowAd] = useState(false);
  const [adUnitId, setAdUnitId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAdEligibility();
  }, [placement, context]);

  const checkAdEligibility = async () => {
    try {
      setIsLoading(true);

      // Check if user is eligible for ads (free tier only)
      if (context.userProfile.subscriptionTier !== 'free') {
        setShouldShowAd(false);
        setIsLoading(false);
        return;
      }

      // Request ad from exam-aware ad manager
      const result = await examAwareAdManager.requestContextualAd(placement, context);

      if (result.shouldShowAd && result.adUnitId) {
        setShouldShowAd(true);
        setAdUnitId(result.adUnitId);
      } else {
        setShouldShowAd(false);
        console.log(`Banner ad not shown for ${placement}: ${result.reason}`);
      }
    } catch (error) {
      console.error('Failed to check ad eligibility:', error);
      setShouldShowAd(false);
      onAdFailedToLoad?.(error as Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdLoaded = () => {
    console.log(`Banner ad loaded for ${placement} in ${context.examType} context`);
    onAdLoaded?.();
  };

  const handleAdFailedToLoad = (error: Error) => {
    console.error(`Banner ad failed to load for ${placement}:`, error);
    setShouldShowAd(false);
    onAdFailedToLoad?.(error);
  };

  const handleAdOpened = () => {
    console.log(`Banner ad opened for ${placement}`);
    onAdOpened?.();
  };

  const handleAdClosed = () => {
    console.log(`Banner ad closed for ${placement}`);
    onAdClosed?.();
  };

  if (isLoading || !shouldShowAd || !adUnitId) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.adWrapper}>
        <BannerAd
          unitId={adUnitId}
          size={size}
          requestOptions={{
            requestNonPersonalizedAdsOnly: false,
            keywords: getContextualKeywords(context),
          }}
          onAdLoaded={handleAdLoaded}
          onAdFailedToLoad={handleAdFailedToLoad}
          onAdOpened={handleAdOpened}
          onAdClosed={handleAdClosed}
        />
      </View>
    </View>
  );
};

const getContextualKeywords = (context: AdContext): string[] => {
  const keywords: string[] = [];

  // Add exam type
  keywords.push(context.examType.toLowerCase());

  // Add subject if available
  if (context.subject) {
    keywords.push(context.subject.toLowerCase().replace(/\s+/g, '_'));
  }

  // Add Nigerian education keywords
  keywords.push('nigeria', 'education', 'exam_prep', 'study');

  // Add exam season keywords if active
  if (context.userProfile.examSeasonActive) {
    keywords.push('exam_season', 'intensive_study');
  }

  // Add study level
  keywords.push(context.userProfile.studyLevel);

  return keywords;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  adWrapper: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
});

export default ExamBannerAd;