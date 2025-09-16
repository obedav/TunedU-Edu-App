import { ContentQuestion, ContentAdaptation, QuestionFormat, ExamType, DifficultyLevel, SubjectType } from '../../types/content';
import { ExamStandardsService } from './ExamStandardsService';
import { SubjectMappingService } from './SubjectMappingService';

export class ContentAdaptationService {
  private examStandardsService = new ExamStandardsService();
  private subjectMappingService = new SubjectMappingService();

  /**
   * Adapt a question from one exam type to another
   */
  adaptQuestion(
    sourceQuestion: ContentQuestion,
    targetExamType: ExamType,
    adaptationType: ContentAdaptation['adaptationType'] = 'format_change'
  ): ContentQuestion | null {
    try {
      // Check if adaptation is possible
      if (!this.canAdaptQuestion(sourceQuestion, targetExamType)) {
        return null;
      }

      const adaptedQuestion: ContentQuestion = {
        ...sourceQuestion,
        id: this.generateAdaptedQuestionId(sourceQuestion.id, targetExamType),
        examTypes: [targetExamType],
        lastUpdated: new Date(),
        version: 1,
      };

      // Apply exam-specific adaptations
      switch (adaptationType) {
        case 'direct_copy':
          return this.directCopy(adaptedQuestion, targetExamType);

        case 'format_change':
          return this.formatChange(adaptedQuestion, targetExamType);

        case 'difficulty_adjust':
          return this.difficultyAdjust(adaptedQuestion, targetExamType);

        case 'style_adapt':
          return this.styleAdapt(adaptedQuestion, targetExamType);

        default:
          return this.formatChange(adaptedQuestion, targetExamType);
      }
    } catch (error) {
      console.error('Error adapting question:', error);
      return null;
    }
  }

  /**
   * Direct copy with minimal changes
   */
  private directCopy(question: ContentQuestion, targetExamType: ExamType): ContentQuestion {
    const targetStandards = this.examStandardsService.getStandards(targetExamType, question.format);

    if (targetStandards) {
      question.estimatedTime = targetStandards.timeAllocation;
      question.marks = this.calculateMarks(targetExamType, question.format);
    }

    return question;
  }

  /**
   * Change question format to match target exam
   */
  private formatChange(question: ContentQuestion, targetExamType: ExamType): ContentQuestion {
    const targetFormat = this.getOptimalFormat(targetExamType, question.subject);

    if (targetFormat !== question.format) {
      question.format = targetFormat;
      question = this.adaptQuestionFormat(question, targetFormat);
    }

    const targetStandards = this.examStandardsService.getStandards(targetExamType, targetFormat);
    if (targetStandards) {
      question.estimatedTime = targetStandards.timeAllocation;
      question.marks = this.calculateMarks(targetExamType, targetFormat);
    }

    return question;
  }

  /**
   * Adjust difficulty to match target exam standards
   */
  private difficultyAdjust(question: ContentQuestion, targetExamType: ExamType): ContentQuestion {
    const targetDifficulty = this.getOptimalDifficulty(targetExamType, question.subject);

    if (targetDifficulty !== question.difficulty) {
      question.difficulty = targetDifficulty;
      question = this.adjustQuestionDifficulty(question, targetDifficulty);
    }

    return this.formatChange(question, targetExamType);
  }

  /**
   * Adapt language and style to match target exam
   */
  private styleAdapt(question: ContentQuestion, targetExamType: ExamType): ContentQuestion {
    question.questionText = this.adaptLanguageStyle(question.questionText, targetExamType);

    if (question.options) {
      question.options = question.options.map(option =>
        this.adaptLanguageStyle(option, targetExamType)
      );
    }

    question.explanation = this.adaptLanguageStyle(question.explanation, targetExamType);

    return this.formatChange(question, targetExamType);
  }

