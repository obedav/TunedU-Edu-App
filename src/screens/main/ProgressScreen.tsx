import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import ExamSwitcher from '../../components/ExamSwitcher';
import CrossExamDashboard from '../../components/progress/CrossExamDashboard';
import SubjectPerformanceChart from '../../components/progress/SubjectPerformanceChart';
import StudyRecommendations from '../../components/progress/StudyRecommendations';
import PerformancePrediction from '../../components/progress/PerformancePrediction';
import AchievementTracker from '../../components/progress/AchievementTracker';

type NavigationProp = StackNavigationProp<MainStackParamList, 'Progress'>;

type TabType = 'overview' | 'subjects' | 'recommendations' | 'predictions' | 'achievements';

const ProgressScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const handleExamSelect = (examType: ExamType) => {
    navigation.navigate('ExamHome', { examType });
  };

  const handleStartStudy = (examType: ExamType, subject?: string) => {
    navigation.navigate('Quiz', {
      examType,
      subjectId: subject || 'mixed',
      sessionType: 'practice',
    });
  };

  const tabs = [
    { id: 'overview' as TabType, title: 'Overview', icon: '📊' },
    { id: 'subjects' as TabType, title: 'Subjects', icon: '📚' },
    { id: 'recommendations' as TabType, title: 'Insights', icon: '💡' },
    { id: 'predictions' as TabType, title: 'Forecasts', icon: '🔮' },
    { id: 'achievements' as TabType, title: 'Awards', icon: '🏆' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <CrossExamDashboard onExamSelect={handleExamSelect} />;
      case 'subjects':
        return <SubjectPerformanceChart />;
      case 'recommendations':
        return <StudyRecommendations onStartStudy={handleStartStudy} />;
      case 'predictions':
        return <PerformancePrediction />;
      case 'achievements':
        return <AchievementTracker />;
      default:
        return <CrossExamDashboard onExamSelect={handleExamSelect} />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <ExamSwitcher />

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabScrollContent}
          >
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && styles.activeTab
                ]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.tabIcon}>{tab.icon}</Text>
                <Text style={[
                  styles.tabText,
                  activeTab === tab.id && styles.activeTabText
                ]}>
                  {tab.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Tab Content */}
      <View style={styles.contentContainer}>
        {renderTabContent()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 10,
  },
  tabContainer: {
    marginTop: 10,
  },
  tabScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    marginRight: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: '#2196F3',
  },
  tabIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  contentContainer: {
    flex: 1,
  },
});

export default ProgressScreen;