import { NIGERIAN_STATES, UNIVERSITIES_BY_STATE } from '../constants/examConfig';

export const formatNigerianPhoneNumber = (phoneNumber: string): string => {
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, '');

  // Handle Nigerian phone number formats
  if (cleaned.startsWith('234')) {
    // International format: +234XXXXXXXXXX
    return `+${cleaned}`;
  } else if (cleaned.startsWith('0')) {
    // Local format: 0XXXXXXXXXX -> +234XXXXXXXXX
    return `+234${cleaned.substring(1)}`;
  } else if (cleaned.length === 10) {
    // 10 digits without leading 0: XXXXXXXXXX -> +234XXXXXXXXXX
    return `+234${cleaned}`;
  }

  return phoneNumber; // Return original if format is unclear
};

export const validateNigerianPhoneNumber = (phoneNumber: string): boolean => {
  const formatted = formatNigerianPhoneNumber(phoneNumber);
  // Nigerian mobile numbers should be +234 followed by 10 digits (7, 8, or 9 as first digit)
  const nigerianMobileRegex = /^\+234[789]\d{9}$/;
  return nigerianMobileRegex.test(formatted);
};

export const getUniversitiesByState = (state: string): string[] => {
  return UNIVERSITIES_BY_STATE[state as keyof typeof UNIVERSITIES_BY_STATE] || [];
};

export const isValidNigerianState = (state: string): boolean => {
  return NIGERIAN_STATES.includes(state);
};

export const formatNigerianCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const getGreetingByTime = (language: 'en' | 'ha' | 'ig' | 'yo' = 'en'): string => {
  const hour = new Date().getHours();

  const greetings = {
    en: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    ha: {
      morning: 'Barka da safe', // Hausa
      afternoon: 'Barka da rana',
      evening: 'Barka da yamma',
    },
    ig: {
      morning: 'Ụtụtụ ọma', // Igbo
      afternoon: 'Ehihie ọma',
      evening: 'Mgbede ọma',
    },
    yo: {
      morning: 'E káàárọ̀', // Yoruba
      afternoon: 'E káàsán',
      evening: 'E kááalẹ́',
    },
  };

  let timeOfDay: keyof typeof greetings.en;
  if (hour < 12) {
    timeOfDay = 'morning';
  } else if (hour < 18) {
    timeOfDay = 'afternoon';
  } else {
    timeOfDay = 'evening';
  }

  return greetings[language][timeOfDay];
};

export const getLocalizedSubjectName = (
  subject: string,
  language: 'en' | 'ha' | 'ig' | 'yo' = 'en'
): string => {
  if (language === 'en') return subject;

  const translations: Record<string, Record<string, string>> = {
    'Mathematics': {
      ha: 'Lissafi',
      ig: 'Mgbakọ na Mwepụ',
      yo: 'Ìsirò',
    },
    'English Language': {
      ha: 'Turanci',
      ig: 'Asụsụ Bekee',
      yo: 'Èdè Gẹ̀ẹ́sì',
    },
    'Physics': {
      ha: 'Kimiyyar Lissafi',
      ig: 'Physics',
      yo: 'Físíìsì',
    },
    // Add more subject translations as needed
  };

  return translations[subject]?.[language] || subject;
};

export const getCurrentAcademicYear = (): string => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-based

  // Academic year typically starts in September (month 8)
  if (currentMonth >= 8) {
    return `${currentYear}/${currentYear + 1}`;
  } else {
    return `${currentYear - 1}/${currentYear}`;
  }
};

export const getExamCalendar = () => {
  const currentYear = new Date().getFullYear();

  return {
    JAMB: {
      registration: `January - February ${currentYear}`,
      examination: `April - May ${currentYear}`,
      results: `May - June ${currentYear}`,
    },
    WAEC: {
      registration: `December ${currentYear - 1} - February ${currentYear}`,
      examination: `May - June ${currentYear}`,
      results: `July - August ${currentYear}`,
    },
    NECO: {
      registration: `February - March ${currentYear}`,
      examination: `June - July ${currentYear}`,
      results: `August - September ${currentYear}`,
    },
  };
};