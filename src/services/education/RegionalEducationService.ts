import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NigerianState,
  LocalLanguage,
  RegionalCurriculum,
  SchoolProfile,
} from '../../types/nigerian-education';
import { SubjectType } from '../../types/exam';

export class RegionalEducationService {
  private regionalData: Record<NigerianState, RegionalCurriculum> = {} as any;
  private schoolDatabase: Record<string, SchoolProfile> = {};

  async initialize(): Promise<void> {
    await this.loadRegionalData();
    await this.loadSchoolDatabase();
  }

  private generateRegionalData(): Record<NigerianState, RegionalCurriculum> {
    return {
      'Lagos': {
        state: 'Lagos',
        variations: {
          mandatoryLocalLanguage: 'yo',
          additionalSubjects: ['Yoruba', 'Computer Studies'],
          culturalStudies: ['Lagos History', 'Maritime Studies'],
          localHistoryTopics: ['Colonial Lagos', 'Lagos Island Development'],
        },
        examPreferences: {
          popularUniversities: [
            'University of Lagos',
            'Lagos State University',
            'Pan-Atlantic University',
            'Covenant University',
          ],
          commonCareerPaths: [
            'Business Administration',
            'Engineering',
            'Medicine',
            'Law',
            'Maritime Studies',
            'Information Technology',
          ],
          regionalSpecializations: [
            'Maritime and Shipping',
            'Banking and Finance',
            'Entertainment Industry',
            'International Trade',
          ],
        },
      },
      'Kano': {
        state: 'Kano',
        variations: {
          mandatoryLocalLanguage: 'ha',
          additionalSubjects: ['Hausa', 'Arabic', 'Islamic Studies'],
          culturalStudies: ['Hausa Culture', 'Northern Nigeria History'],
          localHistoryTopics: ['Kano Emirate', 'Trans-Saharan Trade'],
        },
        examPreferences: {
          popularUniversities: [
            'Bayero University Kano',
            'Northwest University',
            'Ahmadu Bello University',
          ],
          commonCareerPaths: [
            'Agriculture',
            'Islamic Studies',
            'Medicine',
            'Engineering',
            'Education',
          ],
          regionalSpecializations: [
            'Agriculture and Farming',
            'Islamic Banking',
            'Traditional Medicine',
            'Textile Industry',
          ],
        },
      },
      'Anambra': {
        state: 'Anambra',
        variations: {
          mandatoryLocalLanguage: 'ig',
          additionalSubjects: ['Igbo', 'Commerce'],
          culturalStudies: ['Igbo Culture', 'Eastern Nigeria History'],
          localHistoryTopics: ['Igbo History', 'Biafran War'],
        },
        examPreferences: {
          popularUniversities: [
            'Nnamdi Azikiwe University',
            'Chukwuemeka Odumegwu Ojukwu University',
            'Federal University of Technology Owerri',
          ],
          commonCareerPaths: [
            'Engineering',
            'Medicine',
            'Business',
            'Technology',
            'Pharmacy',
          ],
          regionalSpecializations: [
            'Entrepreneurship',
            'Manufacturing',
            'Technology Innovation',
            'Trade and Commerce',
          ],
        },
      },
      'Oyo': {
        state: 'Oyo',
        variations: {
          mandatoryLocalLanguage: 'yo',
          additionalSubjects: ['Yoruba', 'Agricultural Science'],
          culturalStudies: ['Yoruba Culture', 'Oyo Empire History'],
          localHistoryTopics: ['Old Oyo Empire', 'Yoruba Kingdoms'],
        },
        examPreferences: {
          popularUniversities: [
            'University of Ibadan',
            'Obafemi Awolowo University',
            'Ladoke Akintola University of Technology',
          ],
          commonCareerPaths: [
            'Medicine',
            'Agriculture',
            'Education',
            'Engineering',
            'Arts and Humanities',
          ],
          regionalSpecializations: [
            'Agricultural Research',
            'Medical Research',
            'Cultural Studies',
            'Educational Development',
          ],
        },
      },
      'Rivers': {
        state: 'Rivers',
        variations: {
          additionalSubjects: ['Environmental Science', 'Marine Biology'],
          culturalStudies: ['Niger Delta Culture', 'Oil Industry Studies'],
          localHistoryTopics: ['Niger Delta History', 'Port Harcourt Development'],
        },
        examPreferences: {
          popularUniversities: [
            'University of Port Harcourt',
            'Rivers State University',
            'Federal University Otuoke',
          ],
          commonCareerPaths: [
            'Petroleum Engineering',
            'Environmental Science',
            'Marine Engineering',
            'Medicine',
            'Law',
          ],
          regionalSpecializations: [
            'Oil and Gas Industry',
            'Environmental Protection',
            'Marine Studies',
            'Industrial Chemistry',
          ],
        },
      },
      'FCT': {
        state: 'FCT',
        variations: {
          additionalSubjects: ['Computer Studies', 'Government'],
          culturalStudies: ['Nigerian Government', 'Federal Capital Development'],
          localHistoryTopics: ['Abuja Development', 'Nigerian Politics'],
        },
        examPreferences: {
          popularUniversities: [
            'University of Abuja',
            'Nigerian Defence Academy',
            'Federal University of Technology Minna',
          ],
          commonCareerPaths: [
            'Public Administration',
            'International Relations',
            'Law',
            'Engineering',
            'Computer Science',
          ],
          regionalSpecializations: [
            'Government and Public Policy',
            'International Relations',
            'Defense Studies',
            'Urban Planning',
          ],
        },
      },
      // Add basic data for remaining states
      ...this.generateBasicStateData([
        'Abia', 'Adamawa', 'Akwa Ibom', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
        'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe',
        'Imo', 'Jigawa', 'Kaduna', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
        'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Plateau', 'Sokoto',
        'Taraba', 'Yobe', 'Zamfara',
      ]),
    };
  }

