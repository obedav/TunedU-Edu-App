import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useDispatch } from 'react-redux';
import { AuthStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import { setSelectedExam } from '../../store/slices/examSlice';

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<AuthStackParamList, 'ExamSelection'>;

interface ExamOption {
  type: ExamType;
  title: string;
  fullName: string;
  description: string;
  subjects: string[];
  color: string;
  icon: string;
  features: string[];
}

const examOptions: ExamOption[] = [
  {
    type: 'JAMB',
    title: 'JAMB UTME',
    fullName: 'Joint Admissions and Matriculation Board',
    description: 'University entrance examination for Nigerian tertiary institutions',
    subjects: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature'],
    color: '#2196F3',
    icon: '🏛️',
    features: ['180 Questions', '3 Hours', 'CBT Format', 'University Admission'],
  },
  {
    type: 'WAEC',
    title: 'WAEC SSCE',
    fullName: 'West African Examinations Council',
    description: 'Secondary school certificate examination',
    subjects: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Geography', 'History', 'Economics'],
    color: '#FF9800',
    icon: '📚',
    features: ['9 Subjects Max', 'Written & Practical', 'A1-F9 Grading', 'School Certificate'],
  },
  {
    type: 'NECO',
    title: 'NECO SSCE',
    fullName: 'National Examinations Council',
    description: 'National senior secondary certificate examination',
    subjects: ['English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Geography', 'Civic Education', 'Economics'],
    color: '#9C27B0',
    icon: '📝',
    features: ['9 Subjects Max', 'Multiple Sessions', 'A1-F9 Grading', 'Alternative to WAEC'],
  },
];

const ExamSelectionScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch();
  const [selectedExam, setSelectedExamType] = useState<ExamType | null>(null);

  const handleExamSelect = (examType: ExamType) => {
    setSelectedExamType(examType);
  };

  const handleContinue = () => {
    if (selectedExam) {
      dispatch(setSelectedExam(selectedExam));
      navigation.navigate('Login');
    }
  };

  const handleGuestMode = () => {
    if (selectedExam) {
      dispatch(setSelectedExam(selectedExam));
      navigation.navigate('GuestMode', { selectedExam });
    }
  };

  const renderExamCard = (exam: ExamOption) => {
    const isSelected = selectedExam === exam.type;

    return (
      <TouchableOpacity
        key={exam.type}
        style={[
          styles.examCard,
          { borderColor: exam.color },
          isSelected && { backgroundColor: `${exam.color}15`, borderWidth: 2 },
        ]}
        onPress={() => handleExamSelect(exam.type)}
        activeOpacity={0.8}
      >
        <View style={styles.examCardHeader}>
          <Text style={styles.examIcon}>{exam.icon}</Text>
          <View style={styles.examTitleContainer}>
            <Text style={[styles.examTitle, { color: exam.color }]}>
              {exam.title}
            </Text>
            <Text style={styles.examFullName}>{exam.fullName}</Text>
          </View>
          {isSelected && (
            <View style={[styles.selectedIndicator, { backgroundColor: exam.color }]}>
              <Text style={styles.selectedIcon}>✓</Text>
            </View>
          )}
        </View>

        <Text style={styles.examDescription}>{exam.description}</Text>

        <View style={styles.featuresContainer}>
          {exam.features.map((feature, index) => (
            <View key={index} style={[styles.featureBadge, { borderColor: exam.color }]}>
              <Text style={[styles.featureText, { color: exam.color }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.subjectsContainer}>
          <Text style={styles.subjectsTitle}>Key Subjects:</Text>
          <Text style={styles.subjectsText}>
            {exam.subjects.slice(0, 6).join(', ')}
            {exam.subjects.length > 6 && '...'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Choose Your Exam Focus</Text>
        <Text style={styles.headerSubtitle}>
          Select your primary exam to get personalized study recommendations
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {examOptions.map(renderExamCard)}

        <View style={styles.multiExamInfo}>
          <Text style={styles.multiExamTitle}>📊 Multi-Exam Support</Text>
          <Text style={styles.multiExamText}>
            You can switch between exams anytime and track your progress across all three examinations.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        {selectedExam && (
          <View style={styles.selectedExamInfo}>
            <Text style={styles.selectedExamText}>
              Selected: {examOptions.find(e => e.type === selectedExam)?.title}
            </Text>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.guestButton]}
            onPress={handleGuestMode}
            disabled={!selectedExam}
          >
            <Text style={styles.guestButtonText}>Continue as Guest</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              styles.primaryButton,
              !selectedExam && styles.disabledButton,
            ]}
            onPress={handleContinue}
            disabled={!selectedExam}
          >
            <Text style={[
              styles.primaryButtonText,
              !selectedExam && styles.disabledButtonText,
            ]}>
              Continue with Account
            </Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingVertical: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 22,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  examCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  examCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  examIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  examTitleContainer: {
    flex: 1,
  },
  examTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  examFullName: {
    fontSize: 12,
    color: '#666666',
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIcon: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  examDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 12,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  featureBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  featureText: {
    fontSize: 11,
    fontWeight: '500',
  },
  subjectsContainer: {
    marginTop: 8,
  },
  subjectsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  subjectsText: {
    fontSize: 12,
    color: '#666666',
  },
  multiExamInfo: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    alignItems: 'center',
  },
  multiExamTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  multiExamText: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 18,
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  selectedExamInfo: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  selectedExamText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
  },
  buttonContainer: {
    gap: 12,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  guestButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  guestButtonText: {
    fontSize: 16,
    color: '#666666',
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  primaryButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#E0E0E0',
  },
  disabledButtonText: {
    color: '#AAAAAA',
  },
});

export default ExamSelectionScreen;