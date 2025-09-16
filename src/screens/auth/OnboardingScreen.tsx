import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '../../navigation/types';

const { width, height } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<AuthStackParamList, 'Onboarding'>;

interface OnboardingSlide {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  examTypes: string[];
  color: string;
  icon: string;
}

const slides: OnboardingSlide[] = [
  {
    id: '1',
    title: 'Welcome to TunedU',
    subtitle: 'Your Ultimate Nigerian Exam Companion',
    description: 'Master JAMB, WAEC, and NECO with personalized study plans and comprehensive practice questions.',
    examTypes: ['JAMB', 'WAEC', 'NECO'],
    color: '#4CAF50',
    icon: '🎓',
  },
  {
    id: '2',
    title: 'JAMB UTME Preparation',
    subtitle: 'University Entrance Made Easy',
    description: 'Access thousands of past questions, mock exams, and performance analytics for JAMB UTME.',
    examTypes: ['JAMB'],
    color: '#2196F3',
    icon: '🏛️',
  },
  {
    id: '3',
    title: 'WAEC Excellence',
    subtitle: 'Secondary School Success',
    description: 'Comprehensive WAEC preparation with subject-specific practice and detailed explanations.',
    examTypes: ['WAEC'],
    color: '#FF9800',
    icon: '📚',
  },
  {
    id: '4',
    title: 'NECO Mastery',
    subtitle: 'National Examination Council',
    description: 'Complete NECO preparation with adaptive learning and progress tracking.',
    examTypes: ['NECO'],
    color: '#9C27B0',
    icon: '📝',
  },
  {
    id: '5',
    title: 'Cross-Exam Analytics',
    subtitle: 'Smart Learning Insights',
    description: 'Track your performance across all exams with intelligent recommendations and study plans.',
    examTypes: ['JAMB', 'WAEC', 'NECO'],
    color: '#E91E63',
    icon: '📊',
  },
];

const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScroll = (event: any) => {
    const slideWidth = width;
    const currentIndex = Math.round(event.nativeEvent.contentOffset.x / slideWidth);
    setCurrentIndex(currentIndex);
  };

  const goToNext = () => {
    if (currentIndex < slides.length - 1) {
      scrollViewRef.current?.scrollTo({
        x: width * (currentIndex + 1),
        animated: true,
      });
    } else {
      navigation.navigate('ExamSelection');
    }
  };

  const skip = () => {
    navigation.navigate('ExamSelection');
  };

  const renderSlide = (slide: OnboardingSlide, index: number) => (
    <View key={slide.id} style={[styles.slide, { backgroundColor: slide.color }]}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.slideContent}>
          <Text style={styles.slideIcon}>{slide.icon}</Text>
          <Text style={styles.slideTitle}>{slide.title}</Text>
          <Text style={styles.slideSubtitle}>{slide.subtitle}</Text>
          <Text style={styles.slideDescription}>{slide.description}</Text>

          <View style={styles.examTypesContainer}>
            {slide.examTypes.map((examType) => (
              <View key={examType} style={styles.examTypeBadge}>
                <Text style={styles.examTypeText}>{examType}</Text>
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );

  const renderPagination = () => (
    <View style={styles.pagination}>
      {slides.map((_, index) => (
        <View
          key={index}
          style={[
            styles.paginationDot,
            { backgroundColor: index === currentIndex ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)' },
          ]}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {slides.map(renderSlide)}
      </ScrollView>

      {renderPagination()}

      <View style={styles.navigationContainer}>
        <TouchableOpacity onPress={skip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={goToNext} style={styles.nextButton}>
          <Text style={styles.nextText}>
            {currentIndex === slides.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slide: {
    width,
    height,
  },
  safeArea: {
    flex: 1,
  },
  slideContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  slideIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  slideSubtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 20,
  },
  slideDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  examTypesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  examTypeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  examTypeText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    paddingHorizontal: 30,
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  skipText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
  },
  nextButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OnboardingScreen;