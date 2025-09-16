import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/types';
import { ExamType } from '../../types/exam';
import QuizEngine, { QuizQuestion, QuizResults } from '../../components/exam/QuizEngine';

type NavigationProp = StackNavigationProp<MainStackParamList, 'Quiz'>;
type RouteProps = RouteProp<MainStackParamList, 'Quiz'>;

const QuizScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();

  const { examType, subjectId, topicId, sessionType, difficulty } = route.params;

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Generate time limit based on exam type and session type
  const getTimeLimit = () => {
    if (sessionType === 'practice') return undefined; // No time limit for practice

    switch (examType) {
      case 'JAMB':
        return sessionType === 'mock_exam' ? 180 : 60; // 3 hours for full mock, 1 hour for topic test
      case 'WAEC':
      case 'NECO':
        return sessionType === 'mock_exam' ? 120 : 45; // 2 hours for full mock, 45 min for topic test
      default:
        return 60;
    }
  };

  // Generate sample questions based on exam type and difficulty
  const generateSampleQuestions = (): QuizQuestion[] => {
    const baseQuestions: Omit<QuizQuestion, 'id' | 'marks'>[] = [
      {
        questionText: "What is the capital of Nigeria?",
        options: ["Lagos", "Abuja", "Kano", "Port Harcourt"],
        questionType: 'multiple_choice',
        correctAnswer: 1,
        explanation: "Abuja is the capital city of Nigeria, established in 1991.",
        topic: "Geography",
        difficulty: difficulty || 'medium',
      },
      {
        questionText: "Calculate the value of x in the equation: 2x + 5 = 13",
        options: ["x = 3", "x = 4", "x = 5", "x = 6"],
        questionType: 'multiple_choice',
        correctAnswer: 1,
        explanation: "2x + 5 = 13, so 2x = 8, therefore x = 4",
        topic: "Mathematics",
        difficulty: difficulty || 'medium',
      },
      {
        questionText: "The process of plant photosynthesis occurs in which part of the cell?",
        options: ["Nucleus", "Mitochondria", "Chloroplast", "Ribosome"],
        questionType: 'multiple_choice',
        correctAnswer: 2,
        explanation: "Photosynthesis occurs in the chloroplasts, which contain chlorophyll.",
        topic: "Biology",
        difficulty: difficulty || 'medium',
      },
      {
        questionText: "Nigeria gained independence from Britain in 1960.",
        options: ["True", "False"],
        questionType: 'true_false',
        correctAnswer: 0,
        explanation: "Nigeria gained independence from Britain on October 1, 1960.",
        topic: "History",
        difficulty: difficulty || 'easy',
      },
      {
        questionText: "Complete the equation: H₂ + Cl₂ → _____",
        questionType: 'fill_blank',
        correctAnswer: "2HCl",
        explanation: "Hydrogen gas reacts with chlorine gas to form hydrogen chloride (HCl).",
        topic: "Chemistry",
        difficulty: difficulty || 'medium',
      },
    ];

    // Add exam-specific questions
    if (examType === 'WAEC' || examType === 'NECO') {
      baseQuestions.push({
        questionText: "Discuss the causes and effects of climate change in West Africa. Include specific examples and suggest possible solutions.",
        questionType: 'theory',
        correctAnswer: "Climate change in West Africa is caused by factors including deforestation, industrial emissions, and agricultural practices. Effects include desertification, flooding, and reduced agricultural productivity. Solutions include renewable energy adoption, reforestation, and sustainable farming practices.",
        explanation: "This is a comprehensive answer covering the main aspects of climate change in West Africa.",
        topic: "Geography",
        difficulty: difficulty || 'hard',
      });

      baseQuestions.push({
        questionText: "Explain the structure and function of the human digestive system.",
        questionType: 'theory',
        correctAnswer: "The digestive system consists of the alimentary canal (mouth, esophagus, stomach, small intestine, large intestine) and accessory organs (liver, pancreas, gallbladder). Its function is to break down food mechanically and chemically for absorption of nutrients.",
        explanation: "This covers the basic structure and function of the digestive system.",
        topic: "Biology",
        difficulty: difficulty || 'hard',
      });
    }

    // Add image-based question for demonstration
    if (examType === 'JAMB') {
      baseQuestions.push({
        questionText: "In the diagram below, what type of chemical bond is shown between atoms A and B?",
        options: ["Ionic bond", "Covalent bond", "Metallic bond", "Hydrogen bond"],
        questionType: 'multiple_choice',
        correctAnswer: 1,
        explanation: "The diagram shows electron sharing between atoms, which is characteristic of covalent bonding.",
        topic: "Chemistry",
        difficulty: difficulty || 'medium',
        imageUrl: "https://example.com/chemistry-diagram.png", // Placeholder URL
      });
    }

    return baseQuestions.map((q, index) => ({
      ...q,
      id: `q_${index + 1}`,
      marks: q.questionType === 'theory' ? 10 : 1,
    }));
  };

  const initializeQuiz = async () => {
    try {
      // In a real app, this would fetch questions from an API or database
      // based on examType, subjectId, topicId, and difficulty
      const generatedQuestions = generateSampleQuestions();

      // Shuffle questions for variety (optional)
      const shuffledQuestions = generatedQuestions.sort(() => 0.5 - Math.random());

      // Limit questions based on session type
      let questionCount = 10; // Default
      if (sessionType === 'mock_exam') {
        questionCount = examType === 'JAMB' ? 40 : 20;
      } else if (sessionType === 'topic_test') {
        questionCount = 15;
      }

      const selectedQuestions = shuffledQuestions.slice(0, questionCount);
      setQuestions(selectedQuestions);
    } catch (error) {
      Alert.alert('Error', 'Failed to load quiz questions. Please try again.');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuizComplete = (results: QuizResults) => {
    // Navigate to results screen with quiz results
    navigation.navigate('Result', {
      sessionId: `session_${Date.now()}`,
      examType: results.examType,
      score: results.score,
      totalQuestions: results.totalQuestions,
    });
  };

  const handleExit = () => {
    navigation.goBack();
  };

  useEffect(() => {
    initializeQuiz();
  }, []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading Quiz...</Text>
        <Text style={styles.loadingSubtext}>
          Preparing {examType} {sessionType.replace('_', ' ')} questions
        </Text>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>No questions available</Text>
        <Text style={styles.errorSubtext}>
          Please try again or select a different topic.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <QuizEngine
        examType={examType}
        questions={questions}
        sessionType={sessionType}
        timeLimit={getTimeLimit()}
        onComplete={handleQuizComplete}
        onExit={handleExit}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 15,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F44336',
    marginBottom: 10,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default QuizScreen;