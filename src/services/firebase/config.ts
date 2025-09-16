// Firebase configuration for TunedU Nigeria
export const firebaseConfig = {
  apiKey: "AIzaSyAmXwIzYbOYVDJlD2qWkg-QOdZ_yG2Qlhg",
  authDomain: "tunedu-nigeria.firebaseapp.com",
  projectId: "tunedu-nigeria",
  storageBucket: "tunedu-nigeria.firebasestorage.app",
  messagingSenderId: "627458475263",
  appId: "1:627458475263:android:490021fda0fff628e7b8ca",
  measurementId: "G-XXXXXXXXXX" // Add your measurement ID
};

// AdMob configuration for Nigerian market
export const admobConfig = {
  android: {
    applicationId: 'ca-app-pub-your-admob-app-id~your-android-app-id',
    bannerAdUnitId: 'ca-app-pub-your-admob-app-id/your-banner-ad-unit-id',
    interstitialAdUnitId: 'ca-app-pub-your-admob-app-id/your-interstitial-ad-unit-id',
    rewardedAdUnitId: 'ca-app-pub-your-admob-app-id/your-rewarded-ad-unit-id',
  },
  ios: {
    applicationId: 'ca-app-pub-your-admob-app-id~your-ios-app-id',
    bannerAdUnitId: 'ca-app-pub-your-admob-app-id/your-ios-banner-ad-unit-id',
    interstitialAdUnitId: 'ca-app-pub-your-admob-app-id/your-ios-interstitial-ad-unit-id',
    rewardedAdUnitId: 'ca-app-pub-your-admob-app-id/your-ios-rewarded-ad-unit-id',
  },
};

// Test AdMob IDs (use these during development)
export const admobTestIds = {
  android: {
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
};