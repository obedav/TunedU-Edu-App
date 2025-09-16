import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { ExamType } from '../types/exam';

const { width } = Dimensions.get('window');

export interface QuestionProps {
  examType: ExamType;
  questionText: string;
  options?: string[];
  questionType: 'multiple_choice' | 'true_false' | 'fill_blank' | 'essay' | 'theory';
  selectedAnswer?: number | string;
  onAnswerSelect: (answer: number | string) => void;
  showFeedback?: boolean;
  correctAnswer?: number | string;
  isReviewMode?: boolean;
  imageUrl?: string;
  marks?: number;
}

const FormatAwareQuestion: React.FC<QuestionProps> = ({
  examType,
  questionText,
  options = [],
  questionType,
  selectedAnswer,
  onAnswerSelect,
  showFeedback = false,
  correctAnswer,
  isReviewMode = false,
  imageUrl,
  marks = 1,
}) => {
  const [essayAnswer, setEssayAnswer] = useState(selectedAnswer as string || '');
  const examColors = {
    JAMB: '#2196F3',
    WAEC: '#FF9800',
    NECO: '#9C27B0',
  };

  const examColor = examColors[examType];

  const getAnswerStyle = (index: number) => {
    const baseStyle = [styles.optionButton];

    if (showFeedback && correctAnswer !== undefined) {
      if (index === correctAnswer) {
        baseStyle.push(styles.correctOption);
      } else if (index === selectedAnswer && index !== correctAnswer) {
        baseStyle.push(styles.incorrectOption);
      }
    } else if (selectedAnswer === index) {
      baseStyle.push([styles.selectedOption, { borderColor: examColor, backgroundColor: `${examColor}15` }]);
    }

    return baseStyle;
  };

  const getAnswerTextStyle = (index: number) => {
    const baseStyle = [styles.optionText];

    if (showFeedback && correctAnswer !== undefined) {
      if (index === correctAnswer) {
        baseStyle.push(styles.correctOptionText);
      } else if (index === selectedAnswer && index !== correctAnswer) {
        baseStyle.push(styles.incorrectOptionText);
      }
    } else if (selectedAnswer === index) {
      baseStyle.push([styles.selectedOptionText, { color: examColor }]);
    }

    return baseStyle;
  };

  const renderMultipleChoice = () => (
    <View style={styles.optionsContainer}>
      {options.map((option, index) => {
        const optionLabel = String.fromCharCode(65 + index); // A, B, C, D...

        return (
          <TouchableOpacity
            key={index}
            style={getAnswerStyle(index)}
            onPress={() => !isReviewMode && onAnswerSelect(index)}
            disabled={isReviewMode}
            activeOpacity={0.8}
          >
            <View style={[styles.optionLabel, selectedAnswer === index && { backgroundColor: examColor }]}>
              <Text style={[
                styles.optionLabelText,
                selectedAnswer === index && styles.selectedOptionLabelText
              ]}>
                {optionLabel}
              </Text>
            </View>
            <Text style={getAnswerTextStyle(index)}>
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );



  const renderTheory = () => (
    <View style={styles.theoryContainer}>
      <View style={styles.theoryInstructions}>
        <Text style={styles.theoryInstructionText}>
          This is a theory question. Provide a detailed explanation.
        </Text>
        <Text style={styles.marksText}>Marks: {marks}</Text>
      </View>
      <TextInput
        style={[styles.theoryInput, { borderColor: examColor }]}
        value={essayAnswer}
        onChangeText={(text) => {
          setEssayAnswer(text);
          onAnswerSelect(text);
        }}
        placeholder="Write your detailed answer here..."
        placeholderTextColor="#999"
        multiline={true}
        numberOfLines={12}
        textAlignVertical="top"
        editable={!isReviewMode}
      />
      <Text style={styles.wordCountText}>
        Words: {essayAnswer.trim().split(/\s+/).filter(word => word.length > 0).length}
      </Text>
    </View>
  );

  const renderTrueFalse = () => (
    <View style={styles.optionsContainer}>
      {['True', 'False'].map((option, index) => (
        <TouchableOpacity
          key={index}
          style={getAnswerStyle(index)}
          onPress={() => !isReviewMode && onAnswerSelect(index)}
          disabled={isReviewMode}
          activeOpacity={0.8}
        >
          <View style={[styles.optionLabel, selectedAnswer === index && { backgroundColor: examColor }]}>
            <Text style={[
              styles.optionLabelText,
              selectedAnswer === index && styles.selectedOptionLabelText
            ]}>
              {option === 'True' ? '✓' : '✗'}
            </Text>
          </View>
          <Text style={getAnswerTextStyle(index)}>
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderFillBlank = () => (
    <View style={styles.fillBlankContainer}>
      <TextInput
        style={[
          styles.fillBlankInput,
          { borderColor: examColor },
          showFeedback && selectedAnswer !== correctAnswer && styles.incorrectFillBlank
        ]}
        placeholder="Type your answer here..."
        placeholderTextColor="#999999"
        value={String(selectedAnswer || '')}
        onChangeText={(text) => !isReviewMode && onAnswerSelect(text)}
        editable={!isReviewMode}
        multiline={false}
        autoCapitalize="sentences"
        autoCorrect={true}
      />
      {showFeedback && correctAnswer && (
        <View style={styles.correctAnswerContainer}>
          <Text style={styles.correctAnswerLabel}>Correct Answer:</Text>
          <Text style={styles.correctAnswerText}>{String(correctAnswer)}</Text>
        </View>
      )}
    </View>
  );

  const renderEssay = () => (
    <View style={styles.essayContainer}>
      <TextInput
        style={[
          styles.essayInput,
          { borderColor: examColor }
        ]}
        placeholder="Write your essay answer here..."
        placeholderTextColor="#999999"
        value={String(selectedAnswer || '')}
        onChangeText={(text) => !isReviewMode && onAnswerSelect(text)}
        editable={!isReviewMode}
        multiline={true}
        numberOfLines={8}
        textAlignVertical="top"
        autoCapitalize="sentences"
        autoCorrect={true}
      />
      <Text style={styles.wordCountText}>
        Words: {String(selectedAnswer || '').split(/\s+/).filter(word => word.length > 0).length}
      </Text>
    </View>
  );

  const renderQuestionContent = () => {
    switch (questionType) {
      case 'multiple_choice':
        return renderMultipleChoice();
      case 'true_false':
        return renderTrueFalse();
      case 'fill_blank':
        return renderFillBlank();
      case 'essay':
        return renderEssay();
      case 'theory':
        return renderTheory();
      default:
        return renderMultipleChoice();
    }
  };

  const renderExamSpecificFormat = () => {
    // JAMB-specific formatting
    if (examType === 'JAMB') {
      return (
        <View style={styles.jambFormat}>
          <Text style={styles.examFormatLabel}>JAMB CBT Format</Text>
          {renderQuestionContent()}
        </View>
      );
    }

    // WAEC-specific formatting
    if (examType === 'WAEC') {
      return (
        <View style={styles.waecFormat}>
          <Text style={styles.examFormatLabel}>WAEC Format</Text>
          {renderQuestionContent()}
        </View>
      );
    }

    // NECO-specific formatting
    if (examType === 'NECO') {
      return (
        <View style={styles.necoFormat}>
          <Text style={styles.examFormatLabel}>NECO Format</Text>
          {renderQuestionContent()}
        </View>
      );
    }

    // Default format
    return renderQuestionContent();
  };

  return (
    <View style={styles.container}>
      <View style={[styles.questionHeader, { borderLeftColor: examColor }]}>
        <Text style={styles.questionText}>{questionText}</Text>
        {marks && marks > 1 && (
          <Text style={styles.marksIndicator}>[{marks} marks]</Text>
        )}
      </View>

      {imageUrl && (
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUrl }} style={styles.questionImage} resizeMode="contain" />
        </View>
      )}

      {renderExamSpecificFormat()}

      {showFeedback && (
        <View style={styles.feedbackContainer}>
          <Text style={styles.feedbackIcon}>
            {selectedAnswer === correctAnswer ? '✅' : '❌'}
          </Text>
          <Text style={styles.feedbackText}>
            {selectedAnswer === correctAnswer
              ? 'Correct! Well done.'
              : 'Incorrect. Review the explanation below.'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  questionHeader: {
    borderLeftWidth: 4,
    paddingLeft: 16,
    marginBottom: 20,
  },
  questionText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333333',
    fontWeight: '500',
  },
  examFormatLabel: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 12,
    fontWeight: '500',
  },
  jambFormat: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  waecFormat: {
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  necoFormat: {
    backgroundColor: '#F3E5F5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  optionsContainer: {
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    minHeight: 48,
  },
  selectedOption: {
    borderWidth: 2,
  },
  correctOption: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  incorrectOption: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
    borderWidth: 2,
  },
  optionLabel: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionLabelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
  },
  selectedOptionLabelText: {
    color: '#FFFFFF',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    color: '#333333',
  },
  selectedOptionText: {
    fontWeight: '500',
  },
  correctOptionText: {
    color: '#2E7D32',
    fontWeight: '500',
  },
  incorrectOptionText: {
    color: '#C62828',
    fontWeight: '500',
  },
  fillBlankContainer: {
    marginTop: 12,
  },
  fillBlankInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
    color: '#333333',
  },
  incorrectFillBlank: {
    borderColor: '#F44336',
    backgroundColor: '#FFEBEE',
  },
  correctAnswerContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
  },
  correctAnswerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginBottom: 4,
  },
  correctAnswerText: {
    fontSize: 15,
    color: '#2E7D32',
  },
  essayContainer: {
    marginTop: 12,
  },
  essayInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
    color: '#333333',
    minHeight: 120,
  },
  wordCountText: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'right',
    marginTop: 4,
  },
  feedbackContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  feedbackIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  feedbackText: {
    flex: 1,
    fontSize: 14,
    color: '#333333',
  },

  // New styles for enhanced functionality
  marksIndicator: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginLeft: 10,
  },
  imageContainer: {
    marginVertical: 15,
    alignItems: 'center',
  },
  questionImage: {
    width: width - 40,
    height: 200,
    borderRadius: 8,
  },
  theoryContainer: {
    marginTop: 12,
  },
  theoryInstructions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    padding: 10,
    backgroundColor: '#F0F8FF',
    borderRadius: 6,
  },
  theoryInstructionText: {
    fontSize: 14,
    color: '#2196F3',
    fontStyle: 'italic',
  },
  marksText: {
    fontSize: 14,
    color: '#FF9800',
    fontWeight: '600',
  },
  theoryInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
    color: '#333333',
    minHeight: 180,
  },
});

export default FormatAwareQuestion;