  /**
   * Check if a question can be adapted to target exam type
   */
  private canAdaptQuestion(question: ContentQuestion, targetExamType: ExamType): boolean {
    // Check if subject is supported in target exam
    const subjectMapping = this.subjectMappingService.getMapping(question.subject);
    if (!subjectMapping?.examMappings[targetExamType]) {
      return false;
    }

    // Check if format can be adapted
    const supportedFormats = this.getSupportedFormats(targetExamType, question.subject);
    const canAdaptFormat = this.canAdaptToFormat(question.format, supportedFormats);

    return canAdaptFormat;
  }

  /**
   * Adapt question format
   */
  private adaptQuestionFormat(question: ContentQuestion, targetFormat: QuestionFormat): ContentQuestion {
    switch (targetFormat) {
      case 'multiple_choice':
        return this.adaptToMultipleChoice(question);

      case 'true_false':
        return this.adaptToTrueFalse(question);

      case 'fill_blank':
        return this.adaptToFillBlank(question);

      case 'essay':
        return this.adaptToEssay(question);

      case 'theory':
        return this.adaptToTheory(question);

      case 'practical':
        return this.adaptToPractical(question);

      default:
        return question;
    }
  }

  /**
   * Convert to multiple choice format
   */
  private adaptToMultipleChoice(question: ContentQuestion): ContentQuestion {
    if (question.format === 'multiple_choice') return question;

    // Generate options if not present
    if (!question.options || question.options.length === 0) {
      question.options = this.generateOptions(question);
    }

    // Ensure 4 options for JAMB, 5 for WAEC/NECO
    const targetOptionCount = question.examTypes.includes('JAMB') ? 4 : 5;
    question.options = this.adjustOptionCount(question.options, targetOptionCount, question);

    return question;
  }

  /**
   * Convert to true/false format
   */
  private adaptToTrueFalse(question: ContentQuestion): ContentQuestion {
    question.options = ['True', 'False'];
    question.correctAnswer = this.convertToTrueFalse(question.questionText, question.correctAnswer);
    return question;
  }

  /**
   * Convert to fill in the blank format
   */
  private adaptToFillBlank(question: ContentQuestion): ContentQuestion {
    question.questionText = this.convertToFillBlank(question.questionText);
    question.options = undefined;
    return question;
  }

  /**
   * Convert to essay format
   */
  private adaptToEssay(question: ContentQuestion): ContentQuestion {
    question.questionText = this.expandToEssayQuestion(question.questionText);
    question.options = undefined;
    question.correctAnswer = this.generateEssayPoints(question);
    return question;
  }

  /**
   * Convert to theory format
   */
  private adaptToTheory(question: ContentQuestion): ContentQuestion {
    question.questionText = this.adaptToTheoryStyle(question.questionText);
    question.options = undefined;
    question.correctAnswer = this.generateTheoryAnswer(question);
    return question;
  }

  /**
   * Convert to practical format
   */
  private adaptToPractical(question: ContentQuestion): ContentQuestion {
    question.questionText = this.adaptToPracticalStyle(question.questionText);
    question.options = undefined;
    question.correctAnswer = this.generatePracticalSteps(question);
    return question;
  }

  /**
   * Get optimal format for target exam and subject
   */
  private getOptimalFormat(examType: ExamType, subject: SubjectType): QuestionFormat {
    const formatPreferences: Record<ExamType, Record<string, QuestionFormat>> = {
      JAMB: {
        'Mathematics': 'multiple_choice',
        'Physics': 'multiple_choice',
        'Chemistry': 'multiple_choice',
        'Biology': 'multiple_choice',
        'English Language': 'multiple_choice',
        default: 'multiple_choice'
      },
      WAEC: {
        'Mathematics': 'theory',
        'Physics': 'theory',
        'Chemistry': 'practical',
        'Biology': 'practical',
        'English Language': 'essay',
        default: 'multiple_choice'
      },
      NECO: {
        'Mathematics': 'theory',
        'Physics': 'practical',
        'Chemistry': 'practical',
        'Biology': 'practical',
        'English Language': 'essay',
        default: 'multiple_choice'
      }
    };

    return formatPreferences[examType][subject] || formatPreferences[examType].default;
  }

