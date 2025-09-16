import {
  ReviewWorkflow,
  ExpertReview,
  ContentQuestion,
  ReviewComment,
  SuggestedChange,
  ExamType,
  SubjectType,
  ContentStatus
} from '../../types/content';

export interface ReviewAssignment {
  reviewerId: string;
  reviewerName: string;
  reviewerType: ExpertReview['reviewerType'];
  expertise: SubjectType[];
  examSpecialties: ExamType[];
  workload: number;
  rating: number;
}

export interface ReviewCriteria {
  contentAccuracy: {
    weight: number;
    description: string;
    checkpoints: string[];
  };
  languageClarity: {
    weight: number;
    description: string;
    checkpoints: string[];
  };
  difficultyAppropriate: {
    weight: number;
    description: string;
    checkpoints: string[];
  };
  examStandardCompliance: {
    weight: number;
    description: string;
    checkpoints: string[];
  };
  pedagogicalSoundness: {
    weight: number;
    description: string;
    checkpoints: string[];
  };
}

export class ExpertReviewService {
  private reviewers: Map<string, ReviewAssignment> = new Map();
  private workflows: Map<string, ReviewWorkflow> = new Map();
  private reviews: Map<string, ExpertReview> = new Map();

  constructor() {
    this.initializeReviewCriteria();
    this.loadDefaultReviewers();
  }

  /**
   * Initialize review workflow for a question
   */
  initiateReview(
    question: ContentQuestion,
    reviewType: ReviewWorkflow['reviewType'],
    priority: ReviewWorkflow['priority'] = 'medium'
  ): ReviewWorkflow {
    const workflow: ReviewWorkflow = {
      id: this.generateWorkflowId(),
      questionId: question.id,
      examType: question.examTypes[0], // Primary exam type
      subject: question.subject,
      reviewType,
      assignedTo: '', // Will be assigned automatically
      assignedAt: new Date(),
      dueDate: this.calculateDueDate(reviewType, priority),
      status: 'pending',
      priority
    };

    // Auto-assign reviewer
    const assignedReviewer = this.assignReviewer(workflow);
    if (assignedReviewer) {
      workflow.assignedTo = assignedReviewer.reviewerId;
    }

    this.workflows.set(workflow.id, workflow);
    return workflow;
  }

  /**
   * Assign reviewer based on expertise and workload
   */
  private assignReviewer(workflow: ReviewWorkflow): ReviewAssignment | null {
    const eligibleReviewers = Array.from(this.reviewers.values()).filter(reviewer => {
      // Check subject expertise
      const hasSubjectExpertise = reviewer.expertise.includes(workflow.subject);

      // Check exam specialty
      const hasExamSpecialty = reviewer.examSpecialties.includes(workflow.examType);

      // Check reviewer type appropriateness
      const isAppropriateType = this.isReviewerTypeAppropriate(
        reviewer.reviewerType,
        workflow.reviewType
      );

      // Check workload capacity
      const hasCapacity = reviewer.workload < this.getMaxWorkload(reviewer.reviewerType);

      return hasSubjectExpertise && hasExamSpecialty && isAppropriateType && hasCapacity;
    });

    if (eligibleReviewers.length === 0) {
      return null;
    }

    // Sort by rating and workload
    eligibleReviewers.sort((a, b) => {
      // Prefer higher rating, then lower workload
      if (a.rating !== b.rating) {
        return b.rating - a.rating;
      }
      return a.workload - b.workload;
    });

    const selectedReviewer = eligibleReviewers[0];
    selectedReviewer.workload++;

    return selectedReviewer;
  }

