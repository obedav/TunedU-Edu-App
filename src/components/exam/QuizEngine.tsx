import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Image,
} from 'react-native';
import { ExamType } from '../../types/exam';
import FormatAwareQuestion from '../FormatAwareQuestion';

const { width } = Dimensions.get('window');

export interface QuizQuestion {
  id: string;
  questionText: string;
  options?: string[];
  questionType: 'multiple_choice' | 'true_false' | 'fill_blank' | 'essay' | 'theory';
  correctAnswer: number | string;
  explanation: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  imageUrl?: string;
  marks: number;
}

interface QuizEngineProps {
  examType: ExamType;
  questions: QuizQuestion[];
  sessionType: 'practice' | 'mock_exam' | 'topic_test' | 'timed_practice';
  timeLimit?: number; // in minutes
  onComplete: (results: QuizResults) => void;
  onExit: () => void;
}

export interface QuizResults {
  examType: ExamType;
  sessionType: string;
  totalQuestions: number;
  correctAnswers: number;
  totalMarks: number;
  obtainedMarks: number;
  timeSpent: number; // in seconds
  answers: (number | string | null)[];
  score: number; // calculated based on exam type
  grade?: string; // for WAEC/NECO
}

const QuizEngine: React.FC<QuizEngineProps> = ({
  examType,
  questions,
  sessionType,
  timeLimit,
  onComplete,
  onExit,
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | string | null)[]>(
    new Array(questions.length).fill(null)
  );
  const [timeRemaining, setTimeRemaining] = useState(timeLimit ? timeLimit * 60 : null);
  const [startTime] = useState(Date.now());
  const [showReview, setShowReview] = useState(false);

  // Exam format configurations
  const examFormats = {
    JAMB: {
      timePerQuestion: 100, // seconds (180 questions in 3 hours)
      optionsCount: 4,
      showInstantFeedback: sessionType === 'practice',
      backgroundColor: '#2196F3',
      simulateCBT: true,
    },
    WAEC: {
      timePerQuestion: 120, // seconds (more time for theory)
      optionsCount: 4,
      showInstantFeedback: true,
      backgroundColor: '#FF9800',
      allowTheoryMode: true,
    },
    NECO: {
      timePerQuestion: 110, // seconds
      optionsCount: 4,
      showInstantFeedback: true,
      backgroundColor: '#9C27B0',
      allowTheoryMode: true,
    },
  };

  const currentFormat = examFormats[examType];
  const currentQuestion = questions[currentQuestionIndex];

  // Timer effect
  useEffect(() => {
    if (timeRemaining && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev && prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev ? prev - 1 : null;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [timeRemaining]);

  const handleTimeUp = useCallback(() => {
    Alert.alert(
      'Time Up!',
      'Your time has expired. The quiz will be submitted automatically.',
      [{ text: 'OK', onPress: handleSubmit }]
    );
  }, []);

  const handleAnswerSelect = (answer: number | string) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = answer;
    setAnswers(newAnswers);
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setShowReview(true);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateResults = (): QuizResults => {
    let correctAnswers = 0;
    let obtainedMarks = 0;
    let totalMarks = 0;

    questions.forEach((question, index) => {
      totalMarks += question.marks;

      if (answers[index] !== null && answers[index] === question.correctAnswer) {
        correctAnswers++;
        obtainedMarks += question.marks;
      }
    });

    const timeSpent = Math.floor((Date.now() - startTime) / 1000);

    // Calculate score based on exam type
    let score = 0;
    let grade = undefined;

    switch (examType) {
      case 'JAMB':
        // JAMB uses 400-point scale
        score = Math.round((obtainedMarks / totalMarks) * 400);
        break;

      case 'WAEC':
      case 'NECO':
        // WAEC/NECO use percentage then convert to grades
        const percentage = (obtainedMarks / totalMarks) * 100;
        score = Math.round(percentage);

        // Grade conversion
        if (percentage >= 85) grade = 'A1';
        else if (percentage >= 80) grade = 'A2';
        else if (percentage >= 75) grade = 'A3';
        else if (percentage >= 70) grade = 'B2';
        else if (percentage >= 65) grade = 'B3';
        else if (percentage >= 60) grade = 'C4';
        else if (percentage >= 55) grade = 'C5';
        else if (percentage >= 50) grade = 'C6';
        else if (percentage >= 45) grade = 'D7';
        else if (percentage >= 40) grade = 'E8';
        else grade = 'F9';
        break;
    }

    return {
      examType,
      sessionType,
      totalQuestions: questions.length,
      correctAnswers,
      totalMarks,
      obtainedMarks,
      timeSpent,
      answers,
      score,
      grade,
    };
  };

  const handleSubmit = () => {
    const results = calculateResults();
    onComplete(results);
  };

  const handleExit = () => {
    Alert.alert(
      'Exit Quiz',
      'Are you sure you want to exit? Your progress will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Exit', style: 'destructive', onPress: onExit },
      ]
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    return ((currentQuestionIndex + 1) / questions.length) * 100;
  };

  const getPaceIndicator = () => {
    if (!timeLimit) return null;

    const expectedProgress = ((timeLimit * 60 - (timeRemaining || 0)) / (timeLimit * 60)) * 100;
    const actualProgress = getProgressPercentage();

    if (actualProgress > expectedProgress + 10) return 'ahead';
    if (actualProgress < expectedProgress - 10) return 'behind';
    return 'on-track';
  };

  const paceIndicator = getPaceIndicator();
  const paceColors = {
    'ahead': '#4CAF50',
    'on-track': '#FF9800',
    'behind': '#F44336'
  };

  if (showReview) {
    return (
      <View style={[styles.container, { backgroundColor: `${currentFormat.backgroundColor}10` }]}>
        <View style={styles.header}>
          <Text style={[styles.examTitle, { color: currentFormat.backgroundColor }]}>
            {examType} Quiz Review
          </Text>
        </View>

        <View style={styles.reviewContainer}>
          <Text style={styles.reviewTitle}>Review Your Answers</Text>
          <Text style={styles.reviewStats}>
            Answered: {answers.filter(a => a !== null).length} / {questions.length}
          </Text>

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: currentFormat.backgroundColor }]}
            onPress={handleSubmit}
          >
            <Text style={styles.submitButtonText}>Submit Quiz</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backToQuizButton}
            onPress={() => setShowReview(false)}
          >
            <Text style={styles.backToQuizButtonText}>Back to Quiz</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: `${currentFormat.backgroundColor}10` }]}>
      {/* Header with timer and progress */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleExit} style={styles.exitButton}>
          <Text style={styles.exitButtonText}>✕</Text>
        </TouchableOpacity>

        <Text style={[styles.examTitle, { color: currentFormat.backgroundColor }]}>
          {examType} {sessionType.replace('_', ' ').toUpperCase()}
        </Text>

        {timeRemaining && (
          <Text style={[styles.timer, timeRemaining < 300 && styles.timerWarning]}>
            {formatTime(timeRemaining)}
          </Text>
        )}
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${getProgressPercentage()}%`, backgroundColor: currentFormat.backgroundColor }
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentQuestionIndex + 1} / {questions.length}
        </Text>

        {paceIndicator && (
          <View style={[styles.paceIndicator, { backgroundColor: paceColors[paceIndicator] }]}>
            <Text style={styles.paceText}>
              {paceIndicator === 'ahead' ? '⚡ Ahead' : paceIndicator === 'behind' ? '🐌 Behind' : '✓ On Track'}
            </Text>
          </View>
        )}
      </View>

      {/* Question */}
      <View style={styles.questionContainer}>
        {currentQuestion.imageUrl && (
          <Image source={{ uri: currentQuestion.imageUrl }} style={styles.questionImage} />
        )}

        <FormatAwareQuestion
          examType={examType}
          questionText={currentQuestion.questionText}
          options={currentQuestion.options}
          questionType={currentQuestion.questionType}
          selectedAnswer={answers[currentQuestionIndex]}
          onAnswerSelect={handleAnswerSelect}
          showFeedback={currentFormat.showInstantFeedback && sessionType === 'practice'}
          correctAnswer={currentQuestion.correctAnswer}
          isReviewMode={false}
        />
      </View>

      {/* Navigation */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity
          style={[styles.navButton, currentQuestionIndex === 0 && styles.navButtonDisabled]}
          onPress={goToPreviousQuestion}
          disabled={currentQuestionIndex === 0}
        >
          <Text style={styles.navButtonText}>Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, { backgroundColor: currentFormat.backgroundColor }]}
          onPress={goToNextQuestion}
        >
          <Text style={[styles.navButtonText, { color: 'white' }]}>
            {currentQuestionIndex === questions.length - 1 ? 'Review' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  exitButton: {
    padding: 8,
  },
  exitButtonText: {
    fontSize: 18,
    color: '#666',
  },
  examTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  timer: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  timerWarning: {
    color: '#F44336',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'white',
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    marginRight: 15,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    minWidth: 50,
  },
  paceIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  paceText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  questionContainer: {
    flex: 1,
    padding: 20,
  },
  questionImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 15,
    resizeMode: 'contain',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
  },
  navButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
    minWidth: 80,
    alignItems: 'center',
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  reviewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  reviewTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  reviewStats: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  submitButton: {
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  backToQuizButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backToQuizButtonText: {
    color: '#666',
    fontSize: 16,
  },
});

export default QuizEngine;