  /**
   * Get optimal difficulty for target exam
   */
  private getOptimalDifficulty(examType: ExamType, subject: SubjectType): DifficultyLevel {
    const difficultyPreferences: Record<ExamType, DifficultyLevel> = {
      JAMB: 'medium',
      WAEC: 'medium',
      NECO: 'medium'
    };

    return difficultyPreferences[examType];
  }

  /**
   * Adapt language style for target exam
   */
  private adaptLanguageStyle(text: string, targetExamType: ExamType): string {
    const stylePatterns: Record<ExamType, { formal: boolean; concise: boolean; technical: boolean }> = {
      JAMB: { formal: true, concise: true, technical: false },
      WAEC: { formal: true, concise: false, technical: true },
      NECO: { formal: true, concise: false, technical: true }
    };

    const style = stylePatterns[targetExamType];
    let adaptedText = text;

    if (style.formal) {
      adaptedText = this.makeFormal(adaptedText);
    }

    if (style.concise) {
      adaptedText = this.makeConcise(adaptedText);
    }

    if (style.technical) {
      adaptedText = this.addTechnicalTerms(adaptedText);
    }

    return adaptedText;
  }

  /**
   * Generate options for multiple choice
   */
  private generateOptions(question: ContentQuestion): string[] {
    // Basic option generation logic
    const correctAnswer = String(question.correctAnswer);
    const options = [correctAnswer];

    // Generate plausible distractors based on subject and topic
    const distractors = this.generateDistractors(question);
    options.push(...distractors);

    // Shuffle options
    return this.shuffleArray(options);
  }

  /**
   * Generate distractors for multiple choice questions
   */
  private generateDistractors(question: ContentQuestion): string[] {
    const distractors: string[] = [];
    const correctAnswer = String(question.correctAnswer);

    // Subject-specific distractor generation
    switch (question.subject) {
      case 'Mathematics':
        distractors.push(...this.generateMathDistractors(correctAnswer, question));
        break;
      case 'Physics':
        distractors.push(...this.generatePhysicsDistractors(correctAnswer, question));
        break;
      case 'Chemistry':
        distractors.push(...this.generateChemistryDistractors(correctAnswer, question));
        break;
      default:
        distractors.push(...this.generateGenericDistractors(correctAnswer, question));
    }

    return distractors.slice(0, 3); // Take first 3 distractors
  }

  /**
   * Calculate marks for target exam type and format
   */
  private calculateMarks(examType: ExamType, format: QuestionFormat): number {
    const markingSchemes: Record<ExamType, Record<QuestionFormat, number>> = {
      JAMB: {
        multiple_choice: 1,
        true_false: 1,
        fill_blank: 1,
        essay: 1,
        theory: 1,
        practical: 1,
        comprehension: 1,
        calculation: 1,
        diagram_based: 1
      },
      WAEC: {
        multiple_choice: 1,
        true_false: 1,
        fill_blank: 2,
        essay: 15,
        theory: 10,
        practical: 20,
        comprehension: 5,
        calculation: 5,
        diagram_based: 5
      },
      NECO: {
        multiple_choice: 1,
        true_false: 1,
        fill_blank: 2,
        essay: 15,
        theory: 10,
        practical: 20,
        comprehension: 5,
        calculation: 5,
        diagram_based: 5
      }
    };

    return markingSchemes[examType][format] || 1;
  }

  // Helper methods for format conversion
  private convertToTrueFalse(questionText: string, correctAnswer: any): string {
    // Simple heuristic: if answer contains positive indicators, return "True"
    const positiveIndicators = ['yes', 'true', 'correct', 'right', 'positive'];
    const answerStr = String(correctAnswer).toLowerCase();

    return positiveIndicators.some(indicator => answerStr.includes(indicator)) ? 'True' : 'False';
  }

  private convertToFillBlank(questionText: string): string {
    // Replace key terms with blanks
    return questionText.replace(/\b[A-Z][a-z]+\b/g, (match, offset, string) => {
      // Replace some capitalized words with blanks
      return Math.random() > 0.7 ? '________' : match;
    });
  }

