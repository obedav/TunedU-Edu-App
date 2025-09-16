import { ExamType, SubjectType } from '../../types/exam';
import { QuestionTemplate, QuestionFormat, TemplateVariable, ContentQuestion } from '../../types/content';

export class QuestionTemplateService {
  private static instance: QuestionTemplateService;

  public static getInstance(): QuestionTemplateService {
    if (!QuestionTemplateService.instance) {
      QuestionTemplateService.instance = new QuestionTemplateService();
    }
    return QuestionTemplateService.instance;
  }

  // JAMB CBT-Style Templates
  private readonly jambTemplates: QuestionTemplate[] = [
    {
      id: 'jamb_mc_basic',
      name: 'JAMB Multiple Choice - Basic',
      examType: 'JAMB',
      subject: 'Mathematics',
      format: 'multiple_choice',
      template: {
        questionStructure: '{{question_stem}}',
        optionsPattern: '(A) {{option_a}} (B) {{option_b}} (C) {{option_c}} (D) {{option_d}}',
        explanationFormat: 'Correct Answer: {{correct_option}}\n\nExplanation:\n{{step_by_step_solution}}',
        markingGuideline: '1 mark for correct answer, 0 for incorrect/unanswered',
      },
      variables: [
        {
          name: 'question_stem',
          type: 'text',
          required: true,
          description: 'Main question text without options',
        },
        {
          name: 'option_a',
          type: 'text',
          required: true,
          description: 'First option (A)',
        },
        {
          name: 'option_b',
          type: 'text',
          required: true,
          description: 'Second option (B)',
        },
        {
          name: 'option_c',
          type: 'text',
          required: true,
          description: 'Third option (C)',
        },
        {
          name: 'option_d',
          type: 'text',
          required: true,
          description: 'Fourth option (D)',
        },
        {
          name: 'correct_option',
          type: 'text',
          required: true,
          validation: '^[ABCD]$',
          description: 'Correct answer (A, B, C, or D)',
        },
        {
          name: 'step_by_step_solution',
          type: 'text',
          required: true,
          description: 'Detailed solution steps',
        },
      ],
      examples: [
        'If 2x + 3 = 11, find the value of x.\n(A) 2 (B) 4 (C) 6 (D) 8',
        'The capital of Nigeria is:\n(A) Lagos (B) Abuja (C) Kano (D) Ibadan',
      ],
      guidelines: [
        'Keep question stem concise and clear',
        'Ensure all options are plausible',
        'Make options similar in length and structure',
        'Avoid negative questions when possible',
        'Use active voice',
      ],
      createdBy: 'JAMB Board',
      isOfficial: true,
    },

    {
      id: 'jamb_comprehension',
      name: 'JAMB Comprehension Passage',
      examType: 'JAMB',
      subject: 'English Language',
      format: 'comprehension',
      template: {
        questionStructure: 'Read the passage below and answer the questions that follow.\n\n{{passage}}\n\n{{questions}}',
        optionsPattern: '(A) {{option_a}} (B) {{option_b}} (C) {{option_c}} (D) {{option_d}}',
        explanationFormat: 'The answer can be found in: {{passage_reference}}\n\nExplanation: {{explanation}}',
        markingGuideline: '1 mark per question, total {{total_marks}} marks',
      },
      variables: [
        {
          name: 'passage',
          type: 'text',
          required: true,
          description: 'Reading comprehension passage (150-250 words)',
        },
        {
          name: 'questions',
          type: 'text',
          required: true,
          description: 'Series of questions based on the passage',
        },
        {
          name: 'total_marks',
          type: 'number',
          required: true,
          defaultValue: 5,
          description: 'Total marks for comprehension section',
        },
      ],
      examples: [
        'Education is the foundation of any progressive society...',
      ],
      guidelines: [
        'Passage should be age-appropriate and culturally relevant',
        'Include variety of question types (literal, inferential, critical)',
        'Ensure questions test different reading skills',
        'Use Nigerian contexts where appropriate',
      ],
      createdBy: 'JAMB Board',
      isOfficial: true,
    },
  ];

