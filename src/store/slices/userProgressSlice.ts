import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ExamResult, ExamType, SubjectType } from '../../types/exam';

interface SubjectProgress {
  subject: SubjectType;
  totalAttempted: number;
  totalCorrect: number;
  averageScore: number;
  lastAttempted: Date | null;
  strongTopics: string[];
  weakTopics: string[];
}

interface ExamTypeProgress {
  examType: ExamType;
  totalAttempted: number;
  bestScore: number;
  averageScore: number;
  totalTimeSpent: number; // in minutes
  subjects: SubjectProgress[];
  recentResults: ExamResult[];
}

interface UserProgressState {
  examProgress: ExamTypeProgress[];
  overallStats: {
    totalExamsAttempted: number;
    totalTimeStudied: number; // in minutes
    currentStreak: number; // days
    longestStreak: number; // days
    lastStudyDate: Date | null;
    favoriteSubjects: SubjectType[];
    improvementAreas: SubjectType[];
  };
  achievements: {
    id: string;
    title: string;
    description: string;
    unlockedAt: Date;
    category: 'score' | 'streak' | 'subject' | 'time';
  }[];
  studyPlan: {
    dailyGoal: number; // questions per day
    weeklyGoal: number; // hours per week
    targetExam: ExamType | null;
    targetDate: Date | null;
    focusSubjects: SubjectType[];
  };
}

const initialState: UserProgressState = {
  examProgress: [],
  overallStats: {
    totalExamsAttempted: 0,
    totalTimeStudied: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastStudyDate: null,
    favoriteSubjects: [],
    improvementAreas: [],
  },
  achievements: [],
  studyPlan: {
    dailyGoal: 20,
    weeklyGoal: 10,
    targetExam: null,
    targetDate: null,
    focusSubjects: [],
  },
};

const userProgressSlice = createSlice({
  name: 'userProgress',
  initialState,
  reducers: {
    addExamResult: (state, action: PayloadAction<ExamResult>) => {
      const result = action.payload;

      // Find or create exam type progress
      let examTypeProgress = state.examProgress.find(ep => ep.examType === result.examType);
      if (!examTypeProgress) {
        examTypeProgress = {
          examType: result.examType,
          totalAttempted: 0,
          bestScore: 0,
          averageScore: 0,
          totalTimeSpent: 0,
          subjects: [],
          recentResults: [],
        };
        state.examProgress.push(examTypeProgress);
      }

      // Update exam type progress
      examTypeProgress.totalAttempted += 1;
      examTypeProgress.bestScore = Math.max(examTypeProgress.bestScore, result.score);
      examTypeProgress.totalTimeSpent += Math.round(result.timeSpent / 60); // Convert to minutes

      // Calculate new average
      const totalScore = examTypeProgress.averageScore * (examTypeProgress.totalAttempted - 1) + result.score;
      examTypeProgress.averageScore = totalScore / examTypeProgress.totalAttempted;

      // Add to recent results (keep only last 10)
      examTypeProgress.recentResults.unshift(result);
      if (examTypeProgress.recentResults.length > 10) {
        examTypeProgress.recentResults.pop();
      }

      // Update subject progress
      result.subjects.forEach(subject => {
        const subjectScore = result.subjectScores[subject];
        if (subjectScore) {
          let subjectProgress = examTypeProgress!.subjects.find(sp => sp.subject === subject);
          if (!subjectProgress) {
            subjectProgress = {
              subject,
              totalAttempted: 0,
              totalCorrect: 0,
              averageScore: 0,
              lastAttempted: null,
              strongTopics: [],
              weakTopics: [],
            };
            examTypeProgress!.subjects.push(subjectProgress);
          }

          subjectProgress.totalAttempted += subjectScore.total;
          subjectProgress.totalCorrect += subjectScore.correct;
          subjectProgress.averageScore = (subjectProgress.totalCorrect / subjectProgress.totalAttempted) * 100;
          subjectProgress.lastAttempted = result.completedAt;
        }
      });

      // Update overall stats
      state.overallStats.totalExamsAttempted += 1;
      state.overallStats.totalTimeStudied += Math.round(result.timeSpent / 60);
      state.overallStats.lastStudyDate = result.completedAt;

      // Update study streak
      const today = new Date();
      const lastStudyDate = state.overallStats.lastStudyDate ? new Date(state.overallStats.lastStudyDate) : null;
      if (lastStudyDate) {
        const daysDiff = Math.floor((today.getTime() - lastStudyDate.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff <= 1) {
          state.overallStats.currentStreak += 1;
          state.overallStats.longestStreak = Math.max(
            state.overallStats.longestStreak,
            state.overallStats.currentStreak
          );
        } else {
          state.overallStats.currentStreak = 1;
        }
      } else {
        state.overallStats.currentStreak = 1;
      }
    },

    updateStudyPlan: (state, action: PayloadAction<Partial<UserProgressState['studyPlan']>>) => {
      state.studyPlan = { ...state.studyPlan, ...action.payload };
    },

    addAchievement: (state, action: PayloadAction<Omit<UserProgressState['achievements'][0], 'unlockedAt'>>) => {
      const achievement = {
        ...action.payload,
        unlockedAt: new Date(),
      };
      state.achievements.push(achievement);
    },

    resetProgress: () => initialState,
  },
});

export const {
  addExamResult,
  updateStudyPlan,
  addAchievement,
  resetProgress,
} = userProgressSlice.actions;

export default userProgressSlice.reducer;