  private expandToEssayQuestion(questionText: string): string {
    const essayPrompts = [
      'Discuss in detail',
      'Explain comprehensively',
      'Analyze and evaluate',
      'Compare and contrast',
      'Critically examine'
    ];

    const randomPrompt = essayPrompts[Math.floor(Math.random() * essayPrompts.length)];
    return `${randomPrompt} ${questionText.toLowerCase()}`;
  }

  private generateEssayPoints(question: ContentQuestion): string {
    return `Key points to address: 1) ${question.explanation} 2) Supporting examples 3) Conclusion`;
  }

  private adaptToTheoryStyle(questionText: string): string {
    return questionText.replace(/^/, 'Explain the concept of ');
  }

  private generateTheoryAnswer(question: ContentQuestion): string {
    return `Theory answer: ${question.explanation}`;
  }

  private adaptToPracticalStyle(questionText: string): string {
    return questionText.replace(/^/, 'Demonstrate practically how to ');
  }

  private generatePracticalSteps(question: ContentQuestion): string {
    return `Practical steps: 1) Preparation 2) Procedure 3) Observation 4) Conclusion`;
  }

  private getSupportedFormats(examType: ExamType, subject: SubjectType): QuestionFormat[] {
    // Return supported formats for each exam type
    const supportedFormats: Record<ExamType, QuestionFormat[]> = {
      JAMB: ['multiple_choice'],
      WAEC: ['multiple_choice', 'essay', 'theory', 'practical'],
      NECO: ['multiple_choice', 'essay', 'theory', 'practical']
    };

    return supportedFormats[examType] || ['multiple_choice'];
  }

  private canAdaptToFormat(sourceFormat: QuestionFormat, targetFormats: QuestionFormat[]): boolean {
    // All formats can be adapted to multiple choice
    if (targetFormats.includes('multiple_choice')) return true;

    // Check specific adaptations
    return targetFormats.some(format => this.isFormatCompatible(sourceFormat, format));
  }

  private isFormatCompatible(sourceFormat: QuestionFormat, targetFormat: QuestionFormat): boolean {
    const compatibilityMatrix: Record<QuestionFormat, QuestionFormat[]> = {
      multiple_choice: ['true_false', 'fill_blank'],
      true_false: ['multiple_choice'],
      fill_blank: ['multiple_choice', 'essay'],
      essay: ['theory', 'fill_blank'],
      theory: ['essay', 'practical'],
      practical: ['theory'],
      comprehension: ['multiple_choice', 'essay'],
      calculation: ['multiple_choice', 'theory'],
      diagram_based: ['multiple_choice', 'practical']
    };

    return compatibilityMatrix[sourceFormat]?.includes(targetFormat) || false;
  }

  private adjustOptionCount(options: string[], targetCount: number, question: ContentQuestion): string[] {
    if (options.length === targetCount) return options;

    if (options.length > targetCount) {
      // Remove excess options (keep correct answer)
      const correctAnswer = String(question.correctAnswer);
      const filteredOptions = options.filter(option => option === correctAnswer);
      const otherOptions = options.filter(option => option !== correctAnswer);

      return [...filteredOptions, ...otherOptions.slice(0, targetCount - 1)];
    } else {
      // Add more options
      const additionalOptions = this.generateDistractors(question);
      return [...options, ...additionalOptions].slice(0, targetCount);
    }
  }