  // WAEC Objective and Theory Templates
  private readonly waecTemplates: QuestionTemplate[] = [
    {
      id: 'waec_objective',
      name: 'WAEC Objective Question',
      examType: 'WAEC',
      subject: 'Mathematics',
      format: 'multiple_choice',
      template: {
        questionStructure: '{{question_number}}. {{question_text}}',
        optionsPattern: 'A. {{option_a}}\nB. {{option_b}}\nC. {{option_c}}\nD. {{option_d}}{{additional_options}}',
        explanationFormat: 'Answer: {{correct_answer}}\n\nSolution:\n{{detailed_solution}}\n\nNote: {{teaching_note}}',
        markingGuideline: '1 mark for correct answer',
      },
      variables: [
        {
          name: 'question_number',
          type: 'number',
          required: true,
          description: 'Question number in the paper',
        },
        {
          name: 'question_text',
          type: 'text',
          required: true,
          description: 'Main question statement',
        },
        {
          name: 'option_a',
          type: 'text',
          required: true,
          description: 'Option A',
        },
        {
          name: 'option_b',
          type: 'text',
          required: true,
          description: 'Option B',
        },
        {
          name: 'option_c',
          type: 'text',
          required: true,
          description: 'Option C',
        },
        {
          name: 'option_d',
          type: 'text',
          required: true,
          description: 'Option D',
        },
        {
          name: 'additional_options',
          type: 'text',
          required: false,
          description: 'Optional E option for some subjects',
        },
        {
          name: 'correct_answer',
          type: 'text',
          required: true,
          validation: '^[ABCDE]$',
          description: 'Correct answer letter',
        },
        {
          name: 'detailed_solution',
          type: 'text',
          required: true,
          description: 'Step-by-step solution',
        },
        {
          name: 'teaching_note',
          type: 'text',
          required: false,
          description: 'Additional teaching point or common mistake',
        },
      ],
      examples: [
        '1. Simplify 3x² - 2x + 5 when x = 2\nA. 9\nB. 11\nC. 13\nD. 15',
      ],
      guidelines: [
        'Number questions sequentially',
        'Provide comprehensive solutions for teachers',
        'Include common misconceptions in distractors',
        'Align with WAEC syllabus requirements',
      ],
      createdBy: 'WAEC',
      isOfficial: true,
    },

    {
      id: 'waec_theory',
      name: 'WAEC Theory Question',
      examType: 'WAEC',
      subject: 'Mathematics',
      format: 'theory',
      template: {
        questionStructure: '{{question_number}}. {{part_a}}\n{{part_b}}\n{{part_c}}',
        optionsPattern: '',
        explanationFormat: 'MARKING SCHEME:\n\n{{part_a_scheme}}\n\n{{part_b_scheme}}\n\n{{part_c_scheme}}\n\nTotal: {{total_marks}} marks',
        markingGuideline: 'Award marks according to detailed marking scheme',
      },
      variables: [
        {
          name: 'question_number',
          type: 'number',
          required: true,
          description: 'Question number (typically 1-13)',
        },
        {
          name: 'part_a',
          type: 'text',
          required: true,
          description: 'Part (a) of the question',
        },
        {
          name: 'part_b',
          type: 'text',
          required: true,
          description: 'Part (b) of the question',
        },
        {
          name: 'part_c',
          type: 'text',
          required: false,
          description: 'Part (c) of the question (if applicable)',
        },
        {
          name: 'part_a_scheme',
          type: 'text',
          required: true,
          description: 'Detailed marking scheme for part (a)',
        },
        {
          name: 'part_b_scheme',
          type: 'text',
          required: true,
          description: 'Detailed marking scheme for part (b)',
        },
        {
          name: 'part_c_scheme',
          type: 'text',
          required: false,
          description: 'Detailed marking scheme for part (c)',
        },
        {
          name: 'total_marks',
          type: 'number',
          required: true,
          defaultValue: 10,
          description: 'Total marks for the question',
        },
      ],
      examples: [
        '1. (a) Factorize completely: 2x² - 8x + 6\n(b) Solve the equation: 2x² - 8x + 6 = 0\n(c) Hence, find the minimum value of 2x² - 8x + 6',
      ],
      guidelines: [
        'Structure questions in logical progression',
        'Ensure parts build upon each other',
        'Provide detailed marking allocation',
        'Include alternative solution methods',
        'Award method marks appropriately',
      ],
      createdBy: 'WAEC',
      isOfficial: true,
    },
  ];

