import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AcademicCalendar,
  ExamSession,
  SchoolTerm,
  CulturalCalendar,
} from '../../types/nigerian-education';
import { ExamType } from '../../types/exam';

export class AcademicCalendarService {
  private calendar: AcademicCalendar | null = null;
  private culturalCalendar: CulturalCalendar | null = null;

  async initialize(): Promise<void> {
    await this.loadAcademicCalendar();
    await this.loadCulturalCalendar();
  }

  generateAcademicCalendar(year: number): AcademicCalendar {
    const academicYear = `${year}/${year + 1}`;

    // Nigerian academic year typically starts in September
    const calendar: AcademicCalendar = {
      academicYear,
      terms: {
        first: {
          startDate: new Date(year, 8, 15), // September 15
          endDate: new Date(year, 11, 20), // December 20
          examPeriod: {
            start: new Date(year, 11, 1), // December 1
            end: new Date(year, 11, 15), // December 15
          },
        },
        second: {
          startDate: new Date(year + 1, 0, 8), // January 8
          endDate: new Date(year + 1, 3, 15), // April 15
          examPeriod: {
            start: new Date(year + 1, 3, 1), // April 1
            end: new Date(year + 1, 3, 12), // April 12
          },
        },
        third: {
          startDate: new Date(year + 1, 3, 22), // April 22
          endDate: new Date(year + 1, 6, 20), // July 20
          examPeriod: {
            start: new Date(year + 1, 6, 5), // July 5
            end: new Date(year + 1, 6, 15), // July 15
          },
        },
      },
      examSchedule: {
        JAMB: {
          registrationPeriod: {
            start: new Date(year + 1, 0, 10), // January 10
            end: new Date(year + 1, 1, 28), // February 28
          },
          examPeriod: {
            start: new Date(year + 1, 3, 1), // April 1
            end: new Date(year + 1, 4, 31), // May 31
          },
          resultRelease: new Date(year + 1, 5, 15), // June 15
          sessions: ['may_june'],
        },
        WAEC: {
          registrationPeriod: {
            start: new Date(year, 11, 1), // December 1
            end: new Date(year + 1, 1, 28), // February 28
          },
          examPeriod: {
            start: new Date(year + 1, 4, 1), // May 1
            end: new Date(year + 1, 5, 30), // June 30
          },
          resultRelease: new Date(year + 1, 7, 31), // August 31
          sessions: ['may_june', 'nov_dec'],
        },
        NECO: {
          registrationPeriod: {
            start: new Date(year + 1, 1, 1), // February 1
            end: new Date(year + 1, 2, 31), // March 31
          },
          examPeriod: {
            start: new Date(year + 1, 5, 1), // June 1
            end: new Date(year + 1, 6, 31), // July 31
          },
          resultRelease: new Date(year + 1, 8, 15), // September 15
          sessions: ['internal', 'external'],
        },
      },
      holidays: this.generateNigerianHolidays(year),
    };

    return calendar;
  }

  private generateNigerianHolidays(year: number) {
    return [
      // National Holidays
      {
        name: 'New Year Day',
        startDate: new Date(year, 0, 1),
        endDate: new Date(year, 0, 1),
        type: 'national' as const,
      },
      {
        name: 'Independence Day',
        startDate: new Date(year, 9, 1),
        endDate: new Date(year, 9, 1),
        type: 'national' as const,
      },
      {
        name: 'Workers Day',
        startDate: new Date(year, 4, 1),
        endDate: new Date(year, 4, 1),
        type: 'national' as const,
      },
      {
        name: 'Democracy Day',
        startDate: new Date(year, 5, 12),
        endDate: new Date(year, 5, 12),
        type: 'national' as const,
      },
      // Religious Holidays (approximate dates)
      {
        name: 'Good Friday',
        startDate: new Date(year, 3, 19), // Approximate, varies yearly
        endDate: new Date(year, 3, 19),
        type: 'religious' as const,
      },
      {
        name: 'Easter Monday',
        startDate: new Date(year, 3, 22), // Approximate, varies yearly
        endDate: new Date(year, 3, 22),
        type: 'religious' as const,
      },
      {
        name: 'Eid al-Fitr',
        startDate: new Date(year, 4, 13), // Approximate, varies yearly
        endDate: new Date(year, 4, 13),
        type: 'religious' as const,
      },
      {
        name: 'Eid al-Adha',
        startDate: new Date(year, 6, 20), // Approximate, varies yearly
        endDate: new Date(year, 6, 20),
        type: 'religious' as const,
      },
      {
        name: 'Christmas Day',
        startDate: new Date(year, 11, 25),
        endDate: new Date(year, 11, 25),
        type: 'religious' as const,
      },
      {
        name: 'Boxing Day',
        startDate: new Date(year, 11, 26),
        endDate: new Date(year, 11, 26),
        type: 'religious' as const,
      },
      // Academic Breaks
      {
        name: 'Christmas/New Year Break',
        startDate: new Date(year, 11, 21),
        endDate: new Date(year + 1, 0, 7),
        type: 'academic' as const,
      },
      {
        name: 'Mid-Term Break (Second Term)',
        startDate: new Date(year + 1, 1, 15),
        endDate: new Date(year + 1, 1, 22),
        type: 'academic' as const,
      },
      {
        name: 'Long Vacation',
        startDate: new Date(year + 1, 6, 21),
        endDate: new Date(year + 1, 8, 14),
        type: 'academic' as const,
      },
    ];
  }