  private makeFormal(text: string): string {
    return text
      .replace(/can't/g, 'cannot')
      .replace(/won't/g, 'will not')
      .replace(/don't/g, 'do not')
      .replace(/isn't/g, 'is not');
  }

  private makeConcise(text: string): string {
    return text
      .replace(/in order to/g, 'to')
      .replace(/due to the fact that/g, 'because')
      .replace(/a large number of/g, 'many');
  }

  private addTechnicalTerms(text: string): string {
    // Add subject-specific technical terms
    return text;
  }

  private generateMathDistractors(correctAnswer: string, question: ContentQuestion): string[] {
    const num = parseFloat(correctAnswer);
    if (isNaN(num)) return [`${correctAnswer} + 1`, `${correctAnswer} - 1`, `2 × ${correctAnswer}`];

    return [
      String(num + 1),
      String(num - 1),
      String(num * 2),
      String(num / 2)
    ].filter(d => d !== correctAnswer).slice(0, 3);
  }

  private generatePhysicsDistractors(correctAnswer: string, question: ContentQuestion): string[] {
    return [
      `${correctAnswer} (with friction)`,
      `${correctAnswer} (without friction)`,
      `${correctAnswer} (approximation)`
    ];
  }

  private generateChemistryDistractors(correctAnswer: string, question: ContentQuestion): string[] {
    return [
      `${correctAnswer} (aqueous)`,
      `${correctAnswer} (gaseous)`,
      `${correctAnswer} (solid)`
    ];
  }

  private generateGenericDistractors(correctAnswer: string, question: ContentQuestion): string[] {
    return [
      `Not ${correctAnswer}`,
      `Partially ${correctAnswer}`,
      `Similar to ${correctAnswer}`
    ];
  }

  private shuffleArray(array: string[]): string[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private generateAdaptedQuestionId(sourceId: string, targetExamType: ExamType): string {
    return `${sourceId}_adapted_${targetExamType}_${Date.now()}`;
  }

  /**
   * Batch adapt multiple questions
   */
  adaptQuestions(
    questions: ContentQuestion[],
    targetExamType: ExamType,
    adaptationType: ContentAdaptation['adaptationType'] = 'format_change'
  ): ContentQuestion[] {
    return questions
      .map(question => this.adaptQuestion(question, targetExamType, adaptationType))
      .filter(question => question !== null) as ContentQuestion[];
  }

  /**
   * Get adaptation suggestions for a question
   */
  getAdaptationSuggestions(question: ContentQuestion, targetExamType: ExamType): {
    canAdapt: boolean;
    suggestedAdaptations: ContentAdaptation['adaptationType'][];
    estimatedQuality: number;
    recommendations: string[];
  } {
    const canAdapt = this.canAdaptQuestion(question, targetExamType);
    const suggestedAdaptations: ContentAdaptation['adaptationType'][] = [];
    const recommendations: string[] = [];

    if (canAdapt) {
      // Determine best adaptation strategies
      if (question.examTypes.includes(targetExamType)) {
        suggestedAdaptations.push('direct_copy');
      } else {
        suggestedAdaptations.push('format_change', 'difficulty_adjust', 'style_adapt');
      }

      // Add recommendations
      recommendations.push(
        `Adapt from ${question.examTypes.join(', ')} to ${targetExamType}`,
        `Consider ${this.getOptimalFormat(targetExamType, question.subject)} format`,
        `Adjust difficulty to ${this.getOptimalDifficulty(targetExamType, question.subject)}`
      );
    } else {
      recommendations.push(
        'Question cannot be adapted to target exam type',
        'Subject not supported in target exam',
        'Format incompatible with target exam standards'
      );
    }

    const estimatedQuality = canAdapt ? this.calculateAdaptationQuality(question, targetExamType) : 0;

    return {
      canAdapt,
      suggestedAdaptations,
      estimatedQuality,
      recommendations
    };
  }

  private calculateAdaptationQuality(question: ContentQuestion, targetExamType: ExamType): number {
    let quality = 50; // Base quality

    // Subject compatibility
    const subjectMapping = this.subjectMappingService.getMapping(question.subject);
    if (subjectMapping?.examMappings[targetExamType]) {
      quality += 20;
    }

    // Format compatibility
    const supportedFormats = this.getSupportedFormats(targetExamType, question.subject);
    if (supportedFormats.includes(question.format)) {
      quality += 20;
    }

    // Difficulty appropriateness
    const optimalDifficulty = this.getOptimalDifficulty(targetExamType, question.subject);
    if (question.difficulty === optimalDifficulty) {
      quality += 10;
    }

    return Math.min(quality, 100);
  }
}