  // NECO Practical and Theory Templates
  private readonly necoTemplates: QuestionTemplate[] = [
    {
      id: 'neco_objective',
      name: 'NECO Objective Question',
      examType: 'NECO',
      subject: 'Biology',
      format: 'multiple_choice',
      template: {
        questionStructure: '{{question_number}}. {{question_text}}{{diagram}}',
        optionsPattern: 'A. {{option_a}}\nB. {{option_b}}\nC. {{option_c}}\nD. {{option_d}}',
        explanationFormat: 'Correct Answer: {{correct_answer}}\n\nExplanation:\n{{explanation}}\n\nRelevant Topic: {{topic_reference}}',
        markingGuideline: '1 mark per correct answer',
      },
      variables: [
        {
          name: 'question_number',
          type: 'number',
          required: true,
          description: 'Question number (1-60)',
        },
        {
          name: 'question_text',
          type: 'text',
          required: true,
          description: 'Question statement',
        },
        {
          name: 'diagram',
          type: 'text',
          required: false,
          description: 'Diagram reference or description',
        },
        {
          name: 'option_a',
          type: 'text',
          required: true,
          description: 'Option A',
        },
        {
          name: 'option_b',
          type: 'text',
          required: true,
          description: 'Option B',
        },
        {
          name: 'option_c',
          type: 'text',
          required: true,
          description: 'Option C',
        },
        {
          name: 'option_d',
          type: 'text',
          required: true,
          description: 'Option D',
        },
        {
          name: 'correct_answer',
          type: 'text',
          required: true,
          validation: '^[ABCD]$',
          description: 'Correct answer',
        },
        {
          name: 'explanation',
          type: 'text',
          required: true,
          description: 'Scientific explanation',
        },
        {
          name: 'topic_reference',
          type: 'text',
          required: true,
          description: 'NECO syllabus topic reference',
        },
      ],
      examples: [
        '1. The process by which green plants manufacture their food is called\nA. Respiration\nB. Photosynthesis\nC. Transpiration\nD. Excretion',
      ],
      guidelines: [
        'Emphasize practical applications',
        'Include Nigerian examples where relevant',
        'Ensure scientific accuracy',
        'Link to NECO syllabus topics',
        'Use clear, unambiguous language',
      ],
      createdBy: 'NECO',
      isOfficial: true,
    },

    {
      id: 'neco_practical',
      name: 'NECO Practical Question',
      examType: 'NECO',
      subject: 'Chemistry',
      format: 'practical',
      template: {
        questionStructure: 'PRACTICAL {{practical_number}}\n\n{{materials_provided}}\n\n{{procedure}}\n\n{{questions}}',
        optionsPattern: '',
        explanationFormat: 'EXPECTED RESPONSES:\n\n{{expected_observations}}\n\n{{expected_conclusions}}\n\nSAFETY NOTES:\n{{safety_precautions}}\n\nMARKS: {{total_marks}}',
        markingGuideline: 'Award marks for observations, accuracy, conclusions, and safety awareness',
      },
      variables: [
        {
          name: 'practical_number',
          type: 'number',
          required: true,
          description: 'Practical exercise number',
        },
        {
          name: 'materials_provided',
          type: 'text',
          required: true,
          description: 'List of apparatus and materials',
        },
        {
          name: 'procedure',
          type: 'text',
          required: true,
          description: 'Step-by-step procedure',
        },
        {
          name: 'questions',
          type: 'text',
          required: true,
          description: 'Questions based on the practical',
        },
        {
          name: 'expected_observations',
          type: 'text',
          required: true,
          description: 'Expected observations and results',
        },
        {
          name: 'expected_conclusions',
          type: 'text',
          required: true,
          description: 'Expected conclusions and inferences',
        },
        {
          name: 'safety_precautions',
          type: 'text',
          required: true,
          description: 'Important safety considerations',
        },
        {
          name: 'total_marks',
          type: 'number',
          required: true,
          defaultValue: 20,
          description: 'Total marks for practical',
        },
      ],
      examples: [
        'PRACTICAL 1\n\nMaterials: Test tubes, dropper, solutions A, B, and C\n\nProcedure: Add 2ml of solution A to test tube...',
      ],
      guidelines: [
        'Ensure all materials are commonly available',
        'Include clear safety instructions',
        'Test procedures before publication',
        'Provide detailed expected outcomes',
        'Consider environmental conditions',
      ],
      createdBy: 'NECO',
      isOfficial: true,
    },
  ];