  async getCurrentAcademicCalendar(): Promise<AcademicCalendar> {
    if (!this.calendar) {
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth();

      // Academic year starts in September (month 8)
      const academicYear = currentMonth >= 8 ? currentYear : currentYear - 1;
      this.calendar = this.generateAcademicCalendar(academicYear);

      await this.saveAcademicCalendar();
    }
    return this.calendar;
  }

  async getCurrentTerm(): Promise<{
    term: SchoolTerm;
    startDate: Date;
    endDate: Date;
    daysRemaining: number;
    examPeriod: { start: Date; end: Date };
  }> {
    const calendar = await this.getCurrentAcademicCalendar();
    const now = new Date();

    for (const [termName, termData] of Object.entries(calendar.terms)) {
      if (now >= termData.startDate && now <= termData.endDate) {
        const daysRemaining = Math.ceil(
          (termData.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );

        return {
          term: termName as SchoolTerm,
          startDate: termData.startDate,
          endDate: termData.endDate,
          daysRemaining,
          examPeriod: termData.examPeriod,
        };
      }
    }

    // If not in any term, determine next term
    const firstTerm = calendar.terms.first;
    return {
      term: 'first',
      startDate: firstTerm.startDate,
      endDate: firstTerm.endDate,
      daysRemaining: Math.ceil(
        (firstTerm.startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      ),
      examPeriod: firstTerm.examPeriod,
    };
  }

  async getExamSchedule(examType: ExamType): Promise<{
    registrationStatus: 'upcoming' | 'open' | 'closed';
    examStatus: 'upcoming' | 'ongoing' | 'completed';
    registrationDaysRemaining?: number;
    examDaysRemaining?: number;
    resultExpected?: Date;
    nextSession?: ExamSession;
  }> {
    const calendar = await this.getCurrentAcademicCalendar();
    const examSchedule = calendar.examSchedule[examType];
    const now = new Date();

    let registrationStatus: 'upcoming' | 'open' | 'closed' = 'upcoming';
    let examStatus: 'upcoming' | 'ongoing' | 'completed' = 'upcoming';
    let registrationDaysRemaining: number | undefined;
    let examDaysRemaining: number | undefined;

    // Check registration status
    if (now < examSchedule.registrationPeriod.start) {
      registrationStatus = 'upcoming';
      registrationDaysRemaining = Math.ceil(
        (examSchedule.registrationPeriod.start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
    } else if (now >= examSchedule.registrationPeriod.start && now <= examSchedule.registrationPeriod.end) {
      registrationStatus = 'open';
      registrationDaysRemaining = Math.ceil(
        (examSchedule.registrationPeriod.end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
    } else {
      registrationStatus = 'closed';
    }

    // Check exam status
    if (now < examSchedule.examPeriod.start) {
      examStatus = 'upcoming';
      examDaysRemaining = Math.ceil(
        (examSchedule.examPeriod.start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
    } else if (now >= examSchedule.examPeriod.start && now <= examSchedule.examPeriod.end) {
      examStatus = 'ongoing';
      examDaysRemaining = Math.ceil(
        (examSchedule.examPeriod.end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
    } else {
      examStatus = 'completed';
    }

    return {
      registrationStatus,
      examStatus,
      registrationDaysRemaining,
      examDaysRemaining,
      resultExpected: examSchedule.resultRelease,
      nextSession: examSchedule.sessions[0],
    };
  }

  async getUpcomingEvents(daysAhead: number = 30): Promise<Array<{
    type: 'exam_registration' | 'exam_period' | 'result_release' | 'term_start' | 'term_end' | 'holiday';
    title: string;
    date: Date;
    description: string;
    examType?: ExamType;
    importance: 'low' | 'medium' | 'high' | 'critical';
  }>> {
    const calendar = await this.getCurrentAcademicCalendar();
    const now = new Date();
    const endDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
    const events: any[] = [];

    // Add exam events
    Object.entries(calendar.examSchedule).forEach(([examType, schedule]) => {
      // Registration events
      if (schedule.registrationPeriod.start >= now && schedule.registrationPeriod.start <= endDate) {
        events.push({
          type: 'exam_registration',
          title: `${examType} Registration Opens`,
          date: schedule.registrationPeriod.start,
          description: `Registration period begins for ${examType} examination`,
          examType: examType as ExamType,
          importance: 'high',
        });
      }

      if (schedule.registrationPeriod.end >= now && schedule.registrationPeriod.end <= endDate) {
        events.push({
          type: 'exam_registration',
          title: `${examType} Registration Closes`,
          date: schedule.registrationPeriod.end,
          description: `Last day to register for ${examType} examination`,
          examType: examType as ExamType,
          importance: 'critical',
        });
      }

      // Exam period events
      if (schedule.examPeriod.start >= now && schedule.examPeriod.start <= endDate) {
        events.push({
          type: 'exam_period',
          title: `${examType} Examination Begins`,
          date: schedule.examPeriod.start,
          description: `${examType} examination period starts`,
          examType: examType as ExamType,
          importance: 'critical',
        });
      }

      // Result release events
      if (schedule.resultRelease >= now && schedule.resultRelease <= endDate) {
        events.push({
          type: 'result_release',
          title: `${examType} Results Expected`,
          date: schedule.resultRelease,
          description: `${examType} examination results expected to be released`,
          examType: examType as ExamType,
          importance: 'high',
        });
      }
    });

    // Add term events
    Object.entries(calendar.terms).forEach(([termName, termData]) => {
      if (termData.startDate >= now && termData.startDate <= endDate) {
        events.push({
          type: 'term_start',
          title: `${termName.charAt(0).toUpperCase() + termName.slice(1)} Term Begins`,
          date: termData.startDate,
          description: `New academic term starts`,
          importance: 'medium',
        });
      }

      if (termData.endDate >= now && termData.endDate <= endDate) {
        events.push({
          type: 'term_end',
          title: `${termName.charAt(0).toUpperCase() + termName.slice(1)} Term Ends`,
          date: termData.endDate,
          description: `Academic term ends`,
          importance: 'medium',
        });
      }
    });

    // Add holidays
    calendar.holidays.forEach(holiday => {
      if (holiday.startDate >= now && holiday.startDate <= endDate) {
        events.push({
          type: 'holiday',
          title: holiday.name,
          date: holiday.startDate,
          description: `${holiday.type} holiday`,
          importance: 'low',
        });
      }
    });

    return events.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async isExamSeason(examType: ExamType): Promise<boolean> {
    const schedule = await this.getExamSchedule(examType);
    return schedule.examStatus === 'ongoing' || schedule.examDaysRemaining !== undefined && schedule.examDaysRemaining <= 30;
  }

  async getStudyRecommendations(): Promise<{
    currentPhase: string;
    recommendations: string[];
    focusAreas: string[];
    timeAllocation: Record<string, number>;
  }> {
    const currentTerm = await this.getCurrentTerm();
    const now = new Date();
    const daysToExam = Math.ceil(
      (currentTerm.examPeriod.start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    let currentPhase: string;
    let recommendations: string[];
    let focusAreas: string[];
    let timeAllocation: Record<string, number>;

    if (daysToExam > 60) {
      currentPhase = 'Foundation Building';
      recommendations = [
        'Focus on understanding fundamental concepts',
        'Build consistent study habits',
        'Complete syllabus coverage',
        'Take regular practice tests',
      ];
      focusAreas = ['Concept clarity', 'Note taking', 'Regular practice'];
      timeAllocation = {
        'New topics': 60,
        'Revision': 25,
        'Practice tests': 15,
      };
    } else if (daysToExam > 30) {
      currentPhase = 'Intensive Preparation';
      recommendations = [
        'Increase practice test frequency',
        'Focus on weak subjects',
        'Solve past questions',
        'Time management practice',
      ];
      focusAreas = ['Weak areas', 'Speed building', 'Accuracy improvement'];
      timeAllocation = {
        'Weak subjects': 45,
        'Practice tests': 35,
        'Revision': 20,
      };
    } else if (daysToExam > 7) {
      currentPhase = 'Final Sprint';
      recommendations = [
        'Daily mock exams',
        'Quick revision of formulas',
        'Focus on high-yield topics',
        'Maintain health and sleep',
      ];
      focusAreas = ['Mock exams', 'Formula revision', 'Stress management'];
      timeAllocation = {
        'Mock exams': 50,
        'Quick revision': 30,
        'Rest and health': 20,
      };
    } else {
      currentPhase = 'Last Week Preparation';
      recommendations = [
        'Light revision only',
        'Maintain routine',
        'Prepare exam materials',
        'Stay calm and confident',
      ];
      focusAreas = ['Mental preparation', 'Exam logistics', 'Confidence building'];
      timeAllocation = {
        'Light revision': 40,
        'Mental preparation': 30,
        'Rest': 30,
      };
    }

    return {
      currentPhase,
      recommendations,
      focusAreas,
      timeAllocation,
    };
  }

  private async loadAcademicCalendar(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('academic_calendar');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convert date strings back to Date objects
        this.calendar = this.parseDatesInCalendar(parsed);
      }
    } catch (error) {
      console.error('Failed to load academic calendar:', error);
    }
  }

  private async saveAcademicCalendar(): Promise<void> {
    try {
      if (this.calendar) {
        await AsyncStorage.setItem('academic_calendar', JSON.stringify(this.calendar));
      }
    } catch (error) {
      console.error('Failed to save academic calendar:', error);
    }
  }

  private parseDatesInCalendar(calendar: any): AcademicCalendar {
    // Convert string dates back to Date objects
    const parseDate = (dateStr: string) => new Date(dateStr);

    return {
      ...calendar,
      terms: {
        first: {
          startDate: parseDate(calendar.terms.first.startDate),
          endDate: parseDate(calendar.terms.first.endDate),
          examPeriod: {
            start: parseDate(calendar.terms.first.examPeriod.start),
            end: parseDate(calendar.terms.first.examPeriod.end),
          },
        },
        second: {
          startDate: parseDate(calendar.terms.second.startDate),
          endDate: parseDate(calendar.terms.second.endDate),
          examPeriod: {
            start: parseDate(calendar.terms.second.examPeriod.start),
            end: parseDate(calendar.terms.second.examPeriod.end),
          },
        },
        third: {
          startDate: parseDate(calendar.terms.third.startDate),
          endDate: parseDate(calendar.terms.third.endDate),
          examPeriod: {
            start: parseDate(calendar.terms.third.examPeriod.start),
            end: parseDate(calendar.terms.third.examPeriod.end),
          },
        },
      },
      examSchedule: Object.keys(calendar.examSchedule).reduce((acc, examType) => {
        const schedule = calendar.examSchedule[examType];
        acc[examType as ExamType] = {
          ...schedule,
          registrationPeriod: {
            start: parseDate(schedule.registrationPeriod.start),
            end: parseDate(schedule.registrationPeriod.end),
          },
          examPeriod: {
            start: parseDate(schedule.examPeriod.start),
            end: parseDate(schedule.examPeriod.end),
          },
          resultRelease: parseDate(schedule.resultRelease),
        };
        return acc;
      }, {} as any),
      holidays: calendar.holidays.map((holiday: any) => ({
        ...holiday,
        startDate: parseDate(holiday.startDate),
        endDate: parseDate(holiday.endDate),
      })),
    };
  }

  private async loadCulturalCalendar(): Promise<void> {
    // Implementation for cultural calendar loading
    // This would typically come from a Nigerian cultural calendar API
  }
}

export const academicCalendarService = new AcademicCalendarService();