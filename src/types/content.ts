import { ExamType, SubjectType } from './exam';

// Enhanced Question Types
export type QuestionFormat =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'essay'
  | 'theory'
  | 'practical'
  | 'comprehension'
  | 'calculation'
  | 'diagram_based';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export type ContentStatus =
  | 'draft'
  | 'pending_review'
  | 'expert_review'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'archived';

// Exam-Specific Question Standards
export interface ExamStandard {
  examType: ExamType;
  questionFormat: QuestionFormat;
  timeAllocation: number; // seconds per question
  markingScheme: {
    correct: number;
    incorrect: number;
    unanswered: number;
  };
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
    expert?: number;
  };
}

// Content Classification System
export interface ContentTag {
  id: string;
  category: 'topic' | 'skill' | 'concept' | 'difficulty' | 'year' | 'source';
  value: string;
  examType?: ExamType;
  subjectId?: string;
}

export interface QuestionMetadata {
  id: string;
  examTypes: ExamType[]; // Can be used across multiple exam types
  subject: SubjectType;
  topic: string;
  subtopic?: string;
  difficulty: DifficultyLevel;
  format: QuestionFormat;
  tags: ContentTag[];
  bloomsLevel: 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';
  estimatedTime: number; // seconds
  marks: number;
  year?: number;
  source?: string;
  lastUpdated: Date;
  version: number;
}

// Enhanced Question Interface
export interface ContentQuestion extends QuestionMetadata {
  questionText: string;
  options?: string[];
  correctAnswer: string | number | string[];
  explanation: string;
  hints?: string[];
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  diagrams?: string[];
  references?: string[];

  // Exam-specific adaptations
  adaptations: {
    [K in ExamType]?: {
      questionText?: string;
      options?: string[];
      format?: QuestionFormat;
      marks?: number;
      timeAllocation?: number;
    };
  };
}

// Subject Mapping System
export interface SubjectMapping {
  coreSubject: SubjectType;
  examMappings: {
    [K in ExamType]?: {
      subjectCode: string;
      subjectName: string;
      topics: TopicMapping[];
      requirements: string[];
      totalQuestions: number;
      timeAllocation: number;
    };
  };
}

export interface TopicMapping {
  id: string;
  topicName: string;
  examType: ExamType;
  weight: number; // percentage of exam
  difficultyDistribution: Record<DifficultyLevel, number>;
  questionFormats: QuestionFormat[];
  prerequisites?: string[];
  learningObjectives: string[];
}

// Bulk Import System
export interface ImportBatch {
  id: string;
  batchName: string;
  examType: ExamType;
  subject: SubjectType;
  totalQuestions: number;
  importedBy: string;
  importedAt: Date;
  status: 'processing' | 'validating' | 'completed' | 'failed';
  validationResults: ValidationResult[];
  questions: ContentQuestion[];
}

export interface ValidationResult {
  questionId: string;
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  score: number; // 0-100 quality score
}

export interface ValidationError {
  type: 'format' | 'content' | 'metadata' | 'standard_compliance';
  message: string;
  field?: string;
  severity: 'critical' | 'major' | 'minor';
}

export interface ValidationWarning {
  type: 'suggestion' | 'optimization' | 'best_practice';
  message: string;
  recommendation?: string;
}

// Expert Review System
export interface ReviewWorkflow {
  id: string;
  questionId: string;
  examType: ExamType;
  subject: SubjectType;
  reviewType: 'content' | 'technical' | 'pedagogical' | 'language' | 'final';
  assignedTo: string;
  assignedAt: Date;
  dueDate: Date;
  status: 'pending' | 'in_progress' | 'completed' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export interface ExpertReview {
  id: string;
  workflowId: string;
  reviewerId: string;
  reviewerType: 'subject_expert' | 'language_expert' | 'technical_expert' | 'exam_board_rep';
  examType: ExamType;

  // Review Criteria
  contentAccuracy: number; // 1-5 rating
  languageClarity: number;
  difficultyAppropriate: number;
  examStandardCompliance: number;
  pedagogicalSoundness: number;

  overallRating: number; // 1-5
  recommendation: 'approve' | 'approve_with_changes' | 'major_revision' | 'reject';

  comments: ReviewComment[];
  suggestedChanges: SuggestedChange[];
  reviewedAt: Date;
}

export interface ReviewComment {
  section: 'question' | 'options' | 'explanation' | 'metadata' | 'general';
  comment: string;
  type: 'error' | 'suggestion' | 'commendation';
  priority: number;
}

export interface SuggestedChange {
  field: string;
  currentValue: string;
  suggestedValue: string;
  reason: string;
  type: 'correction' | 'improvement' | 'standardization';
}

// Content Analytics
export interface ContentAnalytics {
  questionId: string;
  examType: ExamType;
  subject: SubjectType;

