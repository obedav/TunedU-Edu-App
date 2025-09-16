import { ExamType, SubjectType } from '../../types/exam';
import { SubjectMapping, TopicMapping, QuestionFormat } from '../../types/content';

export class SubjectMappingService {
  private static instance: SubjectMappingService;

  public static getInstance(): SubjectMappingService {
    if (!SubjectMappingService.instance) {
      SubjectMappingService.instance = new SubjectMappingService();
    }
    return SubjectMappingService.instance;
  }

  // Comprehensive subject mapping across Nigerian exam boards
  private readonly subjectMappings: Record<SubjectType, SubjectMapping> = {
    'Mathematics': {
      coreSubject: 'Mathematics',
      examMappings: {
        JAMB: {
          subjectCode: 'MAT',
          subjectName: 'Use of English',
          topics: this.getMathematicsTopics('JAMB'),
          requirements: ['Calculator allowed', '45 questions in 45 minutes'],
          totalQuestions: 45,
          timeAllocation: 2700, // 45 minutes
        },
        WAEC: {
          subjectCode: 'MATH001',
          subjectName: 'Mathematics (Core)',
          topics: this.getMathematicsTopics('WAEC'),
          requirements: ['Paper 1: Objective (50 questions)', 'Paper 2: Theory (13 questions)', 'Paper 3: Practical'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'MTH',
          subjectName: 'Mathematics',
          topics: this.getMathematicsTopics('NECO'),
          requirements: ['Paper 1: Objective (60 questions)', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 60,
          timeAllocation: 3600, // 60 minutes
        },
      },
    },

    'English Language': {
      coreSubject: 'English Language',
      examMappings: {
        JAMB: {
          subjectCode: 'ENG',
          subjectName: 'Use of English',
          topics: this.getEnglishTopics('JAMB'),
          requirements: ['Comprehension passages', 'Grammar and usage', 'Vocabulary'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'ENG001',
          subjectName: 'English Language',
          topics: this.getEnglishTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Essay', 'Paper 3: Oral'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'ENG',
          subjectName: 'English Language',
          topics: this.getEnglishTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Essay', 'Paper 3: Oral'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    'Physics': {
      coreSubject: 'Physics',
      examMappings: {
        JAMB: {
          subjectCode: 'PHY',
          subjectName: 'Physics',
          topics: this.getPhysicsTopics('JAMB'),
          requirements: ['45 questions covering all topics', 'Emphasis on calculations'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'PHY001',
          subjectName: 'Physics',
          topics: this.getPhysicsTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'PHY',
          subjectName: 'Physics',
          topics: this.getPhysicsTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    'Chemistry': {
      coreSubject: 'Chemistry',
      examMappings: {
        JAMB: {
          subjectCode: 'CHE',
          subjectName: 'Chemistry',
          topics: this.getChemistryTopics('JAMB'),
          requirements: ['Periodic table provided', 'Chemical equations emphasis'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'CHE001',
          subjectName: 'Chemistry',
          topics: this.getChemistryTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'CHE',
          subjectName: 'Chemistry',
          topics: this.getChemistryTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    'Biology': {
      coreSubject: 'Biology',
      examMappings: {
        JAMB: {
          subjectCode: 'BIO',
          subjectName: 'Biology',
          topics: this.getBiologyTopics('JAMB'),
          requirements: ['Diagrams and illustrations', 'Classification emphasis'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'BIO001',
          subjectName: 'Biology',
          topics: this.getBiologyTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'BIO',
          subjectName: 'Biology',
          topics: this.getBiologyTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory', 'Paper 3: Practical'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    // Add more subjects with similar comprehensive mappings
    'Economics': {
      coreSubject: 'Economics',
      examMappings: {
        JAMB: {
          subjectCode: 'ECO',
          subjectName: 'Economics',
          topics: this.getEconomicsTopics('JAMB'),
          requirements: ['Current affairs integration', 'Nigerian economic focus'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'ECO001',
          subjectName: 'Economics',
          topics: this.getEconomicsTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'ECO',
          subjectName: 'Economics',
          topics: this.getEconomicsTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    'Government': {
      coreSubject: 'Government',
      examMappings: {
        JAMB: {
          subjectCode: 'GOV',
          subjectName: 'Government',
          topics: this.getGovernmentTopics('JAMB'),
          requirements: ['Nigerian constitution focus', 'Comparative government'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: 'GOV001',
          subjectName: 'Government',
          topics: this.getGovernmentTopics('WAEC'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: 'GOV',
          subjectName: 'Government',
          topics: this.getGovernmentTopics('NECO'),
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    },

    // Initialize other subjects with minimal mappings for now
    'Literature in English': this.createBasicMapping('Literature in English', 'LIT'),
    'Geography': this.createBasicMapping('Geography', 'GEO'),
    'History': this.createBasicMapping('History', 'HIS'),
    'Agricultural Science': this.createBasicMapping('Agricultural Science', 'AGR'),
    'Commerce': this.createBasicMapping('Commerce', 'COM'),
    'Accounting': this.createBasicMapping('Accounting', 'ACC'),
    'Further Mathematics': this.createBasicMapping('Further Mathematics', 'FMA'),
    'Computer Studies': this.createBasicMapping('Computer Studies', 'CRS'),
    'Civic Education': this.createBasicMapping('Civic Education', 'CIV'),
    'Technical Drawing': this.createBasicMapping('Technical Drawing', 'TDR'),
    'Food and Nutrition': this.createBasicMapping('Food and Nutrition', 'FAN'),
    'Health Education': this.createBasicMapping('Health Education', 'HED'),
    'Visual Arts': this.createBasicMapping('Visual Arts', 'VAR'),
    'Music': this.createBasicMapping('Music', 'MUS'),
    'French': this.createBasicMapping('French', 'FRE'),
    'Arabic': this.createBasicMapping('Arabic', 'ARA'),
    'Hausa': this.createBasicMapping('Hausa', 'HAU'),
    'Igbo': this.createBasicMapping('Igbo', 'IGB'),
    'Yoruba': this.createBasicMapping('Yoruba', 'YOR'),
  };

  // Helper method to create basic mapping for subjects
  private createBasicMapping(subjectName: SubjectType, code: string): SubjectMapping {
    return {
      coreSubject: subjectName,
      examMappings: {
        JAMB: {
          subjectCode: code,
          subjectName,
          topics: [],
          requirements: ['45 questions', 'Multiple choice format'],
          totalQuestions: 45,
          timeAllocation: 2700,
        },
        WAEC: {
          subjectCode: `${code}001`,
          subjectName,
          topics: [],
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 50,
          timeAllocation: 2700,
        },
        NECO: {
          subjectCode: code,
          subjectName,
          topics: [],
          requirements: ['Paper 1: Objective', 'Paper 2: Theory'],
          totalQuestions: 60,
          timeAllocation: 3600,
        },
      },
    };
  }

  // Mathematics topic mappings
  private getMathematicsTopics(examType: ExamType): TopicMapping[] {
    const baseTopics = [
      'Number and Numeration',
      'Algebra',
      'Geometry',
      'Trigonometry',
      'Statistics',
      'Probability',
      'Calculus',
      'Mensuration',
    ];

    return baseTopics.map((topic, index) => ({
      id: `math_${examType.toLowerCase()}_${index}`,
      topicName: topic,
      examType,
      weight: examType === 'JAMB' ? 0.125 : examType === 'WAEC' ? this.getWAECMathWeight(topic) : this.getNECOMathWeight(topic),
      difficultyDistribution: {
        easy: 0.25,
        medium: 0.55,
        hard: 0.20,
        expert: 0.00,
      },
      questionFormats: examType === 'JAMB' ? ['multiple_choice', 'calculation'] : ['multiple_choice', 'theory', 'calculation'],
      prerequisites: this.getMathPrerequisites(topic),
      learningObjectives: this.getMathObjectives(topic),
    }));
  }

  private getWAECMathWeight(topic: string): number {
    const weights: Record<string, number> = {
      'Number and Numeration': 0.15,
      'Algebra': 0.25,
      'Geometry': 0.20,
      'Trigonometry': 0.15,
      'Statistics': 0.10,
      'Probability': 0.05,
      'Calculus': 0.05,
      'Mensuration': 0.05,
    };
    return weights[topic] || 0.125;
  }

  private getNECOMathWeight(topic: string): number {
    const weights: Record<string, number> = {
      'Number and Numeration': 0.20,
      'Algebra': 0.25,
      'Geometry': 0.20,
      'Trigonometry': 0.10,
      'Statistics': 0.10,
      'Probability': 0.05,
      'Calculus': 0.05,
      'Mensuration': 0.05,
    };
    return weights[topic] || 0.125;
  }

  private getMathPrerequisites(topic: string): string[] {
    const prerequisites: Record<string, string[]> = {
      'Algebra': ['Number and Numeration'],
      'Trigonometry': ['Algebra', 'Geometry'],
      'Calculus': ['Algebra', 'Trigonometry'],
      'Statistics': ['Number and Numeration', 'Algebra'],
      'Probability': ['Statistics'],
    };
    return prerequisites[topic] || [];
  }

  private getMathObjectives(topic: string): string[] {
    const objectives: Record<string, string[]> = {
      'Number and Numeration': [
        'Understand number systems and operations',
        'Apply properties of integers and rational numbers',
        'Solve problems involving indices and logarithms',
      ],
      'Algebra': [
        'Manipulate algebraic expressions',
        'Solve linear and quadratic equations',
        'Work with polynomials and inequalities',
      ],
      'Geometry': [
        'Apply properties of angles and polygons',
        'Solve problems involving circles and constructions',
        'Calculate areas and volumes of geometric shapes',
      ],
    };
    return objectives[topic] || [];
  }

  // English Language topic mappings
  private getEnglishTopics(examType: ExamType): TopicMapping[] {
    const topics = [
      'Comprehension',
      'Grammar and Usage',
      'Vocabulary',
      'Register',
      'Oral Forms',
      'Written Forms',
    ];

    return topics.map((topic, index) => ({
      id: `eng_${examType.toLowerCase()}_${index}`,
      topicName: topic,
      examType,
      weight: this.getEnglishWeight(topic, examType),
      difficultyDistribution: {
        easy: 0.30,
        medium: 0.50,
        hard: 0.20,
        expert: 0.00,
      },
      questionFormats: this.getEnglishFormats(topic, examType),
      prerequisites: [],
      learningObjectives: this.getEnglishObjectives(topic),
    }));
  }

  private getEnglishWeight(topic: string, examType: ExamType): number {
    const weights: Record<ExamType, Record<string, number>> = {
      JAMB: {
        'Comprehension': 0.40,
        'Grammar and Usage': 0.25,
        'Vocabulary': 0.20,
        'Register': 0.15,
      },
      WAEC: {
        'Comprehension': 0.30,
        'Grammar and Usage': 0.30,
        'Vocabulary': 0.20,
        'Oral Forms': 0.10,
        'Written Forms': 0.10,
      },
      NECO: {
        'Comprehension': 0.35,
        'Grammar and Usage': 0.30,
        'Vocabulary': 0.20,
        'Oral Forms': 0.08,
        'Written Forms': 0.07,
      },
    };
    return weights[examType][topic] || 0.16;
  }

  private getEnglishFormats(topic: string, examType: ExamType): QuestionFormat[] {
    if (topic === 'Comprehension') {
      return ['comprehension', 'multiple_choice'];
    }
    if (topic === 'Written Forms' && examType !== 'JAMB') {
      return ['essay', 'theory'];
    }
    return ['multiple_choice'];
  }

  private getEnglishObjectives(topic: string): string[] {
    const objectives: Record<string, string[]> = {
      'Comprehension': [
        'Extract main ideas from passages',
        'Identify supporting details and evidence',
        'Make inferences and draw conclusions',
      ],
      'Grammar and Usage': [
        'Apply correct grammatical structures',
        'Use appropriate tenses and aspects',
        'Demonstrate concord and agreement rules',
      ],
      'Vocabulary': [
        'Use words appropriately in context',
        'Understand word formation and etymology',
        'Recognize synonyms and antonyms',
      ],
    };
    return objectives[topic] || [];
  }

  // Physics, Chemistry, Biology, Economics, Government topic methods
  // (Similar implementation pattern for other subjects)
  private getPhysicsTopics(examType: ExamType): TopicMapping[] {
    // Implementation for Physics topics
    return [];
  }

  private getChemistryTopics(examType: ExamType): TopicMapping[] {
    // Implementation for Chemistry topics
    return [];
  }

  private getBiologyTopics(examType: ExamType): TopicMapping[] {
    // Implementation for Biology topics
    return [];
  }

  private getEconomicsTopics(examType: ExamType): TopicMapping[] {
    // Implementation for Economics topics
    return [];
  }

  private getGovernmentTopics(examType: ExamType): TopicMapping[] {
    // Implementation for Government topics
    return [];
  }

  // Public methods
  getSubjectMapping(subject: SubjectType): SubjectMapping {
    return this.subjectMappings[subject];
  }

  getExamMapping(subject: SubjectType, examType: ExamType) {
    return this.subjectMappings[subject]?.examMappings[examType];
  }

  getCrossExamSubjects(): SubjectType[] {
    return Object.keys(this.subjectMappings).filter(subject => {
      const mapping = this.subjectMappings[subject as SubjectType];
      return Object.keys(mapping.examMappings).length >= 2;
    }) as SubjectType[];
  }

  getCommonTopics(subject: SubjectType, examTypes: ExamType[]): string[] {
    const mapping = this.subjectMappings[subject];
    if (!mapping) return [];

    const topicSets = examTypes.map(examType => {
      const examMapping = mapping.examMappings[examType];
      return new Set(examMapping?.topics.map(t => t.topicName) || []);
    });

    if (topicSets.length === 0) return [];

    // Find intersection of all topic sets
    return Array.from(topicSets[0]).filter(topic =>
      topicSets.every(set => set.has(topic))
    );
  }

  getExamSpecificTopics(subject: SubjectType, examType: ExamType): string[] {
    const mapping = this.subjectMappings[subject];
    const examMapping = mapping?.examMappings[examType];
    return examMapping?.topics.map(t => t.topicName) || [];
  }

  validateSubjectForExam(subject: SubjectType, examType: ExamType): boolean {
    const mapping = this.subjectMappings[subject];
    return !!mapping?.examMappings[examType];
  }

  getSubjectRequirements(subject: SubjectType, examType: ExamType): string[] {
    const mapping = this.subjectMappings[subject];
    return mapping?.examMappings[examType]?.requirements || [];
  }

  // Content adaptation utilities
  canAdaptContent(
    sourceSubject: SubjectType,
    sourceExam: ExamType,
    targetExam: ExamType
  ): boolean {
    const mapping = this.subjectMappings[sourceSubject];
    return !!(mapping?.examMappings[sourceExam] && mapping?.examMappings[targetExam]);
  }

  getSuggestedAdaptations(
    subject: SubjectType,
    fromExam: ExamType,
    toExam: ExamType
  ): {
    formatChanges: string[];
    difficultyAdjustments: string[];
    contentModifications: string[];
  } {
    const fromMapping = this.getExamMapping(subject, fromExam);
    const toMapping = this.getExamMapping(subject, toExam);

    if (!fromMapping || !toMapping) {
      return { formatChanges: [], difficultyAdjustments: [], contentModifications: [] };
    }

    return {
      formatChanges: this.getFormatChanges(fromExam, toExam),
      difficultyAdjustments: this.getDifficultyAdjustments(fromExam, toExam),
      contentModifications: this.getContentModifications(subject, fromExam, toExam),
    };
  }

  private getFormatChanges(fromExam: ExamType, toExam: ExamType): string[] {
    const changes: string[] = [];

    if (fromExam === 'JAMB' && toExam !== 'JAMB') {
      changes.push('Add theory/essay components');
      changes.push('Include practical elements if applicable');
    }

    if (fromExam !== 'JAMB' && toExam === 'JAMB') {
      changes.push('Convert to multiple choice format');
      changes.push('Reduce answer options to 4');
    }

    return changes;
  }

  private getDifficultyAdjustments(fromExam: ExamType, toExam: ExamType): string[] {
    const adjustments: string[] = [];

    if (fromExam === 'JAMB' && toExam === 'WAEC') {
      adjustments.push('Increase depth of theoretical knowledge');
      adjustments.push('Add more application-based questions');
    }

    if (fromExam === 'WAEC' && toExam === 'NECO') {
      adjustments.push('Emphasize practical applications');
      adjustments.push('Include more real-world contexts');
    }

    return adjustments;
  }

  private getContentModifications(subject: SubjectType, fromExam: ExamType, toExam: ExamType): string[] {
    // Subject-specific content modifications based on exam board emphasis
    return [
      'Review syllabus alignment',
      'Adjust terminology and language style',
      'Update examples to match exam board preferences',
    ];
  }
}