  // Combined template repository
  private readonly allTemplates: QuestionTemplate[] = [
    ...this.jambTemplates,
    ...this.waecTemplates,
    ...this.necoTemplates,
  ];

  // Public methods
  getTemplatesByExam(examType: ExamType): QuestionTemplate[] {
    return this.allTemplates.filter(template => template.examType === examType);
  }

  getTemplatesBySubject(subject: SubjectType): QuestionTemplate[] {
    return this.allTemplates.filter(template => template.subject === subject);
  }

  getTemplatesByFormat(format: QuestionFormat): QuestionTemplate[] {
    return this.allTemplates.filter(template => template.format === format);
  }

  getTemplate(templateId: string): QuestionTemplate | undefined {
    return this.allTemplates.find(template => template.id === templateId);
  }

  getTemplatesForCombination(
    examType: ExamType,
    subject: SubjectType,
    format: QuestionFormat
  ): QuestionTemplate[] {
    return this.allTemplates.filter(template =>
      template.examType === examType &&
      template.subject === subject &&
      template.format === format
    );
  }

  // Template application
  applyTemplate(templateId: string, variables: Record<string, any>): ContentQuestion | null {
    const template = this.getTemplate(templateId);
    if (!template) return null;

    // Validate required variables
    const missingRequired = template.variables
      .filter(variable => variable.required && !variables[variable.name])
      .map(variable => variable.name);

    if (missingRequired.length > 0) {
      throw new Error(`Missing required variables: ${missingRequired.join(', ')}`);
    }

    // Validate variable formats
    for (const variable of template.variables) {
      const value = variables[variable.name];
      if (value && variable.validation) {
        const regex = new RegExp(variable.validation);
        if (!regex.test(value.toString())) {
          throw new Error(`Invalid format for ${variable.name}: ${value}`);
        }
      }
    }

    // Apply template substitutions
    let questionText = template.template.questionStructure;
    let explanation = template.template.explanationFormat;

    // Replace variables in templates
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      questionText = questionText.replace(new RegExp(placeholder, 'g'), value.toString());
      explanation = explanation.replace(new RegExp(placeholder, 'g'), value.toString());
    }

    // Generate options if it's a multiple choice question
    let options: string[] = [];
    if (template.format === 'multiple_choice') {
      options = [
        variables.option_a,
        variables.option_b,
        variables.option_c,
        variables.option_d,
      ].filter(option => option !== undefined);

      // Add option E if provided
      if (variables.option_e) {
        options.push(variables.option_e);
      }
    }