  // Performance Metrics
  totalAttempts: number;
  correctAttempts: number;
  averageTime: number;
  difficultyIndex: number; // 0-1 (actual difficulty based on performance)
  discriminationIndex: number; // How well it separates high/low performers

  // Quality Metrics
  reportCount: number;
  lastReported?: Date;
  expertRating: number;
  lastReviewed: Date;

  // Usage Statistics
  popularityScore: number;
  recentUsage: number;
  crossExamUsage: Record<ExamType, number>;

  // Improvement Suggestions
  suggestedDifficulty?: DifficultyLevel;
  suggestedTags?: string[];
  qualityFlags: QualityFlag[];
}

export interface QualityFlag {
  type: 'too_easy' | 'too_hard' | 'misleading' | 'outdated' | 'poor_explanation' | 'language_issue';
  severity: 'low' | 'medium' | 'high';
  reportCount: number;
  lastReported: Date;
  description: string;
}

// Cross-Exam Content Reuse
export interface ContentAdaptation {
  sourceQuestionId: string;
  sourceExamType: ExamType;
  targetExamType: ExamType;
  adaptationType: 'direct_copy' | 'format_change' | 'difficulty_adjust' | 'style_adapt';

  changes: {
    questionText?: string;
    options?: string[];
    format?: QuestionFormat;
    difficulty?: DifficultyLevel;
    marks?: number;
    explanation?: string;
  };

  adaptedBy: string;
  adaptedAt: Date;
  reviewStatus: ContentStatus;
  qualityScore: number;
}

// Question Templates
export interface QuestionTemplate {
  id: string;
  name: string;
  examType: ExamType;
  subject: SubjectType;
  format: QuestionFormat;

  template: {
    questionStructure: string;
    optionsPattern?: string;
    explanationFormat: string;
    markingGuideline: string;
  };

  variables: TemplateVariable[];
  examples: string[];
  guidelines: string[];
  createdBy: string;
  isOfficial: boolean;
}

export interface TemplateVariable {
  name: string;
  type: 'text' | 'number' | 'option_list' | 'image' | 'formula';
  required: boolean;
  validation?: string;
  defaultValue?: any;
  description: string;
}

// Content Repository
export interface ContentRepository {
  totalQuestions: number;
  questionsByExam: Record<ExamType, number>;
  questionsBySubject: Record<SubjectType, number>;
  questionsByDifficulty: Record<DifficultyLevel, number>;
  questionsByFormat: Record<QuestionFormat, number>;

  qualityMetrics: {
    averageExpertRating: number;
    reviewedQuestions: number;
    pendingReview: number;
    flaggedQuestions: number;
  };

  recentActivity: {
    questionsAdded: number;
    questionsUpdated: number;
    reviewsCompleted: number;
    period: string;
  };
}

export interface ContentSearch {
  examTypes?: ExamType[];
  subjects?: SubjectType[];
  topics?: string[];
  difficulty?: DifficultyLevel[];
  formats?: QuestionFormat[];
  tags?: string[];
  yearRange?: [number, number];
  qualityThreshold?: number;
  status?: ContentStatus[];
  lastUpdated?: Date;

  // Advanced Search
  bloomsLevel?: string[];
  hasImages?: boolean;
  hasPractical?: boolean;
  crossExamAvailable?: boolean;
  expertReviewed?: boolean;
}