  /**
   * Submit expert review
   */
  submitReview(
    workflowId: string,
    reviewerId: string,
    reviewData: {
      contentAccuracy: number;
      languageClarity: number;
      difficultyAppropriate: number;
      examStandardCompliance: number;
      pedagogicalSoundness: number;
      comments: Omit<ReviewComment, 'priority'>[];
      suggestedChanges: SuggestedChange[];
      overallRecommendation: ExpertReview['recommendation'];
    }
  ): ExpertReview {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const reviewer = this.reviewers.get(reviewerId);
    if (!reviewer) {
      throw new Error('Reviewer not found');
    }

    // Calculate overall rating
    const criteria = this.getReviewCriteria(workflow.examType);
    const overallRating = this.calculateOverallRating(reviewData, criteria);

    // Add priority to comments
    const commentsWithPriority: ReviewComment[] = reviewData.comments.map((comment, index) => ({
      ...comment,
      priority: this.calculateCommentPriority(comment.type, index)
    }));

    const review: ExpertReview = {
      id: this.generateReviewId(),
      workflowId,
      reviewerId,
      reviewerType: reviewer.reviewerType,
      examType: workflow.examType,
      contentAccuracy: reviewData.contentAccuracy,
      languageClarity: reviewData.languageClarity,
      difficultyAppropriate: reviewData.difficultyAppropriate,
      examStandardCompliance: reviewData.examStandardCompliance,
      pedagogicalSoundness: reviewData.pedagogicalSoundness,
      overallRating,
      recommendation: reviewData.overallRecommendation,
      comments: commentsWithPriority,
      suggestedChanges: reviewData.suggestedChanges,
      reviewedAt: new Date()
    };

    this.reviews.set(review.id, review);

    // Update workflow status
    workflow.status = 'completed';
    this.workflows.set(workflowId, workflow);

    // Update reviewer workload
    reviewer.workload--;

    return review;
  }

  /**
   * Get review criteria for specific exam type
   */
  private getReviewCriteria(examType: ExamType): ReviewCriteria {
    const baseCriteria: ReviewCriteria = {
      contentAccuracy: {
        weight: 0.3,
        description: 'Factual correctness and subject matter accuracy',
        checkpoints: [
          'Information is factually correct',
          'No misconceptions or errors',
          'Sources are reliable and current',
          'Examples are appropriate and accurate'
        ]
      },
      languageClarity: {
        weight: 0.2,
        description: 'Language clarity and readability',
        checkpoints: [
          'Clear and concise language',
          'Appropriate vocabulary level',
          'No grammatical errors',
          'Easy to understand'
        ]
      },
      difficultyAppropriate: {
        weight: 0.2,
        description: 'Appropriate difficulty level for target audience',
        checkpoints: [
          'Matches intended difficulty level',
          'Appropriate for exam type',
          'Neither too easy nor too hard',
          'Progressive difficulty if part of series'
        ]
      },
      examStandardCompliance: {
        weight: 0.2,
        description: 'Compliance with exam board standards',
        checkpoints: [
          'Follows official syllabus',
          'Meets exam format requirements',
          'Appropriate marking scheme',
          'Time allocation is realistic'
        ]
      },
      pedagogicalSoundness: {
        weight: 0.1,
        description: 'Educational effectiveness and learning value',
        checkpoints: [
          'Promotes learning objectives',
          'Encourages critical thinking',
          'Provides valuable feedback',
          'Supports skill development'
        ]
      }
    };

    // Adjust weights based on exam type
    switch (examType) {
      case 'JAMB':
        baseCriteria.examStandardCompliance.weight = 0.35;
        baseCriteria.contentAccuracy.weight = 0.25;
        baseCriteria.languageClarity.weight = 0.25;
        baseCriteria.difficultyAppropriate.weight = 0.1;
        baseCriteria.pedagogicalSoundness.weight = 0.05;
        break;

      case 'WAEC':
        baseCriteria.contentAccuracy.weight = 0.35;
        baseCriteria.pedagogicalSoundness.weight = 0.2;
        baseCriteria.examStandardCompliance.weight = 0.2;
        baseCriteria.languageClarity.weight = 0.15;
        baseCriteria.difficultyAppropriate.weight = 0.1;
        break;

      case 'NECO':
        baseCriteria.contentAccuracy.weight = 0.3;
        baseCriteria.pedagogicalSoundness.weight = 0.25;
        baseCriteria.examStandardCompliance.weight = 0.2;
        baseCriteria.languageClarity.weight = 0.15;
        baseCriteria.difficultyAppropriate.weight = 0.1;
        break;
    }

    return baseCriteria;
  }