  private generateBasicStateData(states: string[]): Record<string, RegionalCurriculum> {
    const data: Record<string, RegionalCurriculum> = {};

    states.forEach(state => {
      // Determine regional characteristics based on geopolitical zones
      const northernStates = ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'];
      const middleBeltStates = ['Benue', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'];
      const southWestStates = ['Ekiti', 'Ogun', 'Ondo', 'Osun'];
      const southEastStates = ['Abia', 'Ebonyi', 'Enugu', 'Imo'];
      const southSouthStates = ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo'];

      let mandatoryLocalLanguage: LocalLanguage | undefined;
      let culturalFocus: string[] = [];
      let specializations: string[] = [];

      if (northernStates.includes(state)) {
        mandatoryLocalLanguage = 'ha';
        culturalFocus = ['Northern Nigerian Culture', 'Islamic Studies'];
        specializations = ['Agriculture', 'Animal Husbandry', 'Islamic Banking'];
      } else if (middleBeltStates.includes(state)) {
        culturalFocus = ['Middle Belt Culture', 'Agricultural Development'];
        specializations = ['Agriculture', 'Mining', 'Food Processing'];
      } else if (southWestStates.includes(state)) {
        mandatoryLocalLanguage = 'yo';
        culturalFocus = ['Yoruba Culture', 'Cocoa Farming'];
        specializations = ['Agriculture', 'Cultural Studies', 'Tourism'];
      } else if (southEastStates.includes(state)) {
        mandatoryLocalLanguage = 'ig';
        culturalFocus = ['Igbo Culture', 'Entrepreneurship'];
        specializations = ['Business', 'Manufacturing', 'Technology'];
      } else if (southSouthStates.includes(state)) {
        culturalFocus = ['Niger Delta Culture', 'Oil Industry'];
        specializations = ['Oil and Gas', 'Environmental Science', 'Marine Studies'];
      }

      data[state] = {
        state: state as NigerianState,
        variations: {
          mandatoryLocalLanguage,
          additionalSubjects: mandatoryLocalLanguage ? [mandatoryLocalLanguage === 'ha' ? 'Hausa' : mandatoryLocalLanguage === 'ig' ? 'Igbo' : 'Yoruba'] : [],
          culturalStudies: culturalFocus,
          localHistoryTopics: [`${state} History`, 'Regional Development'],
        },
        examPreferences: {
          popularUniversities: ['State University', 'Federal University'],
          commonCareerPaths: ['Education', 'Agriculture', 'Medicine', 'Engineering'],
          regionalSpecializations: specializations,
        },
      };
    });

    return data;
  }

  async getRegionalCurriculum(state: NigerianState): Promise<RegionalCurriculum> {
    if (!this.regionalData[state]) {
      await this.initialize();
    }
    return this.regionalData[state];
  }

  async getLocalizedContent(
    content: string,
    targetLanguage: LocalLanguage
  ): Promise<string> {
    if (targetLanguage === 'en') {
      return content;
    }

    // Basic translations for common educational terms
    const translations: Record<LocalLanguage, Record<string, string>> = {
      ha: {
        'Mathematics': 'Lissafi',
        'English Language': 'Turanci',
        'Physics': 'Kimiyyar Lissafi',
        'Chemistry': 'Sinadarai',
        'Biology': 'Kimiyyar Halitta',
        'Good morning': 'Barka da safe',
        'Good afternoon': 'Barka da rana',
        'Good evening': 'Barka da yamma',
        'Study': 'Karatu',
        'Exam': 'Jarrabawa',
        'Question': 'Tambaya',
        'Answer': 'Amsa',
      },
      ig: {
        'Mathematics': 'Mgbakọ na Mwepụ',
        'English Language': 'Asụsụ Bekee',
        'Physics': 'Physics',
        'Chemistry': 'Chemistry',
        'Biology': 'Biology',
        'Good morning': 'Ụtụtụ ọma',
        'Good afternoon': 'Ehihie ọma',
        'Good evening': 'Mgbede ọma',
        'Study': 'Mụọ akwụkwọ',
        'Exam': 'Ule',
        'Question': 'Ajụjụ',
        'Answer': 'Azịza',
      },
      yo: {
        'Mathematics': 'Ìsirò',
        'English Language': 'Èdè Gẹ̀ẹ́sì',
        'Physics': 'Físíìsì',
        'Chemistry': 'Kémísítírì',
        'Biology': 'Báyólójì',
        'Good morning': 'E káàárọ̀',
        'Good afternoon': 'E káàsán',
        'Good evening': 'E kááalẹ́',
        'Study': 'Kẹ́kọ̀ọ́',
        'Exam': 'Ìdánwò',
        'Question': 'Ìbéèrè',
        'Answer': 'Ìdáhùn',
      },
      en: {},
    };

    // Simple word replacement (in production, use proper translation service)
    let translatedContent = content;
    const languageDict = translations[targetLanguage];

    Object.entries(languageDict).forEach(([english, local]) => {
      const regex = new RegExp(english, 'gi');
      translatedContent = translatedContent.replace(regex, local);
    });

    return translatedContent;
  }

  async getUniversityRecommendations(
    state: NigerianState,
    careerInterest?: string
  ): Promise<Array<{
    name: string;
    state: NigerianState;
    type: 'federal' | 'state' | 'private';
    strengths: string[];
    admissionRequirements: {
      jambScore: number;
      subjects: SubjectType[];
      additionalRequirements?: string[];
    };
    estimatedCost: {
      tuition: number;
      accommodation: number;
      feeding: number;
    };
    distanceFromHome: 'local' | 'regional' | 'distant';
  }>> {
    const regionalData = await this.getRegionalCurriculum(state);
    const recommendations: any[] = [];

    // Add popular universities from the region
    regionalData.examPreferences.popularUniversities.forEach(universityName => {
      recommendations.push({
        name: universityName,
        state,
        type: this.getUniversityType(universityName),
        strengths: this.getUniversityStrengths(universityName),
        admissionRequirements: {
          jambScore: this.getMinimumJambScore(universityName),
          subjects: this.getRequiredSubjects(universityName, careerInterest),
          additionalRequirements: this.getAdditionalRequirements(universityName),
        },
        estimatedCost: this.getEstimatedCosts(universityName),
        distanceFromHome: 'local',
      });
    });

    // Add some national recommendations based on career interest
    if (careerInterest) {
      const nationalRecommendations = this.getNationalUniversityRecommendations(careerInterest);
      recommendations.push(...nationalRecommendations.map(uni => ({
        ...uni,
        distanceFromHome: uni.state === state ? 'local' : 'regional',
      })));
    }

    return recommendations.slice(0, 10); // Limit to top 10 recommendations
  }

  private getUniversityType(universityName: string): 'federal' | 'state' | 'private' {
    if (universityName.includes('Federal') ||
        ['University of Lagos', 'University of Ibadan', 'Ahmadu Bello University'].includes(universityName)) {
      return 'federal';
    }
    if (universityName.includes('State') || universityName.includes('Lagos State')) {
      return 'state';
    }
    return 'private';
  }

  private getUniversityStrengths(universityName: string): string[] {
    const strengths: Record<string, string[]> = {
      'University of Lagos': ['Medicine', 'Engineering', 'Law', 'Business'],
      'University of Ibadan': ['Medicine', 'Arts', 'Sciences', 'Education'],
      'Covenant University': ['Engineering', 'Computer Science', 'Business', 'Architecture'],
      'Ahmadu Bello University': ['Agriculture', 'Medicine', 'Engineering', 'Veterinary Medicine'],
    };
    return strengths[universityName] || ['General Studies', 'Research'];
  }

  private getMinimumJambScore(universityName: string): number {
    const scores: Record<string, number> = {
      'University of Lagos': 250,
      'University of Ibadan': 240,
      'Covenant University': 220,
      'Ahmadu Bello University': 200,
    };
    return scores[universityName] || 180;
  }

  private getRequiredSubjects(universityName: string, careerInterest?: string): SubjectType[] {
    const base: SubjectType[] = ['English Language', 'Mathematics'];

    if (careerInterest?.includes('Engineering')) {
      return [...base, 'Physics', 'Chemistry'];
    }
    if (careerInterest?.includes('Medicine')) {
      return [...base, 'Biology', 'Chemistry', 'Physics'];
    }
    if (careerInterest?.includes('Business')) {
      return [...base, 'Economics', 'Government'];
    }

    return [...base, 'Physics', 'Chemistry']; // Default
  }

  private getAdditionalRequirements(universityName: string): string[] {
    const requirements: Record<string, string[]> = {
      'Covenant University': ['Character Reference', 'Church Recommendation'],
      'University of Lagos': ['Post-UTME Screening'],
      'University of Ibadan': ['Post-UTME Screening', 'Medical Examination'],
    };
    return requirements[universityName] || ['Post-UTME Screening'];
  }

  private getEstimatedCosts(universityName: string): { tuition: number; accommodation: number; feeding: number } {
    const costs: Record<string, any> = {
      'Covenant University': { tuition: 2500000, accommodation: 800000, feeding: 500000 },
      'University of Lagos': { tuition: 65000, accommodation: 100000, feeding: 200000 },
      'University of Ibadan': { tuition: 65000, accommodation: 80000, feeding: 180000 },
    };
    return costs[universityName] || { tuition: 100000, accommodation: 120000, feeding: 200000 };
  }

  private getNationalUniversityRecommendations(careerInterest: string): any[] {
    // Return top national universities based on career interest
    const recommendations: Record<string, any[]> = {
      'Medicine': [
        { name: 'University College Hospital Ibadan', state: 'Oyo' as NigerianState, type: 'federal' },
        { name: 'Lagos University Teaching Hospital', state: 'Lagos' as NigerianState, type: 'federal' },
      ],
      'Engineering': [
        { name: 'Federal University of Technology, Akure', state: 'Ondo' as NigerianState, type: 'federal' },
        { name: 'Federal University of Technology, Owerri', state: 'Imo' as NigerianState, type: 'federal' },
      ],
    };

    return recommendations[careerInterest] || [];
  }

  async getUserLanguagePreference(): Promise<LocalLanguage> {
    try {
      const stored = await AsyncStorage.getItem('user_language_preference');
      return (stored as LocalLanguage) || 'en';
    } catch (error) {
      return 'en';
    }
  }

  async setUserLanguagePreference(language: LocalLanguage): Promise<void> {
    try {
      await AsyncStorage.setItem('user_language_preference', language);
    } catch (error) {
      console.error('Failed to save language preference:', error);
    }
  }

  async getUserState(): Promise<NigerianState | null> {
    try {
      const stored = await AsyncStorage.getItem('user_state');
      return stored as NigerianState || null;
    } catch (error) {
      return null;
    }
  }

  async setUserState(state: NigerianState): Promise<void> {
    try {
      await AsyncStorage.setItem('user_state', state);
    } catch (error) {
      console.error('Failed to save user state:', error);
    }
  }

  private async loadRegionalData(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('regional_curriculum_data');
      if (stored) {
        this.regionalData = JSON.parse(stored);
      } else {
        this.regionalData = this.generateRegionalData();
        await this.saveRegionalData();
      }
    } catch (error) {
      console.error('Failed to load regional data:', error);
      this.regionalData = this.generateRegionalData();
    }
  }

  private async saveRegionalData(): Promise<void> {
    try {
      await AsyncStorage.setItem('regional_curriculum_data', JSON.stringify(this.regionalData));
    } catch (error) {
      console.error('Failed to save regional data:', error);
    }
  }

  private async loadSchoolDatabase(): Promise<void> {
    // In production, this would load from a comprehensive school database
    // For now, we'll create a minimal set
  }
}

export const regionalEducationService = new RegionalEducationService();