import {
  ImportBatch,
  ContentQuestion,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ExamType,
  SubjectType,
  QuestionFormat,
  DifficultyLevel,
  ContentStatus
} from '../../types/content';
import { ExamStandardsService } from './ExamStandardsService';
import { SubjectMappingService } from './SubjectMappingService';
import { QuestionTemplateService } from './QuestionTemplateService';

export interface ImportData {
  questions: Partial<ContentQuestion>[];
  examType: ExamType;
  subject: SubjectType;
  batchName: string;
  importedBy: string;
}

export interface ImportValidationConfig {
  strictMode: boolean;
  requireExplanations: boolean;
  validateImages: boolean;
  checkDuplicates: boolean;
  enforceStandards: boolean;
}

export class BulkImportService {
  private examStandardsService = new ExamStandardsService();
  private subjectMappingService = new SubjectMappingService();
  private questionTemplateService = new QuestionTemplateService();

  /**
   * Import and validate a batch of questions
   */
  async importQuestions(
    importData: ImportData,
    config: ImportValidationConfig = this.getDefaultConfig()
  ): Promise<ImportBatch> {
    const batch: ImportBatch = {
      id: this.generateBatchId(),
      batchName: importData.batchName,
      examType: importData.examType,
      subject: importData.subject,
      totalQuestions: importData.questions.length,
      importedBy: importData.importedBy,
      importedAt: new Date(),
      status: 'processing',
      validationResults: [],
      questions: []
    };

    try {
      // Step 1: Basic validation
      batch.status = 'validating';
      const validationResults = await this.validateQuestions(
        importData.questions,
        importData.examType,
        importData.subject,
        config
      );

      batch.validationResults = validationResults;

      // Step 2: Process valid questions
      const validQuestions = await this.processValidQuestions(
        importData.questions,
        validationResults,
        importData.examType,
        importData.subject
      );

      batch.questions = validQuestions;

      // Step 3: Determine final status
      const hasErrors = validationResults.some(result =>
        result.errors.some(error => error.severity === 'critical')
      );

      batch.status = hasErrors ? 'failed' : 'completed';

      return batch;

    } catch (error) {
      console.error('Import failed:', error);
      batch.status = 'failed';
      return batch;
    }
  }

