import { ExamType, SubjectType } from '../../types/exam';
import { ExamStandard, QuestionFormat, DifficultyLevel } from '../../types/content';

// Nigerian Exam Board Standards Implementation
export class ExamStandardsService {
  private static instance: ExamStandardsService;

  public static getInstance(): ExamStandardsService {
    if (!ExamStandardsService.instance) {
      ExamStandardsService.instance = new ExamStandardsService();
    }
    return ExamStandardsService.instance;
  }

  // JAMB Standards (Joint Admissions and Matriculation Board)
  private readonly jambStandards: Record<QuestionFormat, ExamStandard> = {
    multiple_choice: {
      examType: 'JAMB',
      questionFormat: 'multiple_choice',
      timeAllocation: 100, // 100 seconds per question (180 questions in 3 hours)
      markingScheme: {
        correct: 1,
        incorrect: 0,
        unanswered: 0,
      },
      difficultyDistribution: {
        easy: 0.20,    // 20% easy questions
        medium: 0.60,  // 60% medium questions
        hard: 0.20,    // 20% hard questions
      },
    },
    true_false: {
      examType: 'JAMB',
      questionFormat: 'true_false',
      timeAllocation: 60,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.30, medium: 0.50, hard: 0.20 },
    },
    fill_blank: {
      examType: 'JAMB',
      questionFormat: 'fill_blank',
      timeAllocation: 120,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.15, medium: 0.65, hard: 0.20 },
    },
    essay: {
      examType: 'JAMB',
      questionFormat: 'essay',
      timeAllocation: 900, // 15 minutes
      markingScheme: { correct: 5, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.10, medium: 0.60, hard: 0.30 },
    },
    theory: {
      examType: 'JAMB',
      questionFormat: 'theory',
      timeAllocation: 900,
      markingScheme: { correct: 5, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.10, medium: 0.60, hard: 0.30 },
    },
    practical: {
      examType: 'JAMB',
      questionFormat: 'practical',
      timeAllocation: 180,
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.20, medium: 0.50, hard: 0.30 },
    },
    comprehension: {
      examType: 'JAMB',
      questionFormat: 'comprehension',
      timeAllocation: 150,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.25, medium: 0.55, hard: 0.20 },
    },
    calculation: {
      examType: 'JAMB',
      questionFormat: 'calculation',
      timeAllocation: 180,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.15, medium: 0.60, hard: 0.25 },
    },
    diagram_based: {
      examType: 'JAMB',
      questionFormat: 'diagram_based',
      timeAllocation: 150,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.20, medium: 0.60, hard: 0.20 },
    },
  };

  // WAEC Standards (West African Examinations Council)
  private readonly waecStandards: Record<QuestionFormat, ExamStandard> = {
    multiple_choice: {
      examType: 'WAEC',
      questionFormat: 'multiple_choice',
      timeAllocation: 72, // 60 minutes for 50 questions
      markingScheme: {
        correct: 1,
        incorrect: 0,
        unanswered: 0,
      },
      difficultyDistribution: {
        easy: 0.30,
        medium: 0.50,
        hard: 0.20,
      },
    },
    theory: {
      examType: 'WAEC',
      questionFormat: 'theory',
      timeAllocation: 1800, // 30 minutes per theory question
      markingScheme: { correct: 10, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.20, medium: 0.50, hard: 0.30 },
    },
    essay: {
      examType: 'WAEC',
      questionFormat: 'essay',
      timeAllocation: 1800,
      markingScheme: { correct: 15, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.15, medium: 0.55, hard: 0.30 },
    },
    practical: {
      examType: 'WAEC',
      questionFormat: 'practical',
      timeAllocation: 2700, // 45 minutes for practical
      markingScheme: { correct: 20, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.25, medium: 0.45, hard: 0.30 },
    },
    comprehension: {
      examType: 'WAEC',
      questionFormat: 'comprehension',
      timeAllocation: 300, // 5 minutes per comprehension question
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.35, medium: 0.45, hard: 0.20 },
    },
    calculation: {
      examType: 'WAEC',
      questionFormat: 'calculation',
      timeAllocation: 240,
      markingScheme: { correct: 3, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.20, medium: 0.55, hard: 0.25 },
    },
    diagram_based: {
      examType: 'WAEC',
      questionFormat: 'diagram_based',
      timeAllocation: 180,
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.25, medium: 0.55, hard: 0.20 },
    },
    true_false: {
      examType: 'WAEC',
      questionFormat: 'true_false',
      timeAllocation: 60,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.40, medium: 0.45, hard: 0.15 },
    },
    fill_blank: {
      examType: 'WAEC',
      questionFormat: 'fill_blank',
      timeAllocation: 90,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.30, medium: 0.50, hard: 0.20 },
    },
  };

  // NECO Standards (National Examinations Council)
  private readonly necoStandards: Record<QuestionFormat, ExamStandard> = {
    multiple_choice: {
      examType: 'NECO',
      questionFormat: 'multiple_choice',
      timeAllocation: 60, // 60 minutes for 60 questions
      markingScheme: {
        correct: 1,
        incorrect: 0,
        unanswered: 0,
      },
      difficultyDistribution: {
        easy: 0.25,
        medium: 0.55,
        hard: 0.20,
      },
    },
    theory: {
      examType: 'NECO',
      questionFormat: 'theory',
      timeAllocation: 1200, // 20 minutes per theory question
      markingScheme: { correct: 8, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.20, medium: 0.60, hard: 0.20 },
    },
    essay: {
      examType: 'NECO',
      questionFormat: 'essay',
      timeAllocation: 1500,
      markingScheme: { correct: 12, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.15, medium: 0.60, hard: 0.25 },
    },
    practical: {
      examType: 'NECO',
      questionFormat: 'practical',
      timeAllocation: 2400, // 40 minutes for practical
      markingScheme: { correct: 15, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.30, medium: 0.45, hard: 0.25 },
    },
    comprehension: {
      examType: 'NECO',
      questionFormat: 'comprehension',
      timeAllocation: 240,
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.30, medium: 0.50, hard: 0.20 },
    },
    calculation: {
      examType: 'NECO',
      questionFormat: 'calculation',
      timeAllocation: 180,
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.25, medium: 0.55, hard: 0.20 },
    },
    diagram_based: {
      examType: 'NECO',
      questionFormat: 'diagram_based',
      timeAllocation: 150,
      markingScheme: { correct: 2, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.30, medium: 0.50, hard: 0.20 },
    },
    true_false: {
      examType: 'NECO',
      questionFormat: 'true_false',
      timeAllocation: 45,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.35, medium: 0.50, hard: 0.15 },
    },
    fill_blank: {
      examType: 'NECO',
      questionFormat: 'fill_blank',
      timeAllocation: 75,
      markingScheme: { correct: 1, incorrect: 0, unanswered: 0 },
      difficultyDistribution: { easy: 0.35, medium: 0.45, hard: 0.20 },
    },
  };

  // Get standard for specific exam type and format
  getStandard(examType: ExamType, format: QuestionFormat): ExamStandard {
    switch (examType) {
      case 'JAMB':
        return this.jambStandards[format];
      case 'WAEC':
        return this.waecStandards[format];
      case 'NECO':
        return this.necoStandards[format];
      default:
        throw new Error(`Unsupported exam type: ${examType}`);
    }
  }

  // Get all supported formats for an exam type
  getSupportedFormats(examType: ExamType): QuestionFormat[] {
    switch (examType) {
      case 'JAMB':
        return Object.keys(this.jambStandards) as QuestionFormat[];
      case 'WAEC':
        return Object.keys(this.waecStandards) as QuestionFormat[];
      case 'NECO':
        return Object.keys(this.necoStandards) as QuestionFormat[];
      default:
        return [];
    }
  }

  // Validate question against exam standards
  validateQuestion(
    examType: ExamType,
    format: QuestionFormat,
    difficulty: DifficultyLevel,
    timeSpent?: number
  ): {
    isValid: boolean;
    warnings: string[];
    recommendations: string[];
  } {
    const standard = this.getStandard(examType, format);
    const warnings: string[] = [];
    const recommendations: string[] = [];

    // Check difficulty distribution compliance
    const expectedDistribution = standard.difficultyDistribution[difficulty];
    if (expectedDistribution < 0.1) {
      warnings.push(`${difficulty} questions are limited to ${expectedDistribution * 100}% in ${examType} ${format} format`);
    }

    // Check time allocation
    if (timeSpent && timeSpent > standard.timeAllocation * 1.5) {
      warnings.push(`Question takes ${Math.round(timeSpent)}s, recommended maximum is ${standard.timeAllocation}s for ${examType}`);
      recommendations.push('Consider simplifying the question or breaking it into multiple parts');
    }

    // Exam-specific recommendations
    if (examType === 'JAMB' && format === 'multiple_choice') {
      recommendations.push('Ensure all options are plausible and of similar length');
      recommendations.push('Avoid negative statements and absolute terms');
    }

    if (examType === 'WAEC' && (format === 'theory' || format === 'essay')) {
      recommendations.push('Include clear marking scheme with point allocation');
      recommendations.push('Provide sample answers for theory questions');
    }

    if (examType === 'NECO' && format === 'practical') {
      recommendations.push('Include safety considerations and material requirements');
      recommendations.push('Specify expected outcomes and assessment criteria');
    }

    return {
      isValid: warnings.length === 0,
      warnings,
      recommendations,
    };
  }

  // Calculate optimal difficulty distribution for a set of questions
  calculateOptimalDistribution(
    examType: ExamType,
    format: QuestionFormat,
    totalQuestions: number
  ): Record<DifficultyLevel, number> {
    const standard = this.getStandard(examType, format);
    const distribution = standard.difficultyDistribution;

    return {
      easy: Math.round(totalQuestions * distribution.easy),
      medium: Math.round(totalQuestions * distribution.medium),
      hard: Math.round(totalQuestions * distribution.hard),
      expert: Math.round(totalQuestions * (distribution.expert || 0)),
    };
  }

  // Get subject-specific standards
  getSubjectStandards(examType: ExamType, subject: SubjectType): {
    preferredFormats: QuestionFormat[];
    topicWeights: Record<string, number>;
    specialRequirements: string[];
  } {
    const subjectStandards: Record<ExamType, Record<SubjectType, any>> = {
      JAMB: {
        'Mathematics': {
          preferredFormats: ['multiple_choice', 'calculation'],
          topicWeights: {
            'Algebra': 0.25,
            'Geometry': 0.20,
            'Calculus': 0.15,
            'Statistics': 0.15,
            'Trigonometry': 0.15,
            'Number and Numeration': 0.10,
          },
          specialRequirements: ['Include step-by-step solutions', 'Use standard mathematical notation'],
        },
        'English Language': {
          preferredFormats: ['multiple_choice', 'comprehension'],
          topicWeights: {
            'Comprehension': 0.30,
            'Grammar': 0.25,
            'Vocabulary': 0.20,
            'Literature': 0.15,
            'Composition': 0.10,
          },
          specialRequirements: ['Use Nigerian English variants', 'Include diverse text types'],
        },
        'Physics': {
          preferredFormats: ['multiple_choice', 'calculation', 'diagram_based'],
          topicWeights: {
            'Mechanics': 0.25,
            'Electricity': 0.20,
            'Waves and Optics': 0.20,
            'Thermodynamics': 0.15,
            'Modern Physics': 0.10,
            'Practical Physics': 0.10,
          },
          specialRequirements: ['Include diagrams for practical concepts', 'Use SI units consistently'],
        },
        // Add more subjects...
      } as Record<SubjectType, any>,
      WAEC: {
        'Mathematics': {
          preferredFormats: ['multiple_choice', 'theory', 'calculation'],
          topicWeights: {
            'Algebra': 0.30,
            'Geometry': 0.25,
            'Statistics': 0.20,
            'Trigonometry': 0.15,
            'Calculus': 0.10,
          },
          specialRequirements: ['Provide detailed working for theory', 'Include practical applications'],
        },
        // Add more subjects...
      } as Record<SubjectType, any>,
      NECO: {
        'Mathematics': {
          preferredFormats: ['multiple_choice', 'theory', 'practical'],
          topicWeights: {
            'Number and Numeration': 0.25,
            'Algebra': 0.25,
            'Geometry': 0.20,
            'Statistics': 0.15,
            'Mensuration': 0.15,
          },
          specialRequirements: ['Emphasize real-world applications', 'Include practical problem-solving'],
        },
        // Add more subjects...
      } as Record<SubjectType, any>,
    };

    return subjectStandards[examType][subject] || {
      preferredFormats: ['multiple_choice'],
      topicWeights: {},
      specialRequirements: [],
    };
  }

  // Generate quality score based on standards compliance
  calculateQualityScore(
    examType: ExamType,
    format: QuestionFormat,
    difficulty: DifficultyLevel,
    metadata: {
      hasExplanation: boolean;
      hasImages: boolean;
      timeCompliant: boolean;
      languageClarity: number; // 1-5
      contentAccuracy: number; // 1-5
    }
  ): number {
    let score = 0;
    const standard = this.getStandard(examType, format);

    // Base compliance score (40%)
    score += 40;

    // Content quality (30%)
    score += (metadata.contentAccuracy / 5) * 30;

    // Language clarity (20%)
    score += (metadata.languageClarity / 5) * 20;

    // Additional features (10%)
    if (metadata.hasExplanation) score += 5;
    if (metadata.hasImages && ['diagram_based', 'practical'].includes(format)) score += 3;
    if (metadata.timeCompliant) score += 2;

    return Math.min(100, Math.max(0, score));
  }
}