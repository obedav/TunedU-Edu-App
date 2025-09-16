import { ExamConfig, SubjectType } from '../types/exam';

export const EXAM_CONFIGS: ExamConfig = {
  JAMB: {
    totalQuestions: 180,
    duration: 120, // 2 hours
    subjects: [
      'English Language',
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'Economics',
      'Government',
      'Literature in English',
      'Geography',
      'History',
    ],
    questionsPerSubject: 45,
    passingScore: 180, // Out of 400
  },
  WAEC: {
    totalQuestions: 50,
    duration: 45, // 45 minutes per subject
    subjects: [
      'Mathematics',
      'English Language',
      'Physics',
      'Chemistry',
      'Biology',
      'Economics',
      'Government',
      'Literature in English',
      'Geography',
      'History',
      'Agricultural Science',
      'Commerce',
      'Accounting',
      'Further Mathematics',
      'Computer Studies',
      'Civic Education',
      'Technical Drawing',
      'Food and Nutrition',
      'Health Education',
      'Visual Arts',
      'Music',
      'French',
      'Arabic',
      'Hausa',
      'Igbo',
      'Yoruba',
    ],
    questionsPerSubject: 50,
    passingScore: 50, // C6 and above
  },
  NECO: {
    totalQuestions: 60,
    duration: 60, // 1 hour per subject
    subjects: [
      'Mathematics',
      'English Language',
      'Physics',
      'Chemistry',
      'Biology',
      'Economics',
      'Government',
      'Literature in English',
      'Geography',
      'History',
      'Agricultural Science',
      'Commerce',
      'Accounting',
      'Further Mathematics',
      'Computer Studies',
      'Civic Education',
      'Technical Drawing',
      'Food and Nutrition',
      'Health Education',
      'Visual Arts',
      'Music',
      'French',
      'Arabic',
      'Hausa',
      'Igbo',
      'Yoruba',
    ],
    questionsPerSubject: 60,
    passingScore: 50, // Credit and above
  },
};

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi',
  'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun',
  'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'
];

export const UNIVERSITIES_BY_STATE = {
  'Lagos': ['University of Lagos', 'Lagos State University', 'Yaba College of Technology'],
  'Ogun': ['Federal University of Agriculture, Abeokuta', 'Covenant University', 'Babcock University'],
  'Oyo': ['University of Ibadan', 'Obafemi Awolowo University', 'Lead City University'],
  // Add more universities as needed
};

export const ADMISSION_REQUIREMENTS = {
  JAMB: {
    minimumAge: 16,
    requiredSubjects: ['English Language', 'Mathematics'],
    additionalSubjects: 2,
    minimumScore: 180,
  },
  WAEC: {
    requiredCredits: 5,
    requiredSubjects: ['English Language', 'Mathematics'],
    minimumGrade: 'C6',
  },
  NECO: {
    requiredCredits: 5,
    requiredSubjects: ['English Language', 'Mathematics'],
    minimumGrade: 'Credit',
  },
};