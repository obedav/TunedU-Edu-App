// Comprehensive Database Schema Types for TunedU Multi-Exam Platform
// Supporting JAMB, WAEC, and NECO with cross-exam analytics

export type ExamType = 'JAMB' | 'WAEC' | 'NECO';
export type SubscriptionStatus = 'free' | 'premium' | 'trial' | 'expired';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type ExamFormat = 'multiple_choice' | 'true_false' | 'fill_blank' | 'essay' | 'practical';
export type SubscriptionPlan = 'basic' | 'standard' | 'premium' | 'unlimited';
export type QuizSessionStatus = 'active' | 'paused' | 'completed' | 'abandoned';

export interface SubjectType {
  id: string;
  name: string;
  code: string; // e.g., 'MATH', 'ENG', 'PHY'
  examTypes: ExamType[]; // Which exams include this subject
}

// Users Collection - Core user profiles
export interface UserDocument {
  id: string;
  email: string;
  name: string;
  phone_number?: string;
  profile_image?: string;

  // Subscription and access
  subscription_status: SubscriptionStatus;
  subscription_plan?: SubscriptionPlan;
  subscription_expires_at?: Date;

  // Nigerian-specific information
  state?: string;
  city?: string;
  school?: string;
  target_university?: string;

  // Exam preferences
  exam_preferences: {
    preferred_exams: ExamType[];
    target_scores: Record<ExamType, number>;
    study_schedule: {
      daily_questions: number;
      preferred_subjects: string[];
      study_hours_per_day: number;
    };
  };

  // Progress summary (aggregated data)
  progress_summary: {
    total_questions_attempted: number;
    total_correct_answers: number;
    overall_accuracy: number;
    study_streak: number;
    longest_streak: number;
    total_study_hours: number;
    exams_taken: Record<ExamType, number>;
    favorite_subjects: string[];
    weak_subjects: string[];
  };

  // App settings
  settings: {
    preferred_language: 'en' | 'ha' | 'ig' | 'yo';
    notifications_enabled: boolean;
    offline_sync_enabled: boolean;
    theme: 'light' | 'dark' | 'auto';
  };

  // Analytics and tracking
  analytics: {
    registration_source: string;
    device_type: string;
    first_exam_taken?: ExamType;
    conversion_date?: Date; // When they became premium
    last_active: Date;
    total_sessions: number;
  };

  // Timestamps
  created_at: Date;
  updated_at: Date;
}

// Exams Collection - Exam definitions and rules
export interface ExamDocument {
  id: string;
  name: string;
  type: ExamType;
  description: string;

  // Exam structure
  subjects: {
    subject_id: string;
    name: string;
    questions_count: number;
    time_allocation: number; // minutes
    is_required: boolean;
    weight: number; // for scoring
  }[];

  // Format and rules
  format_rules: {
    question_types: ExamFormat[];
    time_limit: number; // total minutes
    questions_per_subject: number;
    total_questions: number;
    negative_marking: boolean;
    negative_marks_per_wrong: number;
    randomize_questions: boolean;
    randomize_options: boolean;
  };

  // Scoring system
  scoring_system: {
    marks_per_correct: number;
    marks_per_wrong: number;
    marks_per_unattempted: number;
    maximum_score: number;
    passing_score: number;
    grade_boundaries: {
      grade: string;
      min_score: number;
      max_score: number;
    }[];
  };

  // Nigerian-specific configuration
  nigerian_config: {
    registration_fee: number; // NGN
    exam_bodies: string[]; // ['JAMB', 'WAEC', 'NECO']
    academic_year: string;
    exam_periods: {
      registration_start: Date;
      registration_end: Date;
      exam_start: Date;
      exam_end: Date;
      result_date: Date;
    };
    cut_off_scores: Record<string, number>; // university -> cutoff
  };

  // Status and metadata
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  created_by: string;
}

// Subjects Collection - Subject definitions
export interface SubjectDocument {
  id: string;
  exam_id: string;
  name: string;
  code: string; // Short code like 'MATH', 'ENG'
  description?: string;

  // Content structure
  topic_count: number;
  topics: {
    id: string;
    name: string;
    subtopics: string[];
    question_count: number;
    difficulty_distribution: Record<QuestionDifficulty, number>;
  }[];

  // Difficulty levels
  difficulty_levels: {
    easy: {
      percentage: number;
      description: string;
    };
    medium: {
      percentage: number;
      description: string;
    };
    hard: {
      percentage: number;
      description: string;
    };
  };

  // Nigerian curriculum mapping
  curriculum_alignment: {
    curriculum_code: string;
    syllabus_reference: string;
    learning_objectives: string[];
    competencies: string[];
  };

  // Analytics
  analytics: {
    total_questions: number;
    average_difficulty: number;
    popular_topics: string[];
    success_rate: number;
    average_time_per_question: number;
  };

