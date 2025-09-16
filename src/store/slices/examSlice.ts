import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ExamType, SubjectType, Question, ExamSession, UserAnswer } from '../../types/exam';

interface ExamState {
  currentSession: ExamSession | null;
  currentQuestionIndex: number;
  userAnswers: UserAnswer[];
  timeRemaining: number; // in seconds
  isExamActive: boolean;
  isPaused: boolean;
  selectedExamType: ExamType | null;
  selectedSubjects: SubjectType[];
}

const initialState: ExamState = {
  currentSession: null,
  currentQuestionIndex: 0,
  userAnswers: [],
  timeRemaining: 0,
  isExamActive: false,
  isPaused: false,
  selectedExamType: null,
  selectedSubjects: [],
};

const examSlice = createSlice({
  name: 'exam',
  initialState,
  reducers: {
    startExam: (state, action: PayloadAction<ExamSession>) => {
      state.currentSession = action.payload;
      state.currentQuestionIndex = 0;
      state.userAnswers = [];
      state.timeRemaining = action.payload.duration * 60; // Convert minutes to seconds
      state.isExamActive = true;
      state.isPaused = false;
    },

    endExam: (state) => {
      state.isExamActive = false;
      state.isPaused = false;
    },

    pauseExam: (state) => {
      state.isPaused = true;
    },

    resumeExam: (state) => {
      state.isPaused = false;
    },

    answerQuestion: (state, action: PayloadAction<UserAnswer>) => {
      const existingAnswerIndex = state.userAnswers.findIndex(
        answer => answer.questionId === action.payload.questionId
      );

      if (existingAnswerIndex >= 0) {
        state.userAnswers[existingAnswerIndex] = action.payload;
      } else {
        state.userAnswers.push(action.payload);
      }
    },

    navigateToQuestion: (state, action: PayloadAction<number>) => {
      if (state.currentSession && action.payload >= 0 && action.payload < state.currentSession.questions.length) {
        state.currentQuestionIndex = action.payload;
      }
    },

    nextQuestion: (state) => {
      if (state.currentSession && state.currentQuestionIndex < state.currentSession.questions.length - 1) {
        state.currentQuestionIndex += 1;
      }
    },

    previousQuestion: (state) => {
      if (state.currentQuestionIndex > 0) {
        state.currentQuestionIndex -= 1;
      }
    },

    updateTimeRemaining: (state, action: PayloadAction<number>) => {
      state.timeRemaining = Math.max(0, action.payload);
      if (state.timeRemaining === 0) {
        state.isExamActive = false;
      }
    },

    setSelectedExamType: (state, action: PayloadAction<ExamType>) => {
      state.selectedExamType = action.payload;
    },

    setSelectedSubjects: (state, action: PayloadAction<SubjectType[]>) => {
      state.selectedSubjects = action.payload;
    },

    setSelectedExam: (state, action: PayloadAction<ExamType>) => {
      state.selectedExamType = action.payload;
    },

    resetExam: (state) => {
      return initialState;
    },
  },
});

export const {
  startExam,
  endExam,
  pauseExam,
  resumeExam,
  answerQuestion,
  navigateToQuestion,
  nextQuestion,
  previousQuestion,
  updateTimeRemaining,
  setSelectedExamType,
  setSelectedSubjects,
  setSelectedExam,
  resetExam,
} = examSlice.actions;

export default examSlice.reducer;