  /**
   * Validate individual questions
   */
  private async validateQuestions(
    questions: Partial<ContentQuestion>[],
    examType: ExamType,
    subject: SubjectType,
    config: ImportValidationConfig
  ): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];

    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      const questionId = question.id || `temp_${i}`;

      const result: ValidationResult = {
        questionId,
        isValid: true,
        errors: [],
        warnings: [],
        score: 100
      };

      // Required field validation
      this.validateRequiredFields(question, result);

      // Exam-specific validation
      this.validateExamCompliance(question, examType, result);

      // Subject validation
      this.validateSubjectMapping(question, subject, result);

      // Format validation
      this.validateQuestionFormat(question, examType, result);

      // Content quality validation
      this.validateContentQuality(question, result, config);

      // Duplicate detection
      if (config.checkDuplicates) {
        await this.validateDuplicates(question, questions, i, result);
      }

      // Calculate final score
      result.score = this.calculateQualityScore(result);
      result.isValid = result.errors.length === 0 ||
        !result.errors.some(error => error.severity === 'critical');

      results.push(result);
    }

    return results;
  }

  /**
   * Validate required fields
   */
  private validateRequiredFields(question: Partial<ContentQuestion>, result: ValidationResult): void {
    const requiredFields = [
      'questionText',
      'subject',
      'topic',
      'difficulty',
      'format',
      'correctAnswer',
      'explanation'
    ];

    requiredFields.forEach(field => {
      if (!question[field as keyof ContentQuestion]) {
        result.errors.push({
          type: 'format',
          message: `Missing required field: ${field}`,
          field,
          severity: 'critical'
        });
      }
    });

    // Validate question text length
    if (question.questionText && question.questionText.length < 10) {
      result.errors.push({
        type: 'content',
        message: 'Question text too short (minimum 10 characters)',
        field: 'questionText',
        severity: 'major'
      });
    }

    if (question.questionText && question.questionText.length > 500) {
      result.warnings.push({
        type: 'optimization',
        message: 'Question text is very long (over 500 characters)',
        recommendation: 'Consider breaking into multiple questions'
      });
    }
  }

  /**
   * Validate exam compliance
   */
  private validateExamCompliance(
    question: Partial<ContentQuestion>,
    examType: ExamType,
    result: ValidationResult
  ): void {
    const standards = this.examStandardsService.getStandards(examType, question.format!);

    if (!standards) {
      result.errors.push({
        type: 'standard_compliance',
        message: `Format ${question.format} not supported for ${examType}`,
        field: 'format',
        severity: 'critical'
      });
      return;
    }

    // Validate time allocation
    if (question.estimatedTime && question.estimatedTime > standards.timeAllocation * 1.5) {
      result.warnings.push({
        type: 'suggestion',
        message: `Estimated time (${question.estimatedTime}s) exceeds ${examType} standard (${standards.timeAllocation}s)`,
        recommendation: `Adjust to ${standards.timeAllocation}s or less`
      });
    }

    // Validate marking scheme
    if (question.marks) {
      const expectedMarks = this.getExpectedMarks(examType, question.format!);
      if (question.marks !== expectedMarks) {
        result.warnings.push({
          type: 'suggestion',
          message: `Mark allocation (${question.marks}) differs from ${examType} standard (${expectedMarks})`,
          recommendation: `Consider using ${expectedMarks} marks`
        });
      }
    }

    // Validate difficulty distribution
    if (question.difficulty) {
      this.validateDifficultyDistribution(question.difficulty, examType, result);
    }
  }

  /**
   * Validate subject mapping
   */
  private validateSubjectMapping(
    question: Partial<ContentQuestion>,
    subject: SubjectType,
    result: ValidationResult
  ): void {
    if (question.subject !== subject) {
      result.errors.push({
        type: 'metadata',
        message: `Question subject (${question.subject}) doesn't match batch subject (${subject})`,
        field: 'subject',
        severity: 'major'
      });
    }

    const subjectMapping = this.subjectMappingService.getMapping(subject);
    if (!subjectMapping) {
      result.errors.push({
        type: 'metadata',
        message: `Subject ${subject} not found in mapping`,
        field: 'subject',
        severity: 'critical'
      });
    }

    // Validate topic
    if (question.topic && subjectMapping) {
      const validTopics = subjectMapping.examMappings[question.examTypes?.[0] || 'JAMB']?.topics.map(t => t.topicName) || [];
      if (!validTopics.includes(question.topic)) {
        result.warnings.push({
          type: 'suggestion',
          message: `Topic "${question.topic}" not in standard curriculum`,
          recommendation: `Consider using one of: ${validTopics.slice(0, 3).join(', ')}`
        });
      }
    }
  }

  /**
   * Validate question format
   */
  private validateQuestionFormat(
    question: Partial<ContentQuestion>,
    examType: ExamType,
    result: ValidationResult
  ): void {
    if (!question.format) return;

    switch (question.format) {
      case 'multiple_choice':
        this.validateMultipleChoice(question, examType, result);
        break;
      case 'true_false':
        this.validateTrueFalse(question, result);
        break;
      case 'fill_blank':
        this.validateFillBlank(question, result);
        break;
      case 'essay':
        this.validateEssay(question, result);
        break;
      case 'theory':
        this.validateTheory(question, result);
        break;
      case 'practical':
        this.validatePractical(question, result);
        break;
    }
  }

  /**
   * Validate multiple choice questions
   */
  private validateMultipleChoice(
    question: Partial<ContentQuestion>,
    examType: ExamType,
    result: ValidationResult
  ): void {
    if (!question.options || question.options.length === 0) {
      result.errors.push({
        type: 'format',
        message: 'Multiple choice questions must have options',
        field: 'options',
        severity: 'critical'
      });
      return;
    }

    // Check option count based on exam type
    const expectedCount = examType === 'JAMB' ? 4 : 5;
    if (question.options.length !== expectedCount) {
      result.errors.push({
        type: 'standard_compliance',
        message: `${examType} requires ${expectedCount} options, found ${question.options.length}`,
        field: 'options',
        severity: 'major'
      });
    }

    // Validate correct answer
    if (!question.options.includes(String(question.correctAnswer))) {
      result.errors.push({
        type: 'content',
        message: 'Correct answer not found in options',
        field: 'correctAnswer',
        severity: 'critical'
      });
    }

    // Check for duplicate options
    const uniqueOptions = new Set(question.options);
    if (uniqueOptions.size !== question.options.length) {
      result.errors.push({
        type: 'content',
        message: 'Duplicate options found',
        field: 'options',
        severity: 'major'
      });
    }

    // Validate option length
    question.options.forEach((option, index) => {
      if (option.length < 2) {
        result.warnings.push({
          type: 'best_practice',
          message: `Option ${index + 1} is very short`,
          recommendation: 'Consider providing more descriptive options'
        });
      }
      if (option.length > 100) {
        result.warnings.push({
          type: 'optimization',
          message: `Option ${index + 1} is very long`,
          recommendation: 'Consider shortening for better readability'
        });
      }
    });
  }

  /**
   * Validate true/false questions
   */
  private validateTrueFalse(question: Partial<ContentQuestion>, result: ValidationResult): void {
    if (!question.options || question.options.length !== 2) {
      result.errors.push({
        type: 'format',
        message: 'True/False questions must have exactly 2 options',
        field: 'options',
        severity: 'critical'
      });
    }

    const validAnswers = ['true', 'false', 'True', 'False'];
    if (!validAnswers.includes(String(question.correctAnswer))) {
      result.errors.push({
        type: 'content',
        message: 'True/False answer must be "True" or "False"',
        field: 'correctAnswer',
        severity: 'critical'
      });
    }
  }

  /**
   * Validate fill in the blank questions
   */
  private validateFillBlank(question: Partial<ContentQuestion>, result: ValidationResult): void {
    if (!question.questionText?.includes('_')) {
      result.warnings.push({
        type: 'suggestion',
        message: 'Fill in the blank questions should contain blanks (underscores)',
        recommendation: 'Add blanks using underscores: ________'
      });
    }

    if (question.options) {
      result.warnings.push({
        type: 'optimization',
        message: 'Fill in the blank questions typically do not need options',
        recommendation: 'Consider removing options for cleaner format'
      });
    }
  }

  /**
   * Validate essay questions
   */
  private validateEssay(question: Partial<ContentQuestion>, result: ValidationResult): void {
    if (question.options) {
      result.warnings.push({
        type: 'optimization',
        message: 'Essay questions should not have multiple choice options',
        recommendation: 'Remove options for essay format'
      });
    }

    if (question.marks && question.marks < 5) {
      result.warnings.push({
        type: 'suggestion',
        message: 'Essay questions typically carry more than 5 marks',
        recommendation: 'Consider increasing mark allocation'
      });
    }
  }

  /**
   * Validate theory questions
   */
  private validateTheory(question: Partial<ContentQuestion>, result: ValidationResult): void {
    if (question.questionText && !question.questionText.toLowerCase().includes('explain')) {
      result.warnings.push({
        type: 'suggestion',
        message: 'Theory questions often start with "Explain", "Describe", or "Discuss"',
        recommendation: 'Consider rewording to match theory format'
      });
    }
  }

  /**
   * Validate practical questions
   */
  private validatePractical(question: Partial<ContentQuestion>, result: ValidationResult): void {
    const practicalKeywords = ['calculate', 'solve', 'find', 'determine', 'compute'];
    const hasKeyword = practicalKeywords.some(keyword =>
      question.questionText?.toLowerCase().includes(keyword)
    );

    if (!hasKeyword) {
      result.warnings.push({
        type: 'suggestion',
        message: 'Practical questions should include action words like "calculate", "solve", "find"',
        recommendation: 'Rework question to include practical instructions'
      });
    }
  }

  /**
   * Validate content quality
   */
  private validateContentQuality(
    question: Partial<ContentQuestion>,
    result: ValidationResult,
    config: ImportValidationConfig
  ): void {
    // Grammar and spelling check (basic)
    if (question.questionText) {
      this.validateLanguageQuality(question.questionText, 'questionText', result);
    }

    if (question.explanation) {
      this.validateLanguageQuality(question.explanation, 'explanation', result);

      if (config.requireExplanations && question.explanation.length < 20) {
        result.errors.push({
          type: 'content',
          message: 'Explanation too short (minimum 20 characters required)',
          field: 'explanation',
          severity: 'major'
        });
      }
    }

    // Image validation
    if (config.validateImages && question.imageUrl) {
      this.validateImageUrl(question.imageUrl, result);
    }

    // Check for offensive content
    this.validateOffensiveContent(question, result);
  }

  /**
   * Validate language quality
   */
  private validateLanguageQuality(text: string, field: string, result: ValidationResult): void {
    // Basic grammar checks
    const issues: string[] = [];

    // Check for repeated words
    const words = text.toLowerCase().split(/\s+/);
    for (let i = 0; i < words.length - 1; i++) {
      if (words[i] === words[i + 1] && words[i].length > 2) {
        issues.push('repeated words');
        break;
      }
    }

    // Check for proper capitalization
    if (text[0] !== text[0].toUpperCase()) {
      issues.push('capitalization');
    }

    // Check for proper punctuation
    if (!text.trim().match(/[.!?]$/)) {
      issues.push('punctuation');
    }

    if (issues.length > 0) {
      result.warnings.push({
        type: 'best_practice',
        message: `Language issues in ${field}: ${issues.join(', ')}`,
        recommendation: 'Review and correct language issues'
      });
    }
  }

  /**
   * Validate image URL
   */
  private validateImageUrl(imageUrl: string, result: ValidationResult): void {
    try {
      new URL(imageUrl);

      if (!imageUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
        result.warnings.push({
          type: 'suggestion',
          message: 'Image URL should point to a valid image format',
          recommendation: 'Use .jpg, .png, .gif, or .webp formats'
        });
      }
    } catch {
      result.errors.push({
        type: 'format',
        message: 'Invalid image URL format',
        field: 'imageUrl',
        severity: 'minor'
      });
    }
  }

  /**
   * Validate for offensive content
   */
  private validateOffensiveContent(question: Partial<ContentQuestion>, result: ValidationResult): void {
    const offensiveTerms = ['inappropriate', 'offensive']; // Basic list
    const textToCheck = [
      question.questionText,
      question.explanation,
      ...(question.options || [])
    ].join(' ').toLowerCase();

    const hasOffensive = offensiveTerms.some(term => textToCheck.includes(term));

    if (hasOffensive) {
      result.errors.push({
        type: 'content',
        message: 'Potentially inappropriate content detected',
        severity: 'major'
      });
    }
  }

  /**
   * Validate for duplicates
   */
  private async validateDuplicates(
    question: Partial<ContentQuestion>,
    allQuestions: Partial<ContentQuestion>[],
    currentIndex: number,
    result: ValidationResult
  ): Promise<void> {
    if (!question.questionText) return;

    // Check for exact duplicates
    for (let i = 0; i < allQuestions.length; i++) {
      if (i === currentIndex) continue;

      const otherQuestion = allQuestions[i];
      if (otherQuestion.questionText === question.questionText) {
        result.errors.push({
          type: 'content',
          message: `Duplicate question found at position ${i + 1}`,
          field: 'questionText',
          severity: 'major'
        });
      }
    }

    // Check for similar questions (basic similarity)
    const similarity = this.calculateSimilarity(question, allQuestions, currentIndex);
    if (similarity > 0.8) {
      result.warnings.push({
        type: 'suggestion',
        message: 'Very similar question detected in batch',
        recommendation: 'Review for potential duplicates'
      });
    }
  }

  /**
   * Calculate similarity between questions
   */
  private calculateSimilarity(
    question: Partial<ContentQuestion>,
    allQuestions: Partial<ContentQuestion>[],
    currentIndex: number
  ): number {
    if (!question.questionText) return 0;

    let maxSimilarity = 0;
    const questionWords = new Set(question.questionText.toLowerCase().split(/\s+/));

    for (let i = 0; i < allQuestions.length; i++) {
      if (i === currentIndex) continue;

      const otherQuestion = allQuestions[i];
      if (!otherQuestion.questionText) continue;

      const otherWords = new Set(otherQuestion.questionText.toLowerCase().split(/\s+/));
      const intersection = new Set([...questionWords].filter(word => otherWords.has(word)));
      const union = new Set([...questionWords, ...otherWords]);

      const similarity = intersection.size / union.size;
      maxSimilarity = Math.max(maxSimilarity, similarity);
    }

    return maxSimilarity;
  }

  /**
   * Calculate quality score
   */
  private calculateQualityScore(result: ValidationResult): number {
    let score = 100;

    result.errors.forEach(error => {
      switch (error.severity) {
        case 'critical':
          score -= 30;
          break;
        case 'major':
          score -= 15;
          break;
        case 'minor':
          score -= 5;
          break;
      }
    });

    result.warnings.forEach(warning => {
      score -= 2;
    });

    return Math.max(score, 0);
  }

  /**
   * Process valid questions
   */
  private async processValidQuestions(
    rawQuestions: Partial<ContentQuestion>[],
    validationResults: ValidationResult[],
    examType: ExamType,
    subject: SubjectType
  ): Promise<ContentQuestion[]> {
    const processedQuestions: ContentQuestion[] = [];

    for (let i = 0; i < rawQuestions.length; i++) {
      const rawQuestion = rawQuestions[i];
      const validation = validationResults[i];

      // Skip questions with critical errors
      if (validation.errors.some(error => error.severity === 'critical')) {
        continue;
      }

      // Convert to full ContentQuestion
      const question = this.convertToContentQuestion(rawQuestion, examType, subject);
      if (question) {
        processedQuestions.push(question);
      }
    }

    return processedQuestions;
  }

  /**
   * Convert partial question to full ContentQuestion
   */
  private convertToContentQuestion(
    partial: Partial<ContentQuestion>,
    examType: ExamType,
    subject: SubjectType
  ): ContentQuestion | null {
    try {
      const question: ContentQuestion = {
        id: partial.id || this.generateQuestionId(),
        examTypes: partial.examTypes || [examType],
        subject: subject,
        topic: partial.topic || 'General',
        subtopic: partial.subtopic,
        difficulty: partial.difficulty || 'medium',
        format: partial.format || 'multiple_choice',
        tags: partial.tags || [],
        bloomsLevel: partial.bloomsLevel || 'understand',
        estimatedTime: partial.estimatedTime || this.getDefaultTime(examType, partial.format!),
        marks: partial.marks || this.getExpectedMarks(examType, partial.format!),
        year: partial.year,
        source: partial.source,
        lastUpdated: new Date(),
        version: 1,
        questionText: partial.questionText!,
        options: partial.options,
        correctAnswer: partial.correctAnswer!,
        explanation: partial.explanation!,
        hints: partial.hints,
        imageUrl: partial.imageUrl,
        audioUrl: partial.audioUrl,
        videoUrl: partial.videoUrl,
        diagrams: partial.diagrams,
        references: partial.references,
        adaptations: partial.adaptations || {}
      };

      return question;
    } catch (error) {
      console.error('Error converting question:', error);
      return null;
    }
  }

  /**
   * Helper methods
   */
  private getDefaultConfig(): ImportValidationConfig {
    return {
      strictMode: false,
      requireExplanations: true,
      validateImages: true,
      checkDuplicates: true,
      enforceStandards: true
    };
  }

  private generateBatchId(): string {
    return `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateQuestionId(): string {
    return `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getExpectedMarks(examType: ExamType, format: QuestionFormat): number {
    const markingSchemes: Record<ExamType, Record<QuestionFormat, number>> = {
      JAMB: {
        multiple_choice: 1, true_false: 1, fill_blank: 1, essay: 1,
        theory: 1, practical: 1, comprehension: 1, calculation: 1, diagram_based: 1
      },
      WAEC: {
        multiple_choice: 1, true_false: 1, fill_blank: 2, essay: 15,
        theory: 10, practical: 20, comprehension: 5, calculation: 5, diagram_based: 5
      },
      NECO: {
        multiple_choice: 1, true_false: 1, fill_blank: 2, essay: 15,
        theory: 10, practical: 20, comprehension: 5, calculation: 5, diagram_based: 5
      }
    };

    return markingSchemes[examType][format] || 1;
  }

  private getDefaultTime(examType: ExamType, format: QuestionFormat): number {
    const standards = this.examStandardsService.getStandards(examType, format);
    return standards?.timeAllocation || 60;
  }

  private validateDifficultyDistribution(
    difficulty: DifficultyLevel,
    examType: ExamType,
    result: ValidationResult
  ): void {
    // Get exam standards for difficulty distribution validation
    const standards = this.examStandardsService.getStandards(examType, 'multiple_choice');
    if (!standards) return;

    const distribution = standards.difficultyDistribution;

    // This is a simplified check - in a real system you'd track distribution across the entire batch
    if (difficulty === 'expert' && !distribution.expert) {
      result.warnings.push({
        type: 'suggestion',
        message: `${examType} does not typically include 'expert' level questions`,
        recommendation: 'Consider using "hard" difficulty instead'
      });
    }
  }

  /**
   * Get import statistics
   */
  getImportStatistics(batch: ImportBatch): {
    totalQuestions: number;
    validQuestions: number;
    invalidQuestions: number;
    averageQuality: number;
    errorsByType: Record<string, number>;
    warningsByType: Record<string, number>;
  } {
    const errorsByType: Record<string, number> = {};
    const warningsByType: Record<string, number> = {};
    let totalQuality = 0;

    batch.validationResults.forEach(result => {
      totalQuality += result.score;

      result.errors.forEach(error => {
        errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
      });

      result.warnings.forEach(warning => {
        warningsByType[warning.type] = (warningsByType[warning.type] || 0) + 1;
      });
    });

    const validQuestions = batch.validationResults.filter(r => r.isValid).length;
    const averageQuality = batch.validationResults.length > 0
      ? totalQuality / batch.validationResults.length
      : 0;

    return {
      totalQuestions: batch.totalQuestions,
      validQuestions,
      invalidQuestions: batch.totalQuestions - validQuestions,
      averageQuality,
      errorsByType,
      warningsByType
    };
  }

  /**
   * Export validation report
   */
  exportValidationReport(batch: ImportBatch): string {
    const stats = this.getImportStatistics(batch);

    let report = `Validation Report for Batch: ${batch.batchName}\n`;
    report += `Exam Type: ${batch.examType}, Subject: ${batch.subject}\n`;
    report += `Import Date: ${batch.importedAt.toLocaleDateString()}\n`;
    report += `Status: ${batch.status}\n\n`;

    report += `SUMMARY:\n`;
    report += `Total Questions: ${stats.totalQuestions}\n`;
    report += `Valid Questions: ${stats.validQuestions}\n`;
    report += `Invalid Questions: ${stats.invalidQuestions}\n`;
    report += `Average Quality Score: ${stats.averageQuality.toFixed(1)}/100\n\n`;

    if (Object.keys(stats.errorsByType).length > 0) {
      report += `ERRORS BY TYPE:\n`;
      Object.entries(stats.errorsByType).forEach(([type, count]) => {
        report += `- ${type}: ${count}\n`;
      });
      report += '\n';
    }

    if (Object.keys(stats.warningsByType).length > 0) {
      report += `WARNINGS BY TYPE:\n`;
      Object.entries(stats.warningsByType).forEach(([type, count]) => {
        report += `- ${type}: ${count}\n`;
      });
      report += '\n';
    }

    report += `DETAILED RESULTS:\n`;
    batch.validationResults.forEach((result, index) => {
      report += `Question ${index + 1} (${result.questionId}):\n`;
      report += `  Valid: ${result.isValid ? 'Yes' : 'No'}\n`;
      report += `  Quality Score: ${result.score}/100\n`;

      if (result.errors.length > 0) {
        report += `  Errors:\n`;
        result.errors.forEach(error => {
          report += `    - ${error.message} (${error.severity})\n`;
        });
      }

      if (result.warnings.length > 0) {
        report += `  Warnings:\n`;
        result.warnings.forEach(warning => {
          report += `    - ${warning.message}\n`;
        });
      }

      report += '\n';
    });

    return report;
  }
}