  // Metadata
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

// Questions Collection - Individual questions
export interface QuestionDocument {
  id: string;
  exam_type: ExamType;
  subject_id: string;

  // Question content
  question_text: string;
  question_type: ExamFormat;
  options: string[]; // For multiple choice
  correct_answer: number | string; // Index for MC, text for others
  explanation: string;

  // Categorization
  difficulty: QuestionDifficulty;
  topic: string;
  subtopic?: string;
  year?: number; // Which year's exam
  question_number?: number; // Original question number

  // Nigerian curriculum
  curriculum_reference: {
    syllabus_code: string;
    learning_objective: string;
    competency_area: string;
  };

  // Multi-language support
  translations: {
    [key in 'ha' | 'ig' | 'yo']?: {
      question_text: string;
      options: string[];
      explanation: string;
    };
  };

  // Analytics and performance
  performance_analytics: {
    times_answered: number;
    times_correct: number;
    accuracy_rate: number;
    average_time_spent: number; // seconds
    difficulty_rating: number; // Based on user performance 1-5
    discrimination_index: number; // How well it differentiates abilities
  };

  // Content management
  content_metadata: {
    created_by: string;
    reviewed_by?: string;
    approved_by?: string;
    review_status: 'pending' | 'approved' | 'rejected';
    quality_score: number;
    feedback_count: number;
    error_reports: number;
  };

  // Status and timestamps
  is_active: boolean;
  is_premium: boolean; // Premium content
  created_at: Date;
  updated_at: Date;
  last_modified_by: string;
}

// UserProgress Collection - Detailed progress tracking
export interface UserProgressDocument {
  id: string; // Format: {user_id}_{exam_type}_{subject_id}
  user_id: string;
  exam_type: ExamType;
  subject_id: string;

  // Attempt statistics
  questions_attempted: number;
  questions_correct: number;
  questions_wrong: number;
  questions_skipped: number;

  // Performance metrics
  scores: {
    current_score: number;
    best_score: number;
    average_score: number;
    score_history: {
      date: Date;
      score: number;
      questions_attempted: number;
    }[];
  };

  // Time analytics
  time_analytics: {
    total_study_time: number; // minutes
    average_time_per_question: number; // seconds
    fastest_correct_time: number;
    study_sessions: number;
    last_study_session: Date;
  };

  // Learning insights
  weak_areas: {
    topic: string;
    accuracy_rate: number;
    questions_attempted: number;
    improvement_needed: number; // 1-5 scale
    last_practiced: Date;
  }[];

  strong_areas: {
    topic: string;
    accuracy_rate: number;
    consistency_score: number;
    mastery_level: number; // 1-5 scale
  }[];

  // Difficulty analysis
  difficulty_performance: Record<QuestionDifficulty, {
    attempted: number;
    correct: number;
    accuracy: number;
  }>;

  // Learning path
  learning_path: {
    current_level: 'beginner' | 'intermediate' | 'advanced';
    recommended_topics: string[];
    next_milestone: string;
    estimated_mastery_date: Date;
    confidence_score: number; // 0-100
  };

  // Activity tracking
  last_activity: Date;
  streak_count: number;
  study_pattern: {
    preferred_time: string; // 'morning', 'afternoon', 'evening'
    average_session_length: number;
    questions_per_session: number;
  };

  // Timestamps
  created_at: Date;
  updated_at: Date;
}

// QuizSessions Collection - Individual quiz/exam sessions
export interface QuizSessionDocument {
  id: string;
  user_id: string;
  exam_type: ExamType;
  subject_id?: string; // null for full exams

  // Session configuration
  session_type: 'practice' | 'mock_exam' | 'topic_test' | 'timed_practice';
  questions: {
    question_id: string;
    question_text: string;
    options: string[];
    correct_answer: number;
    topic: string;
    difficulty: QuestionDifficulty;
  }[];

  // User responses
  answers: {
    question_id: string;
    user_answer: number | string | null;
    is_correct: boolean;
    time_spent: number; // seconds
    confidence_level?: number; // 1-5
    flagged_for_review: boolean;
    answered_at: Date;
  }[];

  // Session results
  results: {
    total_questions: number;
    attempted_questions: number;
    correct_answers: number;
    wrong_answers: number;
    skipped_questions: number;
    score: number;
    percentage: number;
    grade?: string;
  };

  // Time tracking
  time_taken: number; // total seconds
  time_limit: number; // allocated seconds
  start_time: Date;
  end_time?: Date;
  pause_duration: number; // total pause time

  // Session analytics
  performance_analytics: {
    accuracy_by_difficulty: Record<QuestionDifficulty, number>;
    accuracy_by_topic: Record<string, number>;
    time_per_question: number;
    improvement_over_previous: number;
    rank_among_peers?: number;
  };

  // Status and metadata
  status: QuizSessionStatus;
  completed_at?: Date;
  device_info: {
    platform: string;
    app_version: string;
    connection_type: string;
  };