  /**
   * Calculate overall rating based on criteria weights
   */
  private calculateOverallRating(
    reviewData: {
      contentAccuracy: number;
      languageClarity: number;
      difficultyAppropriate: number;
      examStandardCompliance: number;
      pedagogicalSoundness: number;
    },
    criteria: ReviewCriteria
  ): number {
    const weightedScore =
      (reviewData.contentAccuracy * criteria.contentAccuracy.weight) +
      (reviewData.languageClarity * criteria.languageClarity.weight) +
      (reviewData.difficultyAppropriate * criteria.difficultyAppropriate.weight) +
      (reviewData.examStandardCompliance * criteria.examStandardCompliance.weight) +
      (reviewData.pedagogicalSoundness * criteria.pedagogicalSoundness.weight);

    return Math.round(weightedScore * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get pending reviews for a reviewer
   */
  getPendingReviews(reviewerId: string): ReviewWorkflow[] {
    return Array.from(this.workflows.values()).filter(
      workflow => workflow.assignedTo === reviewerId && workflow.status === 'pending'
    );
  }

  /**
   * Get review statistics for a reviewer
   */
  getReviewerStatistics(reviewerId: string): {
    totalReviews: number;
    averageRating: number;
    reviewsByExamType: Record<ExamType, number>;
    reviewsBySubject: Record<SubjectType, number>;
    averageReviewTime: number;
    completionRate: number;
  } {
    const reviewerWorkflows = Array.from(this.workflows.values()).filter(
      workflow => workflow.assignedTo === reviewerId
    );

    const reviewerReviews = Array.from(this.reviews.values()).filter(
      review => review.reviewerId === reviewerId
    );

    const reviewsByExamType: Record<ExamType, number> = {} as Record<ExamType, number>;
    const reviewsBySubject: Record<SubjectType, number> = {} as Record<SubjectType, number>;

    reviewerWorkflows.forEach(workflow => {
      reviewsByExamType[workflow.examType] = (reviewsByExamType[workflow.examType] || 0) + 1;
      reviewsBySubject[workflow.subject] = (reviewsBySubject[workflow.subject] || 0) + 1;
    });

    const averageRating = reviewerReviews.length > 0
      ? reviewerReviews.reduce((sum, review) => sum + review.overallRating, 0) / reviewerReviews.length
      : 0;

    const completedWorkflows = reviewerWorkflows.filter(w => w.status === 'completed');
    const averageReviewTime = completedWorkflows.length > 0
      ? completedWorkflows.reduce((sum, workflow) => {
          const review = reviewerReviews.find(r => r.workflowId === workflow.id);
          if (review) {
            return sum + (review.reviewedAt.getTime() - workflow.assignedAt.getTime());
          }
          return sum;
        }, 0) / completedWorkflows.length / (1000 * 60 * 60) // Convert to hours
      : 0;

    const completionRate = reviewerWorkflows.length > 0
      ? (completedWorkflows.length / reviewerWorkflows.length) * 100
      : 0;

    return {
      totalReviews: reviewerReviews.length,
      averageRating,
      reviewsByExamType,
      reviewsBySubject,
      averageReviewTime,
      completionRate
    };
  }

  /**
   * Get question review history
   */
  getQuestionReviewHistory(questionId: string): {
    workflows: ReviewWorkflow[];
    reviews: ExpertReview[];
    currentStatus: ContentStatus;
    reviewSummary: {
      totalReviews: number;
      averageRating: number;
      lastReviewDate: Date | null;
      pendingReviews: number;
    };
  } {
    const workflows = Array.from(this.workflows.values()).filter(
      workflow => workflow.questionId === questionId
    );

    const reviews = Array.from(this.reviews.values()).filter(review =>
      workflows.some(workflow => workflow.id === review.workflowId)
    );

    const pendingReviews = workflows.filter(w => w.status === 'pending').length;
    const completedReviews = reviews.filter(r =>
      workflows.find(w => w.id === r.workflowId)?.status === 'completed'
    );

    const averageRating = completedReviews.length > 0
      ? completedReviews.reduce((sum, review) => sum + review.overallRating, 0) / completedReviews.length
      : 0;

    const lastReviewDate = reviews.length > 0
      ? new Date(Math.max(...reviews.map(r => r.reviewedAt.getTime())))
      : null;

    // Determine current status based on reviews
    let currentStatus: ContentStatus = 'draft';
    if (pendingReviews > 0) {
      currentStatus = 'pending_review';
    } else if (completedReviews.length > 0) {
      const hasRejection = completedReviews.some(r => r.recommendation === 'reject');
      const hasMajorRevision = completedReviews.some(r => r.recommendation === 'major_revision');
      const hasApprovals = completedReviews.some(r => r.recommendation === 'approve');

      if (hasRejection) {
        currentStatus = 'rejected';
      } else if (hasMajorRevision) {
        currentStatus = 'expert_review';
      } else if (hasApprovals && averageRating >= 4.0) {
        currentStatus = 'approved';
      } else {
        currentStatus = 'expert_review';
      }
    }

    return {
      workflows,
      reviews,
      currentStatus,
      reviewSummary: {
        totalReviews: reviews.length,
        averageRating,
        lastReviewDate,
        pendingReviews
      }
    };
  }

  /**
   * Apply suggested changes to a question
   */
  applySuggestedChanges(
    questionId: string,
    selectedChanges: string[], // Review IDs with changes to apply
    appliedBy: string
  ): {
    success: boolean;
    appliedChanges: SuggestedChange[];
    rejectedChanges: SuggestedChange[];
    errors: string[];
  } {
    const questionHistory = this.getQuestionReviewHistory(questionId);
    const errors: string[] = [];
    const appliedChanges: SuggestedChange[] = [];
    const rejectedChanges: SuggestedChange[] = [];

    selectedChanges.forEach(reviewId => {
      const review = questionHistory.reviews.find(r => r.id === reviewId);
      if (!review) {
        errors.push(`Review ${reviewId} not found`);
        return;
      }

      review.suggestedChanges.forEach(change => {
        try {
          // In a real implementation, this would update the actual question
          // For now, we'll just track which changes would be applied
          appliedChanges.push({
            ...change,
            // Add metadata about who applied the change
            reason: `${change.reason} (Applied by: ${appliedBy})`
          });
        } catch (error) {
          rejectedChanges.push(change);
          errors.push(`Failed to apply change: ${change.field} - ${error}`);
        }
      });
    });

    return {
      success: errors.length === 0,
      appliedChanges,
      rejectedChanges,
      errors
    };
  }

  /**
   * Generate review assignment report
   */
  generateReviewReport(examType?: ExamType, subject?: SubjectType): {
    totalWorkflows: number;
    pendingReviews: number;
    completedReviews: number;
    averageReviewTime: number;
    reviewerWorkload: { reviewerId: string; name: string; currentWorkload: number; capacity: number }[];
    qualityMetrics: {
      averageRating: number;
      approvalRate: number;
      rejectionRate: number;
    };
  } {
    let workflows = Array.from(this.workflows.values());
    let reviews = Array.from(this.reviews.values());

    // Filter by exam type and subject if specified
    if (examType) {
      workflows = workflows.filter(w => w.examType === examType);
      reviews = reviews.filter(r => r.examType === examType);
    }

    if (subject) {
      workflows = workflows.filter(w => w.subject === subject);
      // Reviews don't have subject, so we filter by workflows
      const workflowIds = new Set(workflows.map(w => w.id));
      reviews = reviews.filter(r => workflowIds.has(r.workflowId));
    }

    const pendingReviews = workflows.filter(w => w.status === 'pending').length;
    const completedReviews = workflows.filter(w => w.status === 'completed').length;

    // Calculate average review time
    const completedWorkflows = workflows.filter(w => w.status === 'completed');
    const averageReviewTime = completedWorkflows.length > 0
      ? completedWorkflows.reduce((sum, workflow) => {
          const review = reviews.find(r => r.workflowId === workflow.id);
          if (review) {
            return sum + (review.reviewedAt.getTime() - workflow.assignedAt.getTime());
          }
          return sum;
        }, 0) / completedWorkflows.length / (1000 * 60 * 60) // Convert to hours
      : 0;

    // Reviewer workload report
    const reviewerWorkload = Array.from(this.reviewers.values()).map(reviewer => ({
      reviewerId: reviewer.reviewerId,
      name: reviewer.reviewerName,
      currentWorkload: reviewer.workload,
      capacity: this.getMaxWorkload(reviewer.reviewerType)
    }));

    // Quality metrics
    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.overallRating, 0) / reviews.length
      : 0;

    const approvals = reviews.filter(r => r.recommendation === 'approve').length;
    const rejections = reviews.filter(r => r.recommendation === 'reject').length;

    const approvalRate = reviews.length > 0 ? (approvals / reviews.length) * 100 : 0;
    const rejectionRate = reviews.length > 0 ? (rejections / reviews.length) * 100 : 0;

    return {
      totalWorkflows: workflows.length,
      pendingReviews,
      completedReviews,
      averageReviewTime,
      reviewerWorkload,
      qualityMetrics: {
        averageRating,
        approvalRate,
        rejectionRate
      }
    };
  }

  // Helper methods
  private calculateDueDate(reviewType: ReviewWorkflow['reviewType'], priority: ReviewWorkflow['priority']): Date {
    const now = new Date();
    let daysToAdd = 7; // Default 1 week

    switch (reviewType) {
      case 'content':
        daysToAdd = 5;
        break;
      case 'technical':
        daysToAdd = 3;
        break;
      case 'pedagogical':
        daysToAdd = 7;
        break;
      case 'language':
        daysToAdd = 2;
        break;
      case 'final':
        daysToAdd = 1;
        break;
    }

    // Adjust based on priority
    switch (priority) {
      case 'urgent':
        daysToAdd = Math.max(1, Math.floor(daysToAdd / 2));
        break;
      case 'high':
        daysToAdd = Math.max(1, Math.floor(daysToAdd * 0.7));
        break;
      case 'low':
        daysToAdd = daysToAdd * 2;
        break;
    }

    return new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
  }

  private isReviewerTypeAppropriate(
    reviewerType: ExpertReview['reviewerType'],
    reviewType: ReviewWorkflow['reviewType']
  ): boolean {
    const appropriateTypes: Record<ReviewWorkflow['reviewType'], ExpertReview['reviewerType'][]> = {
      content: ['subject_expert', 'exam_board_rep'],
      technical: ['technical_expert', 'subject_expert'],
      pedagogical: ['subject_expert', 'technical_expert'],
      language: ['language_expert', 'technical_expert'],
      final: ['exam_board_rep', 'subject_expert']
    };

    return appropriateTypes[reviewType].includes(reviewerType);
  }

  private getMaxWorkload(reviewerType: ExpertReview['reviewerType']): number {
    const workloadLimits: Record<ExpertReview['reviewerType'], number> = {
      subject_expert: 20,
      language_expert: 30,
      technical_expert: 25,
      exam_board_rep: 15
    };

    return workloadLimits[reviewerType];
  }

  private calculateCommentPriority(type: ReviewComment['type'], index: number): number {
    const basePriority: Record<ReviewComment['type'], number> = {
      error: 10,
      suggestion: 5,
      commendation: 1
    };

    return basePriority[type] + (10 - Math.min(index, 9)); // Higher priority for earlier comments
  }

  private generateWorkflowId(): string {
    return `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateReviewId(): string {
    return `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeReviewCriteria(): void {
    // Review criteria are now defined in getReviewCriteria method
  }

  private loadDefaultReviewers(): void {
    // Add some default reviewers for testing
    const defaultReviewers: ReviewAssignment[] = [
      {
        reviewerId: 'reviewer_1',
        reviewerName: 'Dr. Sarah Johnson',
        reviewerType: 'subject_expert',
        expertise: ['Mathematics', 'Physics'],
        examSpecialties: ['JAMB', 'WAEC', 'NECO'],
        workload: 0,
        rating: 4.8
      },
      {
        reviewerId: 'reviewer_2',
        reviewerName: 'Prof. Michael Chen',
        reviewerType: 'language_expert',
        expertise: ['English Language'],
        examSpecialties: ['JAMB', 'WAEC', 'NECO'],
        workload: 0,
        rating: 4.6
      },
      {
        reviewerId: 'reviewer_3',
        reviewerName: 'Dr. Amina Hassan',
        reviewerType: 'exam_board_rep',
        expertise: ['Chemistry', 'Biology'],
        examSpecialties: ['WAEC', 'NECO'],
        workload: 0,
        rating: 4.9
      }
    ];

    defaultReviewers.forEach(reviewer => {
      this.reviewers.set(reviewer.reviewerId, reviewer);
    });
  }

  /**
   * Add a new reviewer to the system
   */
  addReviewer(reviewer: Omit<ReviewAssignment, 'workload'>): string {
    const reviewerWithWorkload: ReviewAssignment = {
      ...reviewer,
      workload: 0
    };

    this.reviewers.set(reviewer.reviewerId, reviewerWithWorkload);
    return reviewer.reviewerId;
  }

  /**
   * Update reviewer information
   */
  updateReviewer(reviewerId: string, updates: Partial<ReviewAssignment>): boolean {
    const reviewer = this.reviewers.get(reviewerId);
    if (!reviewer) {
      return false;
    }

    const updatedReviewer = { ...reviewer, ...updates };
    this.reviewers.set(reviewerId, updatedReviewer);
    return true;
  }

  /**
   * Remove a reviewer from the system
   */
  removeReviewer(reviewerId: string): boolean {
    return this.reviewers.delete(reviewerId);
  }
}