    // Determine correct answer
    let correctAnswer: string | number = '';
    if (template.format === 'multiple_choice') {
      const answerMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, E: 4 };
      correctAnswer = answerMap[variables.correct_answer] ?? 0;
    } else {
      correctAnswer = variables.correct_answer || variables.expected_answer || '';
    }

    // Create the content question
    const contentQuestion: ContentQuestion = {
      id: `generated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      examTypes: [template.examType],
      subject: template.subject,
      topic: variables.topic || 'General',
      subtopic: variables.subtopic,
      difficulty: variables.difficulty || 'medium',
      format: template.format,
      tags: variables.tags || [],
      bloomsLevel: variables.bloomsLevel || 'understand',
      estimatedTime: variables.estimatedTime || this.getDefaultTime(template.format),
      marks: variables.marks || variables.total_marks || 1,
      year: variables.year,
      source: `Template: ${template.id}`,
      lastUpdated: new Date(),
      version: 1,

      questionText,
      options,
      correctAnswer,
      explanation,
      hints: variables.hints ? variables.hints.split('\n') : undefined,
      imageUrl: variables.imageUrl,
      audioUrl: variables.audioUrl,
      videoUrl: variables.videoUrl,
      diagrams: variables.diagrams ? variables.diagrams.split(',') : undefined,
      references: variables.references ? variables.references.split(',') : undefined,

      adaptations: {},
    };

    return contentQuestion;
  }

  private getDefaultTime(format: QuestionFormat): number {
    const defaultTimes: Record<QuestionFormat, number> = {
      multiple_choice: 90,
      true_false: 45,
      fill_blank: 120,
      essay: 1800,
      theory: 1200,
      practical: 2400,
      comprehension: 300,
      calculation: 180,
      diagram_based: 150,
    };
    return defaultTimes[format] || 120;
  }

  // Template validation
  validateTemplate(template: QuestionTemplate): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required fields
    if (!template.id) errors.push('Template ID is required');
    if (!template.name) errors.push('Template name is required');
    if (!template.examType) errors.push('Exam type is required');
    if (!template.subject) errors.push('Subject is required');
    if (!template.format) errors.push('Format is required');

    // Validate template structure
    if (!template.template.questionStructure) {
      errors.push('Question structure template is required');
    }

    // Check for variable placeholders in templates
    const variableNames = template.variables.map(v => v.name);
    const templateText = template.template.questionStructure + template.template.explanationFormat;
    const placeholderPattern = /\{\{([^}]+)\}\}/g;
    const usedPlaceholders = [...templateText.matchAll(placeholderPattern)].map(match => match[1]);

    // Check for undefined placeholders
    const undefinedPlaceholders = usedPlaceholders.filter(placeholder =>
      !variableNames.includes(placeholder)
    );
    if (undefinedPlaceholders.length > 0) {
      errors.push(`Undefined placeholders: ${undefinedPlaceholders.join(', ')}`);
    }

    // Check for unused variables
    const unusedVariables = variableNames.filter(variable =>
      !usedPlaceholders.includes(variable)
    );
    if (unusedVariables.length > 0) {
      warnings.push(`Unused variables: ${unusedVariables.join(', ')}`);
    }

    // Format-specific validations
    if (template.format === 'multiple_choice') {
      const requiredOptions = ['option_a', 'option_b', 'option_c', 'option_d'];
      const missingOptions = requiredOptions.filter(option =>
        !variableNames.includes(option)
      );
      if (missingOptions.length > 0) {
        errors.push(`Multiple choice template missing options: ${missingOptions.join(', ')}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  // Template creation helpers
  createCustomTemplate(
    examType: ExamType,
    subject: SubjectType,
    format: QuestionFormat,
    templateData: Partial<QuestionTemplate>
  ): QuestionTemplate {
    const baseTemplate: QuestionTemplate = {
      id: `custom_${Date.now()}`,
      name: templateData.name || `Custom ${format} Template`,
      examType,
      subject,
      format,
      template: {
        questionStructure: '{{question_text}}',
        optionsPattern: '',
        explanationFormat: '{{explanation}}',
        markingGuideline: '{{marking_scheme}}',
      },
      variables: [
        {
          name: 'question_text',
          type: 'text',
          required: true,
          description: 'Main question text',
        },
        {
          name: 'explanation',
          type: 'text',
          required: true,
          description: 'Detailed explanation',
        },
        {
          name: 'marking_scheme',
          type: 'text',
          required: true,
          description: 'Marking guidelines',
        },
      ],
      examples: [],
      guidelines: [],
      createdBy: 'User',
      isOfficial: false,
      ...templateData,
    };

    return baseTemplate;
  }

  // Bulk template operations
  generateQuestionsFromTemplate(
    templateId: string,
    variableSets: Record<string, any>[]
  ): ContentQuestion[] {
    const questions: ContentQuestion[] = [];

    for (const variables of variableSets) {
      try {
        const question = this.applyTemplate(templateId, variables);
        if (question) {
          questions.push(question);
        }
      } catch (error) {
        console.error(`Error generating question with template ${templateId}:`, error);
      }
    }

    return questions;
  }

  getTemplateStatistics(): {
    totalTemplates: number;
    templatesByExam: Record<ExamType, number>;
    templatesByFormat: Record<QuestionFormat, number>;
    officialTemplates: number;
    customTemplates: number;
  } {
    const stats = {
      totalTemplates: this.allTemplates.length,
      templatesByExam: {} as Record<ExamType, number>,
      templatesByFormat: {} as Record<QuestionFormat, number>,
      officialTemplates: this.allTemplates.filter(t => t.isOfficial).length,
      customTemplates: this.allTemplates.filter(t => !t.isOfficial).length,
    };

    // Count by exam type
    for (const template of this.allTemplates) {
      stats.templatesByExam[template.examType] = (stats.templatesByExam[template.examType] || 0) + 1;
      stats.templatesByFormat[template.format] = (stats.templatesByFormat[template.format] || 0) + 1;
    }

    return stats;
  }
}