  // Timestamps
  created_at: Date;
  updated_at: Date;
}

// Subscriptions Collection - User subscription management
export interface SubscriptionDocument {
  user_id: string;

  // Plan details
  plan_type: SubscriptionPlan;
  plan_name: string;
  plan_description: string;

  // Exam access
  exam_access: {
    allowed_exams: ExamType[];
    question_limits: Record<ExamType, number>; // -1 for unlimited
    feature_access: {
      offline_questions: boolean;
      detailed_analytics: boolean;
      mock_exams: boolean;
      performance_insights: boolean;
      ad_free: boolean;
      priority_support: boolean;
    };
  };

  // Billing information
  billing: {
    amount: number; // NGN
    currency: 'NGN';
    billing_cycle: 'monthly' | 'quarterly' | 'yearly';
    payment_method: 'paystack' | 'flutterwave' | 'bank_transfer';
    transaction_id?: string;
    invoice_id?: string;
  };

  // Subscription lifecycle
  start_date: Date;
  end_date: Date;
  status: 'active' | 'cancelled' | 'expired' | 'paused' | 'trial';
  auto_renewal: boolean;
  cancellation_reason?: string;
  cancellation_date?: Date;

  // Usage tracking
  usage_stats: {
    questions_used: Record<ExamType, number>;
    exams_taken: number;
    last_activity: Date;
    daily_usage: {
      date: Date;
      questions_attempted: number;
      time_spent: number;
    }[];
  };

  // Timestamps
  created_at: Date;
  updated_at: Date;
  last_billing_date?: Date;
  next_billing_date?: Date;
}

// Additional Collections for Enhanced Features

// ExamResults Collection - Comprehensive exam results
export interface ExamResultDocument {
  id: string;
  user_id: string;
  session_id: string;
  exam_type: ExamType;

  // Overall results
  total_score: number;
  percentage: number;
  grade: string;
  pass_status: boolean;

  // Subject-wise breakdown
  subject_results: {
    subject_id: string;
    subject_name: string;
    questions_attempted: number;
    correct_answers: number;
    score: number;
    percentage: number;
    time_spent: number;
    difficulty_performance: Record<QuestionDifficulty, {
      attempted: number;
      correct: number;
    }>;
  }[];

  // Comparative analysis
  comparative_analysis: {
    percentile_rank: number;
    above_average_subjects: string[];
    below_average_subjects: string[];
    improvement_suggestions: string[];
  };

  // Timestamps
  exam_date: Date;
  created_at: Date;
}

// StudyPlans Collection - Personalized study recommendations
export interface StudyPlanDocument {
  id: string;
  user_id: string;
  exam_type: ExamType;

  // Plan details
  plan_name: string;
  target_score: number;
  target_exam_date: Date;
  duration_weeks: number;

  // Weekly breakdown
  weekly_schedule: {
    week_number: number;
    subjects: {
      subject_id: string;
      topics: string[];
      questions_target: number;
      time_allocation: number; // hours
    }[];
    milestone: string;
  }[];

  // Progress tracking
  progress: {
    completed_weeks: number;
    current_week: number;
    completion_percentage: number;
    ahead_behind_schedule: number; // days
  };

  // Adaptive adjustments
  adjustments: {
    difficulty_level: 'easier' | 'same' | 'harder';
    pace: 'slower' | 'same' | 'faster';
    focus_areas: string[];
    last_adjusted: Date;
  };

  // Status
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

// Leaderboards Collection - Competitive features
export interface LeaderboardDocument {
  id: string;
  exam_type: ExamType;
  leaderboard_type: 'weekly' | 'monthly' | 'all_time' | 'subject_based';

  // Rankings
  rankings: {
    rank: number;
    user_id: string;
    username: string;
    score: number;
    questions_attempted: number;
    accuracy: number;
    study_time: number;
    badge?: string;
  }[];

  // Metadata
  period_start: Date;
  period_end: Date;
  total_participants: number;
  last_updated: Date;
}

// Analytics Collections for Cross-Exam Insights

// ExamComparison Collection - Cross-exam analytics
export interface ExamComparisonDocument {
  id: string;
  user_id: string;

  // Performance across exams
  exam_performance: Record<ExamType, {
    average_score: number;
    best_score: number;
    attempts: number;
    time_spent: number;
    strong_subjects: string[];
    weak_subjects: string[];
  }>;

  // Cross-exam insights
  insights: {
    strongest_exam: ExamType;
    most_improved_exam: ExamType;
    recommended_focus: ExamType;
    transferable_skills: string[];
    unique_challenges: Record<ExamType, string[]>;
  };

  // Readiness assessment
  readiness: Record<ExamType, {
    readiness_score: number; // 0-100
    estimated_performance: number;
    confidence_level: 'low' | 'medium' | 'high';
    recommended_study_time: number; // weeks
  }>;

  last_updated: Date;
}